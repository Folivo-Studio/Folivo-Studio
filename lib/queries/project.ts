import { eq, and, desc, ne, inArray, isNull, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  projects,
  clients,
  rounds,
  proofFiles,
  proofPages,
  pageFeedback,
  feedbackSubmissions,
  activityLog,
  studioMembers,
  users,
  projectCollaborators,
  projectAssignments,
  projectFiles,
} from "@/lib/db/schema";
import type { ProjectDetail, Round, ProofPage, ActivityEntry, Collaborator, ProjectFile, AssignedMember } from "@/lib/types/project";
import type { SerializedProject } from "@/lib/types/dashboard";

export async function getProjectDetail(
  projectId: string,
  studioId: string,
): Promise<ProjectDetail | null> {
  // ── Project + client ──────────────────────────────────────────────────────
  const [row] = await db
    .select({
      id: projects.id,
      name: projects.name,
      status: projects.status,
      maxRounds: projects.maxRounds,
      deadline: projects.deadline,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
      portalToken: projects.portalToken,
      collaboratorToken: projects.collaboratorToken,
      clientId: projects.clientId,
      clientName: clients.fullName,
      clientEmail: clients.email,
      clientAvatarUrl: clients.avatarUrl,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(and(eq(projects.id, projectId), eq(projects.studioId, studioId)))
    .limit(1);

  if (!row) return null;

  // ── Rounds ────────────────────────────────────────────────────────────────
  const rawRounds = await db
    .select()
    .from(rounds)
    .where(eq(rounds.projectId, projectId))
    .orderBy(rounds.roundNumber);

  // ── Proof pages (all rounds) ──────────────────────────────────────────────
  const roundIds = rawRounds.map((r) => r.id);

  const allPages = roundIds.length > 0
    ? await db
        .select({
          id: proofPages.id,
          roundId: proofPages.roundId,
          proofFileId: proofPages.proofFileId,
          pageNumber: proofPages.pageNumber,
          imageUrl: proofPages.imageUrl,
          fileName: proofFiles.fileName,
          mimeType: proofFiles.mimeType,
        })
        .from(proofPages)
        .innerJoin(proofFiles, eq(proofPages.proofFileId, proofFiles.id))
        .where(inArray(proofPages.roundId, roundIds))
    : [];

  // ── Feedback submissions + per-page decisions ─────────────────────────────
  // Active submissions: no archivedAt (current feedback for this round)
  const submissions = roundIds.length > 0
    ? await db
        .select({
          id: feedbackSubmissions.id,
          roundId: feedbackSubmissions.roundId,
          overallDecision: feedbackSubmissions.overallDecision,
          submittedAt: feedbackSubmissions.submittedAt,
        })
        .from(feedbackSubmissions)
        .where(and(inArray(feedbackSubmissions.roundId, roundIds), isNull(feedbackSubmissions.archivedAt)))
    : [];

  // Archived submissions: previous feedback rounds preserved when studio reopened
  const archivedSubmissions = roundIds.length > 0
    ? await db
        .select({
          id: feedbackSubmissions.id,
          roundId: feedbackSubmissions.roundId,
          overallDecision: feedbackSubmissions.overallDecision,
          submittedAt: feedbackSubmissions.submittedAt,
          archivedAt: feedbackSubmissions.archivedAt,
        })
        .from(feedbackSubmissions)
        .where(and(inArray(feedbackSubmissions.roundId, roundIds), isNotNull(feedbackSubmissions.archivedAt)))
    : [];

  const archivedByRound: Record<string, typeof archivedSubmissions> = {};
  for (const s of archivedSubmissions) {
    (archivedByRound[s.roundId] ??= []).push(s);
  }

  // Per-page feedback for archived submissions (for expandable history view)
  const archivedPageFeedback = archivedSubmissions.length > 0
    ? await db
        .select({
          submissionId: pageFeedback.submissionId,
          proofPageId: pageFeedback.proofPageId,
          decision: pageFeedback.decision,
          notes: pageFeedback.notes,
          pageNumber: proofPages.pageNumber,
          fileName: proofFiles.fileName,
        })
        .from(pageFeedback)
        .innerJoin(proofPages, eq(pageFeedback.proofPageId, proofPages.id))
        .innerJoin(proofFiles, eq(proofPages.proofFileId, proofFiles.id))
        .where(inArray(pageFeedback.submissionId, archivedSubmissions.map((s) => s.id)))
    : [];

  const archivedPagesBySubmission: Record<string, typeof archivedPageFeedback> = {};
  for (const f of archivedPageFeedback) {
    (archivedPagesBySubmission[f.submissionId] ??= []).push(f);
  }

  const submissionByRound = Object.fromEntries(
    submissions.map((s) => [s.roundId, s]),
  );

  const allPageFeedback = submissions.length > 0
    ? await db
        .select({
          proofPageId: pageFeedback.proofPageId,
          decision: pageFeedback.decision,
          notes: pageFeedback.notes,
          submissionId: pageFeedback.submissionId,
        })
        .from(pageFeedback)
        .where(inArray(pageFeedback.submissionId, submissions.map((s) => s.id)))
    : [];

  // Map pageId → { decision, notes, submittedAt }
  const submissionById = Object.fromEntries(submissions.map((s) => [s.id, s]));
  const feedbackByPageId = Object.fromEntries(
    allPageFeedback.map((f) => [
      f.proofPageId,
      {
        decision: f.decision,
        notes: f.notes,
        submittedAt: submissionById[f.submissionId]?.submittedAt ?? null,
      },
    ]),
  );

  // Map rounds to typed shape
  const mappedRounds: Round[] = rawRounds.map((r) => {
    const submission = submissionByRound[r.id] ?? null;

    const pages: ProofPage[] = allPages
      .filter((p) => p.roundId === r.id)
      .map((p) => {
        const fb = feedbackByPageId[p.id] ?? null;
        const status: ProofPage["status"] =
          fb?.decision === "approved"           ? "approved"
          : fb?.decision === "changes_requested" ? "changes"
          : "pending";
        return {
          id: p.id,
          proofFileId: p.proofFileId,
          pageNumber: p.pageNumber,
          label: p.fileName,
          mimeType: p.mimeType,
          status,
          previewUrl: p.imageUrl,
          feedback: fb
            ? {
                comment: fb.notes ?? "",
                author: "Client",
                timestamp: fb.submittedAt?.toISOString() ?? new Date().toISOString(),
                locked: true,
              }
            : null,
        };
      });

    const status =
      r.status === "feedback_in" ? "feedback_received"
      : r.status === "draft"     ? "draft"
      : r.status === "sent"      ? "sent"
      : "complete";

    const archived = (archivedByRound[r.id] ?? [])
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .map((s) => ({
        id: s.id,
        overallDecision: s.overallDecision as "approved" | "changes_requested",
        submittedAt: s.submittedAt.toISOString(),
        archivedAt: s.archivedAt!.toISOString(),
        pages: (archivedPagesBySubmission[s.id] ?? [])
          .sort((a, b) => a.pageNumber - b.pageNumber)
          .map((f) => ({
            id: f.proofPageId,
            label: f.fileName,
            decision: f.decision as "approved" | "changes_requested",
            notes: f.notes ?? "",
          })),
      }));

    return {
      id: r.id,
      roundNumber: r.roundNumber,
      sentDate: r.sentAt?.toISOString() ?? null,
      feedbackDate: r.feedbackSubmittedAt?.toISOString() ?? null,
      status,
      overallDecision: (submission?.overallDecision ?? null) as "approved" | "changes_requested" | null,
      pages,
      archivedSubmissions: archived,
    };
  });

  const currentRound = rawRounds.length > 0
    ? Math.max(...rawRounds.map((r) => r.roundNumber))
    : 1;

  // ── Collaborators ─────────────────────────────────────────────────────────
  const collabRows = await db
    .select({
      id: users.id,
      name: users.fullName,
      email: users.email,
      avatarUrl: users.avatarUrl,
    })
    .from(projectCollaborators)
    .innerJoin(users, eq(projectCollaborators.userId, users.id))
    .where(eq(projectCollaborators.projectId, projectId));

  const collaborators: Collaborator[] = collabRows.map((c) => ({
    id: c.id,
    name: c.name ?? c.email,
    email: c.email,
    avatarUrl: c.avatarUrl,
  }));

  // ── Assigned team members ────────────────────────────────────────────────
  const assignedRows = await db
    .select({
      userId: users.id,
      name: users.fullName,
      email: users.email,
      avatarUrl: users.avatarUrl,
    })
    .from(projectAssignments)
    .innerJoin(users, eq(projectAssignments.userId, users.id))
    .where(eq(projectAssignments.projectId, projectId));

  const assignedMembers: AssignedMember[] = assignedRows.map((r) => ({
    userId: r.userId,
    name: r.name,
    email: r.email,
    avatarUrl: r.avatarUrl,
  }));

  // ── All studio members (for assign dropdown) ─────────────────────────────
  const studioMemberRows = await db
    .select({
      userId: users.id,
      name: users.fullName,
      email: users.email,
      avatarUrl: users.avatarUrl,
    })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .where(eq(studioMembers.studioId, studioId));

  const allStudioMembers: AssignedMember[] = studioMemberRows.map((r) => ({
    userId: r.userId,
    name: r.name,
    email: r.email,
    avatarUrl: r.avatarUrl,
  }));

  // ── Activity log ──────────────────────────────────────────────────────────
  const activityRows = await db
    .select({ id: activityLog.id, action: activityLog.action, createdAt: activityLog.createdAt })
    .from(activityLog)
    .where(eq(activityLog.projectId, projectId))
    .orderBy(desc(activityLog.createdAt))
    .limit(20);

  const activity: ActivityEntry[] = activityRows.map((a) => ({
    id: a.id,
    text: formatAction(a.action),
    timestamp: a.createdAt.toISOString(),
  }));

  // ── Past projects (same client, completed) ────────────────────────────────
  const pastRows = await db
    .select({
      id: projects.id,
      name: projects.name,
      status: projects.status,
      maxRounds: projects.maxRounds,
      deadline: projects.deadline,
      updatedAt: projects.updatedAt,
      portalToken: projects.portalToken,
      clientName: clients.fullName,
      clientAvatarUrl: clients.avatarUrl,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(
      and(
        eq(projects.studioId, studioId),
        eq(projects.clientId, row.clientId),
        eq(projects.status, "complete"),
        ne(projects.id, projectId),
      ),
    )
    .orderBy(desc(projects.updatedAt))
    .limit(10);

  const pastProjects: SerializedProject[] = pastRows.map((p) => ({
    id: p.id,
    name: p.name,
    clientName: p.clientName,
    clientAvatarUrl: p.clientAvatarUrl,
    status: p.status,
    currentRound: 0,
    maxRounds: p.maxRounds,
    deadline: p.deadline?.toISOString() ?? null,
    lastActivity: p.updatedAt.toISOString(),
    portalToken: p.portalToken,
    hasPendingChanges: false,
    latestRoundApproved: false,
    isOverdue: false,
  }));

  // ── Project files (moodboards, pitch decks, etc.) ────────────────────────
  const projectFileRows = await db
    .select({
      id: projectFiles.id,
      fileName: projectFiles.fileName,
      fileUrl: projectFiles.fileUrl,
      mimeType: projectFiles.mimeType,
      fileSizeBytes: projectFiles.fileSizeBytes,
      uploadedAt: projectFiles.uploadedAt,
    })
    .from(projectFiles)
    .where(eq(projectFiles.projectId, projectId))
    .orderBy(projectFiles.uploadedAt);

  const mappedProjectFiles: ProjectFile[] = projectFileRows.map((f) => ({
    id: f.id,
    fileName: f.fileName,
    fileUrl: f.fileUrl,
    mimeType: f.mimeType,
    fileSizeBytes: f.fileSizeBytes,
    uploadedAt: f.uploadedAt.toISOString(),
  }));

  return {
    id: row.id,
    name: row.name,
    status: row.status,
    clientName: row.clientName,
    clientEmail: row.clientEmail,
    clientAvatarUrl: row.clientAvatarUrl,
    startedAt: row.createdAt.toISOString(),
    deadline: row.deadline?.toISOString() ?? null,
    currentRound,
    maxRounds: row.maxRounds,
    lastActivity: row.updatedAt.toISOString(),
    portalToken: row.portalToken,
    collaboratorToken: row.collaboratorToken,
    collaborators,
    assignedMembers,
    studioMembers: allStudioMembers,
    rounds: mappedRounds,
    activity,
    projectFiles: mappedProjectFiles,
    pastProjects,
  };
}

function formatAction(action: string): string {
  const map: Record<string, string> = {
    "project.created":    "Project created",
    "round.created":      "Next round started",
    "round.sent":         "Round sent to client",
    "feedback.submitted": "Client submitted feedback",
    "round.complete":     "Round marked complete",
    "round.reopened":     "Round reopened for review",
    "project.complete":   "Project completed",
    "project.frozen":     "Project frozen",
  };
  return map[action] ?? action;
}
