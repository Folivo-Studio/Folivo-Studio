"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rounds, proofFiles, proofPages, projects, clients, studioMembers, users, feedbackSubmissions, projectCollaborators, projectAssignments, studios } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/log-activity";
import { sendRoundNotificationEmail } from "@/lib/email/send-round-notification";
import { sendCollaboratorInviteEmail } from "@/lib/email/send-collaborator-invite";
import { eq, and, isNull } from "drizzle-orm";

export async function deleteProject(input: {
  projectId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can delete projects.");
  }

  const [project] = await db
    .select({ id: projects.id, status: projects.status })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");
  if (project.status === "complete") {
    throw new Error("Completed projects cannot be deleted.");
  }

  await db.delete(projects).where(eq(projects.id, input.projectId));
  // All child rows (rounds, proofFiles, proofPages, pageFeedback, feedbackSubmissions,
  // projectFiles, activityLog, projectCollaborators) cascade automatically.
}

export async function extendRounds(input: {
  projectId: string;
  additionalRounds: number;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id, maxRounds: projects.maxRounds })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");
  if (!project.maxRounds) throw new Error("Project has unlimited rounds");

  await db
    .update(projects)
    .set({
      maxRounds: project.maxRounds + input.additionalRounds,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, input.projectId));

  revalidatePath(`/projects/${input.projectId}`);
}

export async function createNextRound(input: {
  projectId: string;
  roundNumber: number;
}): Promise<{ roundId: string }> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  const [newRound] = await db
    .insert(rounds)
    .values({
      projectId: input.projectId,
      roundNumber: input.roundNumber,
      status: "draft",
    })
    .returning({ id: rounds.id });

  // Keep project status as active while new round is being prepared
  await db
    .update(projects)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(projects.id, input.projectId));

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    roundId:   newRound.id,
    userId:    session.id,
    action:    "round.created",
  });

  revalidatePath(`/projects/${input.projectId}`);
  return { roundId: newRound.id };
}

export async function attachProofFile(input: {
  projectId: string;
  roundId: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  pageCount: number;
}): Promise<{ proofFileId: string }> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  // Verify project belongs to this studio
  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  const [insertedFile] = await db.insert(proofFiles).values({
    roundId: input.roundId,
    fileName: input.fileName,
    fileUrl: input.fileUrl,
    fileSizeBytes: input.fileSize,
    mimeType: input.mimeType,
    pageCount: input.pageCount,
  }).returning({ id: proofFiles.id });

  // One proofPage per file — clients scroll through the full document
  await db.insert(proofPages).values({
    proofFileId: insertedFile.id,
    roundId: input.roundId,
    pageNumber: 1,
    imageUrl: input.mimeType.startsWith("image/") ? input.fileUrl : null,
  });

  revalidatePath(`/projects/${input.projectId}`);
  return { proofFileId: insertedFile.id };
}

export async function deleteProofFile(input: {
  projectId: string;
  proofFileId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db.delete(proofFiles).where(eq(proofFiles.id, input.proofFileId));
  // proofPages cascade automatically

  revalidatePath(`/projects/${input.projectId}`);
}

export async function sendRoundToClient(input: {
  projectId: string;
  roundId: string;
  note?: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      portalToken: projects.portalToken,
      studioId: projects.studioId,
      clientEmail: clients.email,
      clientName: clients.fullName,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  const [round] = await db
    .select({ roundNumber: rounds.roundNumber })
    .from(rounds)
    .where(eq(rounds.id, input.roundId))
    .limit(1);

  await db
    .update(rounds)
    .set({
      status: "sent",
      sentAt: new Date(),
      ...(input.note ? { studioNote: input.note } : {}),
    })
    .where(eq(rounds.id, input.roundId));

  await db
    .update(projects)
    .set({ status: "awaiting_feedback", updatedAt: new Date() })
    .where(eq(projects.id, input.projectId));

  // Look up studio name for the email
  const [studioRow] = await db
    .select({ studioName: studios.name })
    .from(studios)
    .where(eq(studios.id, project.studioId))
    .limit(1);

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    roundId:   input.roundId,
    userId:    session.id,
    action:    "round.sent",
  });

  // Email the client (non-blocking — don't fail the action if email fails)
  try {
    const portalUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/portal/${project.portalToken}`;
    await sendRoundNotificationEmail({
      to: project.clientEmail,
      clientName: project.clientName.split(" ")[0],
      studioName: studioRow?.studioName ?? "Your studio",
      projectName: project.name,
      roundNumber: round?.roundNumber ?? 1,
      portalUrl,
      note: input.note,
    });
  } catch (e) {
    console.error("Failed to send round notification email:", e);
  }

  revalidatePath(`/projects/${input.projectId}`);
  revalidatePath("/dashboard");
}

export async function markProjectComplete(input: {
  projectId: string;
  roundId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can mark a project as complete.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await Promise.all([
    db.update(projects)
      .set({ status: "complete", completedAt: new Date(), updatedAt: new Date() })
      .where(eq(projects.id, input.projectId)),
    db.update(rounds)
      .set({ status: "complete", completedAt: new Date() })
      .where(eq(rounds.id, input.roundId)),
  ]);

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    roundId:   input.roundId,
    userId:    session.id,
    action:    "project.complete",
  });

  revalidatePath(`/projects/${input.projectId}`);
}

export async function freezeProject(input: {
  projectId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can freeze projects.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .update(projects)
    .set({ status: "frozen", frozenAt: new Date(), updatedAt: new Date() })
    .where(eq(projects.id, input.projectId));

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    userId:    session.id,
    action:    "project.frozen",
  });

  revalidatePath(`/projects/${input.projectId}`);
}

export async function unfreezeProject(input: {
  projectId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can unfreeze projects.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  // Determine the correct status to restore based on round states
  const projectRounds = await db
    .select({ status: rounds.status })
    .from(rounds)
    .where(eq(rounds.projectId, input.projectId));

  const hasSentRound = projectRounds.some((r) => r.status === "sent");
  const restoredStatus = hasSentRound ? "awaiting_feedback" : "active";

  await db
    .update(projects)
    .set({ status: restoredStatus, frozenAt: null, updatedAt: new Date() })
    .where(eq(projects.id, input.projectId));

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    userId:    session.id,
    action:    "project.unfrozen",
  });

  revalidatePath(`/projects/${input.projectId}`);
}

export async function closeRoundChanges(input: {
  projectId: string;
  roundId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .update(rounds)
    .set({ status: "complete", completedAt: new Date() })
    .where(eq(rounds.id, input.roundId));

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    roundId:   input.roundId,
    userId:    session.id,
    action:    "round.complete",
  });

  revalidatePath(`/projects/${input.projectId}`);
}

export async function reopenRound(input: {
  projectId: string;
  roundId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can reopen a round.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  // Archive the feedback submission (preserve for history) so the client can re-submit
  await db
    .update(feedbackSubmissions)
    .set({ archivedAt: new Date() })
    .where(and(
      eq(feedbackSubmissions.roundId, input.roundId),
      isNull(feedbackSubmissions.archivedAt),
    ));

  await Promise.all([
    db.update(rounds)
      .set({ status: "sent", feedbackSubmittedAt: null })
      .where(eq(rounds.id, input.roundId)),
    db.update(projects)
      .set({ status: "awaiting_feedback", updatedAt: new Date() })
      .where(eq(projects.id, input.projectId)),
  ]);

  await logActivity({
    studioId:  session.studioId,
    projectId: input.projectId,
    roundId:   input.roundId,
    userId:    session.id,
    action:    "round.reopened",
  });

  revalidatePath(`/projects/${input.projectId}`);
}

export async function addProjectCollaborator(input: {
  projectId: string;
  email: string;
  grantAllRounds: boolean;
}): Promise<{ alreadyExists: boolean }> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id, name: projects.name, collaboratorToken: projects.collaboratorToken })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  const email = input.email.trim().toLowerCase();

  // Find or create the user
  let [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    [user] = await db
      .insert(users)
      .values({ email })
      .returning({ id: users.id });
  }

  // Check for duplicate
  const [existing] = await db
    .select({ id: projectCollaborators.id })
    .from(projectCollaborators)
    .where(and(
      eq(projectCollaborators.projectId, input.projectId),
      eq(projectCollaborators.userId, user.id),
    ))
    .limit(1);

  if (existing) return { alreadyExists: true };

  // Determine round access: null = all rounds, number = from this round forward
  let accessFromRound: number | null = null;
  if (!input.grantAllRounds) {
    const allRounds = await db
      .select({ roundNumber: rounds.roundNumber })
      .from(rounds)
      .where(eq(rounds.projectId, input.projectId));
    accessFromRound = allRounds.length > 0
      ? Math.max(...allRounds.map((r) => r.roundNumber))
      : 1;
  }

  await db.insert(projectCollaborators).values({
    projectId: input.projectId,
    userId: user.id,
    accessFromRound,
  });

  // Send invite email with the permanent collaborator portal URL (no magic link — no expiry)
  try {
    const [studioRow] = await db
      .select({ name: studios.name })
      .from(studios)
      .where(eq(studios.id, session.studioId))
      .limit(1);

    const [inviterRow] = await db
      .select({ fullName: users.fullName, email: users.email })
      .from(users)
      .where(eq(users.id, session.id))
      .limit(1);

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const collaboratorUrl = `${appUrl}/portal/${project.collaboratorToken}`;

    const studioName = studioRow?.name ?? "Your studio";
    const invitedByName = inviterRow?.fullName ?? inviterRow?.email ?? "A team member";

    await sendCollaboratorInviteEmail({
      to: email,
      studioName,
      projectName: project.name,
      invitedByName,
      magicLinkUrl: collaboratorUrl,
    });
  } catch (e) {
    console.error("Failed to send collaborator invite email:", e);
  }

  revalidatePath(`/projects/${input.projectId}`);
  return { alreadyExists: false };
}

export async function removeProjectCollaborator(input: {
  projectId: string;
  userId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .delete(projectCollaborators)
    .where(and(
      eq(projectCollaborators.projectId, input.projectId),
      eq(projectCollaborators.userId, input.userId),
    ));

  revalidatePath(`/projects/${input.projectId}`);
}

export async function assignMember(input: {
  projectId: string;
  userId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can assign members.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .insert(projectAssignments)
    .values({ projectId: input.projectId, userId: input.userId })
    .onConflictDoNothing();

  revalidatePath(`/projects/${input.projectId}`);
}

export async function unassignMember(input: {
  projectId: string;
  userId: string;
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can unassign members.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .delete(projectAssignments)
    .where(
      and(
        eq(projectAssignments.projectId, input.projectId),
        eq(projectAssignments.userId, input.userId),
      ),
    );

  revalidatePath(`/projects/${input.projectId}`);
}

export async function updateProjectDeadline(input: {
  projectId: string;
  deadline: string | null; // ISO date string or null to clear
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can update the deadline.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  await db
    .update(projects)
    .set({
      deadline: input.deadline ? new Date(input.deadline) : null,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, input.projectId));

  revalidatePath(`/projects/${input.projectId}`);
}

export async function updateProjectMaxRounds(input: {
  projectId: string;
  maxRounds: number | null; // null = unlimited
}): Promise<void> {
  const session = await requireSession();
  if (!session.studioId) throw new Error("No studio");
  if (session.role !== "owner" && session.role !== "admin") {
    throw new Error("Only owners and admins can update the round limit.");
  }

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, input.projectId), eq(projects.studioId, session.studioId)))
    .limit(1);
  if (!project) throw new Error("Project not found");

  // Compute the current round count from the rounds table
  const roundRows = await db
    .select({ roundNumber: rounds.roundNumber })
    .from(rounds)
    .where(eq(rounds.projectId, input.projectId));
  const currentRound = roundRows.length > 0 ? Math.max(...roundRows.map((r) => r.roundNumber)) : 1;

  // Can't set max lower than the current round number
  if (input.maxRounds !== null && input.maxRounds < currentRound) {
    throw new Error(`Cannot set max rounds below current round (${currentRound}).`);
  }

  await db
    .update(projects)
    .set({
      maxRounds: input.maxRounds,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, input.projectId));

  revalidatePath(`/projects/${input.projectId}`);
}
