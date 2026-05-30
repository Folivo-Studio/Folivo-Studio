import { eq, and, desc, ne, or, isNull, isNotNull, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  projects,
  studios,
  clients,
  rounds,
  proofFiles,
  proofPages,
  feedbackSubmissions,
  pageFeedback,
  studioMembers,
  users,
  projectFiles,
} from "@/lib/db/schema";

export type PortalStudio = {
  name: string;
  tagline: string | null;
  logoInitial: string;
  logoUrl: string | null;
  brandColor: string;
  accountEmail: string;
  contactMethods: { type: string; value: string }[];
};

export type PortalActiveProject = {
  id: string;
  name: string;
  currentRound: number;
  maxRounds: number | null;
  deadline: string | null; // ISO string
  awaitingFeedback: boolean;
  feedbackSubmitted: boolean; // true when client has submitted for the current round
  proof: {
    roundId: string;
    fileName: string;
    sharedAt: string;
    pageCount: number;
  } | null;
};

export type PortalPastProject = {
  id: string;
  name: string;
  completedRounds: number;
  completedAt: string;
};

export type PortalProjectFile = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string;
};

export type PortalData = {
  studio: PortalStudio;
  clientFirstName: string;
  readOnly: boolean;
  hasProof: boolean;
  isComplete: boolean;
  isFrozen: boolean;
  isOverdueFreeze: boolean; // frozen because the approval deadline passed (not manually frozen)
  completedAt: string | null;
  activeProject: PortalActiveProject | null;
  pastProjects: PortalPastProject[];
  projectOverviewFiles: PortalProjectFile[];
};

export async function getPortalData(token: string): Promise<PortalData | null> {
  // ── Project by token (client portal or collaborator view-only) ────────────
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      status: projects.status,
      completedAt: projects.completedAt,
      maxRounds: projects.maxRounds,
      deadline: projects.deadline,
      overdueNotifiedAt: projects.overdueNotifiedAt,
      studioId: projects.studioId,
      clientId: projects.clientId,
      clientFullName: clients.fullName,
      collaboratorToken: projects.collaboratorToken,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);

  if (!project) return null;

  const readOnly = project.collaboratorToken === token;

  // ── Studio ────────────────────────────────────────────────────────────────
  const [studio] = await db
    .select({
      name: studios.name,
      tagline: studios.tagline,
      logoUrl: studios.logoUrl,
      brandColors: studios.brandColors,
      contactMethods: studios.contactMethods,
    })
    .from(studios)
    .where(eq(studios.id, project.studioId))
    .limit(1);

  if (!studio) return null;

  // Studio owner email for fallback contact
  const [owner] = await db
    .select({ email: users.email })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .where(and(eq(studioMembers.studioId, project.studioId), eq(studioMembers.role, "owner")))
    .limit(1);

  const brandColor =
    Array.isArray(studio.brandColors) && studio.brandColors.length > 0
      ? studio.brandColors[0].hex
      : "#6B9080";

  const storedContacts = Array.isArray(studio.contactMethods) ? studio.contactMethods : [];

  const portalStudio: PortalStudio = {
    name: studio.name,
    tagline: studio.tagline,
    logoInitial: studio.name.charAt(0).toUpperCase(),
    logoUrl: studio.logoUrl,
    brandColor,
    accountEmail: owner?.email ?? "",
    contactMethods: storedContacts,
  };

  // ── Current round ─────────────────────────────────────────────────────────
  const allRounds = await db
    .select({
      id: rounds.id,
      roundNumber: rounds.roundNumber,
      status: rounds.status,
      sentAt: rounds.sentAt,
      deadline: rounds.deadline,
    })
    .from(rounds)
    .where(eq(rounds.projectId, project.id))
    .orderBy(rounds.roundNumber);

  const currentRoundNumber = allRounds.length > 0
    ? Math.max(...allRounds.map((r) => r.roundNumber))
    : 1;

  const sentRounds = allRounds.filter((r) => r.status !== "draft");
  const latestSentRound = sentRounds[sentRounds.length - 1] ?? null;

  let proof: PortalActiveProject["proof"] = null;
  let hasProof = false;

  if (latestSentRound) {
    const [file] = await db
      .select({
        fileName: proofFiles.fileName,
        uploadedAt: proofFiles.uploadedAt,
        pageCount: proofFiles.pageCount,
      })
      .from(proofFiles)
      .where(eq(proofFiles.roundId, latestSentRound.id))
      .limit(1);

    if (file) {
      hasProof = true;
      proof = {
        roundId: latestSentRound.id,
        fileName: file.fileName,
        sharedAt: file.uploadedAt.toISOString(),
        pageCount: file.pageCount ?? 1,
      };
    }
  }

  const activeProject: PortalActiveProject = {
    id: project.id,
    name: project.name,
    currentRound: currentRoundNumber,
    maxRounds: project.maxRounds,
    deadline: project.deadline?.toISOString() ?? null,
    awaitingFeedback: latestSentRound?.status === "sent",
    feedbackSubmitted: latestSentRound?.status === "feedback_in",
    proof,
  };

  // ── Past completed projects (same client, same studio) ────────────────────
  const pastRows = await db
    .select({
      id: projects.id,
      name: projects.name,
      completedAt: projects.completedAt,
    })
    .from(projects)
    .where(
      and(
        eq(projects.studioId, project.studioId),
        eq(projects.clientId, project.clientId),
        eq(projects.status, "complete"),
        ne(projects.id, project.id),
      ),
    )
    .orderBy(desc(projects.completedAt))
    .limit(20);

  // Count rounds per past project
  const pastProjects: PortalPastProject[] = await Promise.all(
    pastRows.map(async (p) => {
      const roundRows = await db
        .select({ roundNumber: rounds.roundNumber })
        .from(rounds)
        .where(eq(rounds.projectId, p.id));
      return {
        id: p.id,
        name: p.name,
        completedRounds: roundRows.length,
        completedAt: p.completedAt?.toISOString() ?? new Date().toISOString(),
      };
    }),
  );

  const clientFirstName = project.clientFullName.split(" ")[0];

  // ── Project overview files ────────────────────────────────────────────────────
  const overviewFileRows = await db
    .select({
      id: projectFiles.id,
      fileName: projectFiles.fileName,
      fileUrl: projectFiles.fileUrl,
      mimeType: projectFiles.mimeType,
      fileSizeBytes: projectFiles.fileSizeBytes,
      uploadedAt: projectFiles.uploadedAt,
    })
    .from(projectFiles)
    .where(eq(projectFiles.projectId, project.id))
    .orderBy(projectFiles.uploadedAt);

  const projectOverviewFiles: PortalProjectFile[] = overviewFileRows.map((f) => ({
    id: f.id,
    fileName: f.fileName,
    fileUrl: f.fileUrl,
    mimeType: f.mimeType,
    fileSizeBytes: f.fileSizeBytes,
    uploadedAt: f.uploadedAt.toISOString(),
  }));

  return {
    studio: portalStudio,
    clientFirstName,
    readOnly,
    hasProof,
    isComplete: project.status === "complete",
    isFrozen: project.status === "frozen",
    isOverdueFreeze: project.overdueNotifiedAt !== null,
    completedAt: project.completedAt?.toISOString() ?? null,
    activeProject,
    pastProjects,
    projectOverviewFiles,
  };
}

// ─── Proof entry page data ────────────────────────────────────────────────────

export type ArchivedSubmissionPage = {
  id: string;
  label: string;
  decision: "approved" | "changes_requested";
  notes: string;
};

export type ProofEntryData = {
  studio: { name: string; tagline: string; logoInitial: string; logoUrl: string | null; brandColor: string; accountEmail: string };
  project: { name: string; currentRound: number; maxRounds: number | null };
  round: { id: string; sharedAt: string; studioNote: string | null; file: { name: string; pageCount: number } };
  clientFirstName: string;
  alreadySubmitted: boolean;
  readOnly: boolean;
  // previous archived submissions for this round (shown to client after reopen)
  archivedSubmissions: { id: string; overallDecision: "approved" | "changes_requested"; submittedAt: string; pages: ArchivedSubmissionPage[] }[];
};

export async function getProofEntry(token: string, roundId: string): Promise<(ProofEntryData & { projectComplete: boolean }) | null> {
  const [project] = await db
    .select({
      id: projects.id, name: projects.name, studioId: projects.studioId,
      clientId: projects.clientId, clientName: clients.fullName, maxRounds: projects.maxRounds,
      collaboratorToken: projects.collaboratorToken, status: projects.status,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);
  if (!project) return null;

  const readOnly = project.collaboratorToken === token;

  const [studio] = await db
    .select({ name: studios.name, tagline: studios.tagline, logoUrl: studios.logoUrl, brandColors: studios.brandColors })
    .from(studios).where(eq(studios.id, project.studioId)).limit(1);
  if (!studio) return null;

  const [round] = await db
    .select({ id: rounds.id, status: rounds.status, studioNote: rounds.studioNote, sentAt: rounds.sentAt })
    .from(rounds)
    .where(and(eq(rounds.id, roundId), eq(rounds.projectId, project.id)))
    .limit(1);
  if (!round || round.status === "draft") return null;

  const [file] = await db
    .select({ fileName: proofFiles.fileName, pageCount: proofFiles.pageCount, uploadedAt: proofFiles.uploadedAt })
    .from(proofFiles).where(eq(proofFiles.roundId, roundId)).limit(1);
  if (!file) return null;

  const allRounds = await db.select({ n: rounds.roundNumber }).from(rounds).where(eq(rounds.projectId, project.id));
  const currentRound = allRounds.length > 0 ? Math.max(...allRounds.map((r) => r.n)) : 1;

  const [submission] = await db
    .select({ id: feedbackSubmissions.id })
    .from(feedbackSubmissions)
    .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId), isNull(feedbackSubmissions.archivedAt)))
    .limit(1);

  const archivedRows = await db
    .select({ id: feedbackSubmissions.id, overallDecision: feedbackSubmissions.overallDecision, submittedAt: feedbackSubmissions.submittedAt })
    .from(feedbackSubmissions)
    .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId), isNotNull(feedbackSubmissions.archivedAt)))
    .orderBy(desc(feedbackSubmissions.submittedAt));

  // Per-page feedback for each archived submission
  const archivedPageRows = archivedRows.length > 0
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
        .where(inArray(pageFeedback.submissionId, archivedRows.map((s) => s.id)))
    : [];

  const archivedPagesBySubmission: Record<string, typeof archivedPageRows> = {};
  for (const f of archivedPageRows) {
    (archivedPagesBySubmission[f.submissionId] ??= []).push(f);
  }

  const brandColor = Array.isArray(studio.brandColors) && studio.brandColors.length > 0
    ? studio.brandColors[0].hex : "#6B9080";

  const [owner] = await db
    .select({ email: users.email })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .where(and(eq(studioMembers.studioId, project.studioId), eq(studioMembers.role, "owner")))
    .limit(1);

  return {
    projectComplete: project.status === "complete",
    studio: { name: studio.name, tagline: studio.tagline ?? "", logoInitial: studio.name.charAt(0).toUpperCase(), logoUrl: studio.logoUrl, brandColor, accountEmail: owner?.email ?? "" },
    project: { name: project.name, currentRound, maxRounds: project.maxRounds },
    round: {
      id: round.id,
      sharedAt: round.sentAt?.toISOString() ?? file.uploadedAt.toISOString(),
      studioNote: round.studioNote,
      file: { name: file.fileName, pageCount: file.pageCount ?? 1 },
    },
    clientFirstName: project.clientName.split(" ")[0],
    alreadySubmitted: !!submission,
    readOnly,
    archivedSubmissions: archivedRows.map((s) => ({
      id: s.id,
      overallDecision: s.overallDecision as "approved" | "changes_requested",
      submittedAt: s.submittedAt.toISOString(),
      pages: (archivedPagesBySubmission[s.id] ?? [])
        .sort((a, b) => a.pageNumber - b.pageNumber)
        .map((f) => ({
          id: f.proofPageId,
          label: f.fileName,
          decision: f.decision as "approved" | "changes_requested",
          notes: f.notes ?? "",
        })),
    })),
  };
}

// ─── Proof review page data ───────────────────────────────────────────────────

export type ProofPage = { id: string; label: string; pageNumber: number; imageUrl: string | null };
export type ProofFile = { id: string; fileName: string; fileUrl: string; mimeType: string; pages: ProofPage[] };

export type ProofReviewData = {
  studio: { name: string; logoInitial: string; logoUrl: string | null; brandColor: string };
  project: { name: string };
  round: {
    id: string;
    number: number;
    files: ProofFile[];
  };
  client: { id: string; firstName: string; fullName: string };
  alreadySubmitted: boolean;
  readOnly: boolean;
  // Keyed by proofPageId — most recent archived submission's feedback, shown in the review panel
  previousFeedback: Record<string, { decision: "approved" | "changes_requested"; notes: string }>;
};

export async function getProofReview(token: string, roundId: string): Promise<(ProofReviewData & { projectComplete: boolean }) | null> {
  const [project] = await db
    .select({ id: projects.id, name: projects.name, studioId: projects.studioId, clientId: projects.clientId, clientName: clients.fullName, collaboratorToken: projects.collaboratorToken, status: projects.status })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);
  if (!project) return null;

  const readOnly = project.collaboratorToken === token;

  const [studio] = await db
    .select({ name: studios.name, logoUrl: studios.logoUrl, brandColors: studios.brandColors })
    .from(studios).where(eq(studios.id, project.studioId)).limit(1);
  if (!studio) return null;

  const [round] = await db
    .select({ id: rounds.id, roundNumber: rounds.roundNumber, status: rounds.status })
    .from(rounds)
    .where(and(eq(rounds.id, roundId), eq(rounds.projectId, project.id)))
    .limit(1);
  if (!round || round.status === "draft") return null;

  const files = await db
    .select({ id: proofFiles.id, fileName: proofFiles.fileName, fileUrl: proofFiles.fileUrl, mimeType: proofFiles.mimeType })
    .from(proofFiles).where(eq(proofFiles.roundId, roundId))
    .orderBy(proofFiles.id);
  if (files.length === 0) return null;

  const allPages = await db
    .select({ id: proofPages.id, pageNumber: proofPages.pageNumber, imageUrl: proofPages.imageUrl, proofFileId: proofPages.proofFileId })
    .from(proofPages).where(eq(proofPages.roundId, roundId))
    .orderBy(proofPages.proofFileId, proofPages.pageNumber);

  const brandColor = Array.isArray(studio.brandColors) && studio.brandColors.length > 0
    ? studio.brandColors[0].hex : "#6B9080";

  const [existingSubmission] = await db
    .select({ id: feedbackSubmissions.id })
    .from(feedbackSubmissions)
    .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId), isNull(feedbackSubmissions.archivedAt)))
    .limit(1);

  // Most recent archived submission → used as "previous feedback" reference in the review panel
  const [latestArchived] = await db
    .select({ id: feedbackSubmissions.id })
    .from(feedbackSubmissions)
    .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId), isNotNull(feedbackSubmissions.archivedAt)))
    .orderBy(desc(feedbackSubmissions.submittedAt))
    .limit(1);

  let previousFeedback: Record<string, { decision: "approved" | "changes_requested"; notes: string }> = {};
  if (latestArchived) {
    const prevRows = await db
      .select({ proofPageId: pageFeedback.proofPageId, decision: pageFeedback.decision, notes: pageFeedback.notes })
      .from(pageFeedback)
      .where(eq(pageFeedback.submissionId, latestArchived.id));
    previousFeedback = Object.fromEntries(
      prevRows.map((f) => [f.proofPageId, { decision: f.decision as "approved" | "changes_requested", notes: f.notes ?? "" }])
    );
  }

  return {
    studio: { name: studio.name, logoInitial: studio.name.charAt(0).toUpperCase(), logoUrl: studio.logoUrl, brandColor },
    project: { name: project.name },
    round: {
      id: round.id,
      number: round.roundNumber,
      files: files.map((f) => ({
        id: f.id,
        fileName: f.fileName,
        fileUrl: f.fileUrl,
        mimeType: f.mimeType ?? "application/pdf",
        pages: allPages
          .filter((p) => p.proofFileId === f.id)
          .map((p) => ({ id: p.id, label: `Page ${p.pageNumber}`, pageNumber: p.pageNumber, imageUrl: p.imageUrl })),
      })),
    },
    client: { id: project.clientId, firstName: project.clientName.split(" ")[0], fullName: project.clientName },
    alreadySubmitted: !!existingSubmission,
    readOnly,
    previousFeedback,
    projectComplete: project.status === "complete",
  };
}

// ─── Portal welcome data ──────────────────────────────────────────────────────

export type PortalWelcomeData = {
  studio: {
    name: string;
    tagline: string | null;
    logoInitial: string;
    logoUrl: string | null;
    brandColor: string;
  };
};

export async function getPortalWelcomeData(token: string): Promise<PortalWelcomeData | null> {
  const [project] = await db
    .select({ studioId: projects.studioId })
    .from(projects)
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);
  if (!project) return null;

  const [studio] = await db
    .select({ name: studios.name, tagline: studios.tagline, logoUrl: studios.logoUrl, brandColors: studios.brandColors })
    .from(studios)
    .where(eq(studios.id, project.studioId))
    .limit(1);
  if (!studio) return null;

  const brandColor =
    Array.isArray(studio.brandColors) && studio.brandColors.length > 0
      ? studio.brandColors[0].hex
      : "#6B9080";

  return {
    studio: {
      name: studio.name,
      tagline: studio.tagline,
      logoInitial: studio.name.charAt(0).toUpperCase(),
      logoUrl: studio.logoUrl,
      brandColor,
    },
  };
}

// ─── Past project detail ──────────────────────────────────────────────────────

export type PastProjectDetailData = {
  studio: {
    name: string;
    tagline: string | null;
    logoInitial: string;
    logoUrl: string | null;
    brandColor: string;
  };
  project: {
    id: string;
    name: string;
    completedAt: string;
    totalRounds: number;
  };
  rounds: {
    id: string;
    roundNumber: number;
    sharedAt: string;
    submittedAt: string;
    file: { name: string; pageCount: number; fileUrl: string };
    pages: { id: string; pageNumber: number; label: string; choice: "approved" | "changes"; note: string }[];
  }[];
  invoices: never[];
};

export async function getPastProjectDetail(
  token: string,
  projectId: string,
): Promise<PastProjectDetailData | null> {
  // 1. Resolve reference project by portal/collaborator token → studioId + clientId
  const [refProject] = await db
    .select({ studioId: projects.studioId, clientId: projects.clientId })
    .from(projects)
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);
  if (!refProject) return null;

  // 2. Verify the requested past project belongs to the same studio + client and is complete
  const [pastProject] = await db
    .select({
      id: projects.id,
      name: projects.name,
      completedAt: projects.completedAt,
      studioId: projects.studioId,
      clientId: projects.clientId,
    })
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.studioId, refProject.studioId),
        eq(projects.clientId, refProject.clientId),
        eq(projects.status, "complete"),
      ),
    )
    .limit(1);
  if (!pastProject) return null;

  // 3. Studio details
  const [studio] = await db
    .select({ name: studios.name, tagline: studios.tagline, logoUrl: studios.logoUrl, brandColors: studios.brandColors })
    .from(studios)
    .where(eq(studios.id, pastProject.studioId))
    .limit(1);
  if (!studio) return null;

  const brandColor =
    Array.isArray(studio.brandColors) && studio.brandColors.length > 0
      ? studio.brandColors[0].hex
      : "#6B9080";

  // 4. All non-draft rounds for this project
  const roundRows = await db
    .select({
      id: rounds.id,
      roundNumber: rounds.roundNumber,
      sentAt: rounds.sentAt,
      completedAt: rounds.completedAt,
    })
    .from(rounds)
    .where(and(eq(rounds.projectId, pastProject.id), ne(rounds.status, "draft")))
    .orderBy(rounds.roundNumber);

  // 5. Per-round: proof file + feedback
  const roundsData = await Promise.all(
    roundRows.map(async (round) => {
      const [file] = await db
        .select({
          fileName: proofFiles.fileName,
          fileUrl: proofFiles.fileUrl,
          pageCount: proofFiles.pageCount,
        })
        .from(proofFiles)
        .where(eq(proofFiles.roundId, round.id))
        .limit(1);

      // Most recent feedback submission (archived or active)
      const [submission] = await db
        .select({ id: feedbackSubmissions.id, submittedAt: feedbackSubmissions.submittedAt })
        .from(feedbackSubmissions)
        .where(
          and(
            eq(feedbackSubmissions.roundId, round.id),
            eq(feedbackSubmissions.clientId, pastProject.clientId),
          ),
        )
        .orderBy(desc(feedbackSubmissions.submittedAt))
        .limit(1);

      const pageRows = submission
        ? await db
            .select({
              proofPageId: pageFeedback.proofPageId,
              decision: pageFeedback.decision,
              notes: pageFeedback.notes,
              pageNumber: proofPages.pageNumber,
            })
            .from(pageFeedback)
            .innerJoin(proofPages, eq(pageFeedback.proofPageId, proofPages.id))
            .where(eq(pageFeedback.submissionId, submission.id))
            .orderBy(proofPages.pageNumber)
        : [];

      const sharedAt =
        round.sentAt?.toISOString() ?? round.completedAt?.toISOString() ?? new Date().toISOString();
      const submittedAt = submission?.submittedAt.toISOString() ?? sharedAt;

      return {
        id: round.id,
        roundNumber: round.roundNumber,
        sharedAt,
        submittedAt,
        file: file
          ? { name: file.fileName, pageCount: file.pageCount ?? 1, fileUrl: file.fileUrl }
          : { name: "Unknown file", pageCount: 1, fileUrl: "" },
        pages: pageRows.map((p) => ({
          id: p.proofPageId,
          pageNumber: p.pageNumber,
          label: `Page ${p.pageNumber}`,
          choice: (p.decision === "approved" ? "approved" : "changes") as "approved" | "changes",
          note: p.notes ?? "",
        })),
      };
    }),
  );

  return {
    studio: {
      name: studio.name,
      tagline: studio.tagline,
      logoInitial: studio.name.charAt(0).toUpperCase(),
      logoUrl: studio.logoUrl,
      brandColor,
    },
    project: {
      id: pastProject.id,
      name: pastProject.name,
      completedAt: pastProject.completedAt?.toISOString() ?? new Date().toISOString(),
      totalRounds: roundRows.length,
    },
    rounds: roundsData,
    invoices: [],
  };
}

// ─── Submitted feedback page data ─────────────────────────────────────────────

export type SubmittedFeedbackData = {
  studio: { name: string; tagline: string; logoInitial: string; logoUrl: string | null; brandColor: string; accountEmail: string };
  client: { firstName: string };
  project: { name: string; currentRound: number; maxRounds: number | null };
  submittedAt: string;
  pages: { id: string; label: string; pageNumber: number; choice: "approved" | "changes"; note: string }[];
};

export async function getSubmittedFeedback(token: string, roundId: string): Promise<SubmittedFeedbackData | null> {
  const [project] = await db
    .select({ id: projects.id, name: projects.name, studioId: projects.studioId, clientId: projects.clientId, clientName: clients.fullName, maxRounds: projects.maxRounds, collaboratorToken: projects.collaboratorToken })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(or(eq(projects.portalToken, token), eq(projects.collaboratorToken, token)))
    .limit(1);
  if (!project) return null;

  const [studio] = await db
    .select({ name: studios.name, tagline: studios.tagline, logoUrl: studios.logoUrl, brandColors: studios.brandColors })
    .from(studios).where(eq(studios.id, project.studioId)).limit(1);
  if (!studio) return null;

  const allRounds = await db.select({ n: rounds.roundNumber }).from(rounds).where(eq(rounds.projectId, project.id));
  const currentRound = allRounds.length > 0 ? Math.max(...allRounds.map((r) => r.n)) : 1;

  // Try active submission first; fall back to most recent archived one
  // (so the client can still view their previous feedback after a reopen)
  let submission = await db
    .select({ id: feedbackSubmissions.id, submittedAt: feedbackSubmissions.submittedAt })
    .from(feedbackSubmissions)
    .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId), isNull(feedbackSubmissions.archivedAt)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!submission) {
    // Fall back to most recently archived submission for this round
    const [archived] = await db
      .select({ id: feedbackSubmissions.id, submittedAt: feedbackSubmissions.submittedAt })
      .from(feedbackSubmissions)
      .where(and(eq(feedbackSubmissions.roundId, roundId), eq(feedbackSubmissions.clientId, project.clientId)))
      .orderBy(desc(feedbackSubmissions.submittedAt))
      .limit(1);
    submission = archived ?? null;
  }

  if (!submission) return null;

  const feedbackRows = await db
    .select({
      pageId: proofPages.id,
      pageNumber: proofPages.pageNumber,
      decision: pageFeedback.decision,
      notes: pageFeedback.notes,
    })
    .from(pageFeedback)
    .innerJoin(proofPages, eq(pageFeedback.proofPageId, proofPages.id))
    .where(eq(pageFeedback.submissionId, submission.id))
    .orderBy(proofPages.pageNumber);

  const brandColor = Array.isArray(studio.brandColors) && studio.brandColors.length > 0
    ? studio.brandColors[0].hex : "#6B9080";

  const [subOwner] = await db
    .select({ email: users.email })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .where(and(eq(studioMembers.studioId, project.studioId), eq(studioMembers.role, "owner")))
    .limit(1);

  return {
    studio: { name: studio.name, tagline: studio.tagline ?? "", logoInitial: studio.name.charAt(0).toUpperCase(), logoUrl: studio.logoUrl, brandColor, accountEmail: subOwner?.email ?? "" },
    client: { firstName: project.clientName.split(" ")[0] },
    project: { name: project.name, currentRound, maxRounds: project.maxRounds },
    submittedAt: submission.submittedAt.toISOString(),
    pages: feedbackRows.map((r) => ({
      id: r.pageId,
      label: `File ${r.pageNumber}`,
      pageNumber: r.pageNumber,
      choice: r.decision === "approved" ? "approved" : "changes",
      note: r.notes ?? "",
    })),
  };
}
