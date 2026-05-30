"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  projects,
  clients,
  rounds,
  feedbackSubmissions,
  pageFeedback,
  studioMembers,
  users,
  studios,
} from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { sendFeedbackNotificationEmail } from "@/lib/email/send-feedback-notification";
import { logActivity } from "@/lib/db/log-activity";

export async function submitFeedback(input: {
  token: string;
  roundId: string;
  pages: { proofPageId: string; decision: "approved" | "changes_requested"; notes: string }[];
  overallDecision: "approved" | "changes_requested";
}): Promise<void> {
  // Look up project by portal token
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      studioId: projects.studioId,
      clientId: projects.clientId,
      clientName: clients.fullName,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(eq(projects.portalToken, input.token))
    .limit(1);
  if (!project) throw new Error("Project not found");

  // Verify round belongs to this project
  const [round] = await db
    .select({ id: rounds.id, roundNumber: rounds.roundNumber, status: rounds.status })
    .from(rounds)
    .where(and(eq(rounds.id, input.roundId), eq(rounds.projectId, project.id)))
    .limit(1);
  if (!round) throw new Error("Round not found");
  if (round.status === "draft") throw new Error("Round not yet sent");

  // Insert feedback submission
  const [submission] = await db
    .insert(feedbackSubmissions)
    .values({
      roundId: input.roundId,
      clientId: project.clientId,
      overallDecision: input.overallDecision,
    })
    .returning({ id: feedbackSubmissions.id });

  // Insert per-page feedback
  if (input.pages.length > 0) {
    await db.insert(pageFeedback).values(
      input.pages.map((p) => ({
        submissionId: submission.id,
        proofPageId: p.proofPageId,
        decision: p.decision,
        notes: p.notes || null,
      }))
    );
  }

  // Update round status to feedback_in
  await db
    .update(rounds)
    .set({ status: "feedback_in", feedbackSubmittedAt: new Date() })
    .where(eq(rounds.id, input.roundId));

  // Update project status back to active (studio needs to review)
  await db
    .update(projects)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(projects.id, project.id));

  await logActivity({
    studioId:  project.studioId,
    projectId: project.id,
    roundId:   input.roundId,
    clientId:  project.clientId,
    action:    "feedback.submitted",
    metadata:  { decision: input.overallDecision },
  });

  // Look up studio owner email
  const [owner] = await db
    .select({ email: users.email, studioName: studios.name })
    .from(studioMembers)
    .innerJoin(users, eq(studioMembers.userId, users.id))
    .innerJoin(studios, eq(studioMembers.studioId, studios.id))
    .where(and(eq(studioMembers.studioId, project.studioId), eq(studioMembers.role, "owner")))
    .limit(1);

  // Email studio (non-blocking)
  try {
    if (owner?.email) {
      const projectUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/projects/${project.id}`;
      await sendFeedbackNotificationEmail({
        to: owner.email,
        studioName: owner.studioName,
        clientName: project.clientName,
        projectName: project.name,
        roundNumber: round.roundNumber,
        decision: input.overallDecision,
        projectUrl,
      });
    }
  } catch (e) {
    console.error("Failed to send feedback notification email:", e);
  }

  revalidatePath(`/projects/${project.id}`);
  revalidatePath("/dashboard");
}
