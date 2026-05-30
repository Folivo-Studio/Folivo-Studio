import { eq, and, ne, inArray, isNull } from "drizzle-orm";
import { differenceInDays, formatDistanceToNow } from "date-fns";
import { db } from "@/lib/db";
import {
  projects,
  clients,
  rounds,
  feedbackSubmissions,
  projectAssignments,
} from "@/lib/db/schema";
import type { ProjectNotifications, NotificationItem } from "@/app/notifications/_components/types";

/**
 * Lightweight check — returns true if this studio has any actionable notifications.
 * Used to light up the TopBar bell without running the full notifications query.
 */
export async function hasNotificationsForStudio(
  studioId: string,
  opts?: { role?: string | null; userId?: string },
): Promise<boolean> {
  const data = await getNotificationsData(studioId, opts);
  return data.length > 0;
}

export async function getNotificationsData(
  studioId: string,
  opts?: { role?: string | null; userId?: string },
): Promise<ProjectNotifications[]> {
  const now = new Date();

  // Members only see notifications for their assigned projects
  let assignedIds: string[] | null = null;
  if (opts?.role === "member" && opts?.userId) {
    const assigned = await db
      .select({ projectId: projectAssignments.projectId })
      .from(projectAssignments)
      .where(eq(projectAssignments.userId, opts.userId));
    assignedIds = assigned.map((a) => a.projectId);
    if (assignedIds.length === 0) return [];
  }

  // ── All non-complete projects for this studio ─────────────────────────────
  const projectRows = await db
    .select({
      id: projects.id,
      name: projects.name,
      status: projects.status,
      deadline: projects.deadline,
      clientName: clients.fullName,
    })
    .from(projects)
    .innerJoin(clients, eq(projects.clientId, clients.id))
    .where(
      and(
        eq(projects.studioId, studioId),
        ne(projects.status, "complete"),
        assignedIds ? inArray(projects.id, assignedIds) : undefined,
      )
    );

  if (projectRows.length === 0) return [];

  const projectIds = projectRows.map((p) => p.id);

  // ── All rounds for those projects ─────────────────────────────────────────
  const roundRows = await db
    .select({
      id: rounds.id,
      projectId: rounds.projectId,
      roundNumber: rounds.roundNumber,
      status: rounds.status,
      sentAt: rounds.sentAt,
    })
    .from(rounds)
    .where(inArray(rounds.projectId, projectIds));

  // ── Feedback submissions for those rounds ─────────────────────────────────
  const roundIds = roundRows.map((r) => r.id);
  const submissionRows = roundIds.length > 0
    ? await db
        .select({
          id: feedbackSubmissions.id,
          roundId: feedbackSubmissions.roundId,
          submittedAt: feedbackSubmissions.submittedAt,
          overallDecision: feedbackSubmissions.overallDecision,
        })
        .from(feedbackSubmissions)
        .where(and(inArray(feedbackSubmissions.roundId, roundIds), isNull(feedbackSubmissions.archivedAt)))
    : [];

  // Index for easy lookup
  const roundsByProject: Record<string, typeof roundRows> = {};
  for (const r of roundRows) {
    (roundsByProject[r.projectId] ??= []).push(r);
  }
  const submissionByRound: Record<string, typeof submissionRows[number]> = {};
  for (const s of submissionRows) {
    submissionByRound[s.roundId] = s;
  }

  // ── Build per-project notification lists ─────────────────────────────────
  const result: ProjectNotifications[] = [];

  for (const project of projectRows) {
    const projectRounds = roundsByProject[project.id] ?? [];
    const clientFirstName = project.clientName.split(" ")[0];
    const items: NotificationItem[] = [];

    // 1. Feedback received notifications
    for (const round of projectRounds) {
      const submission = submissionByRound[round.id];
      if (!submission) continue;

      const isApproved = submission.overallDecision === "approved";
      items.push({
        id: `feedback-${submission.id}`,
        priority: "feedback",
        title: isApproved ? "All files approved" : "Changes requested",
        subtitle: isApproved
          ? `${clientFirstName} approved all files in Round ${round.roundNumber}`
          : `${clientFirstName} submitted feedback on Round ${round.roundNumber}`,
        timestamp: submission.submittedAt.toISOString(),
        detail: isApproved
          ? `${clientFirstName} has approved all files in Round ${round.roundNumber}. You can now mark the project as complete or begin the next round.`
          : `${clientFirstName} has requested changes on Round ${round.roundNumber}. Open the project to view their notes and start the next round.`,
      });
    }

    // 2. Feedback overdue — sent round with no submission, sentAt > 5 days ago
    for (const round of projectRounds) {
      if (round.status !== "sent") continue;
      if (!round.sentAt) continue;
      const submission = submissionByRound[round.id];
      if (submission) continue; // already submitted

      const daysSinceSent = differenceInDays(now, round.sentAt);
      if (daysSinceSent < 5) continue;

      items.push({
        id: `overdue-${round.id}`,
        priority: "urgent",
        title: "Feedback overdue",
        subtitle: `Round ${round.roundNumber} has been awaiting feedback for ${daysSinceSent} day${daysSinceSent !== 1 ? "s" : ""}`,
        timestamp: round.sentAt.toISOString(),
        detail: `${clientFirstName} hasn't responded to Round ${round.roundNumber} yet. Consider following up directly.`,
      });
    }

    // 3. Deadline approaching (within 3 days) or past
    if (project.deadline) {
      const daysUntil = differenceInDays(project.deadline, now);
      if (daysUntil >= 0 && daysUntil <= 3) {
        items.push({
          id: `deadline-${project.id}`,
          priority: "urgent",
          title: daysUntil === 0 ? "Deadline is today" : `Deadline in ${daysUntil} day${daysUntil !== 1 ? "s" : ""}`,
          subtitle: `Project deadline is ${formatDistanceToNow(project.deadline, { addSuffix: true })}`,
          timestamp: now.toISOString(),
          detail: `This project is due ${daysUntil === 0 ? "today" : `in ${daysUntil} day${daysUntil !== 1 ? "s" : ""}`} and may still be awaiting client feedback. Consider following up.`,
        });
      } else if (daysUntil < 0 && project.status !== "complete") {
        items.push({
          id: `deadline-past-${project.id}`,
          priority: "urgent",
          title: "Deadline passed",
          subtitle: `Project was due ${Math.abs(daysUntil)} day${Math.abs(daysUntil) !== 1 ? "s" : ""} ago`,
          timestamp: project.deadline.toISOString(),
          detail: `This project is past its deadline. Reach out to ${clientFirstName} to discuss next steps.`,
        });
      }
    }

    // 4. Round recently sent (last 14 days) — activity type
    for (const round of projectRounds) {
      if (round.status !== "sent") continue;
      if (!round.sentAt) continue;
      const submission = submissionByRound[round.id];
      if (submission) continue; // feedback already in, not just "sent" anymore

      const daysSinceSent = differenceInDays(now, round.sentAt);
      if (daysSinceSent > 14) continue;
      if (daysSinceSent >= 5) continue; // would have been caught by overdue above

      items.push({
        id: `sent-${round.id}`,
        priority: "activity",
        title: `Round ${round.roundNumber} sent`,
        subtitle: `${clientFirstName} has been notified — awaiting their feedback`,
        timestamp: round.sentAt.toISOString(),
        detail: `Round ${round.roundNumber} was sent to ${clientFirstName} ${formatDistanceToNow(round.sentAt, { addSuffix: true })}. They'll receive an email with a link to their portal.`,
      });
    }

    // Skip projects with no notifications
    if (items.length === 0) continue;

    // Sort within this project: newest first
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const hasUrgent = items.some((n) => n.priority === "urgent");
    const hasFeedback = items.some((n) => n.priority === "feedback");

    result.push({
      id: project.id,
      name: project.name,
      clientName: project.clientName,
      deadline: project.deadline?.toISOString() ?? null,
      tabColor: hasUrgent ? "terracotta" : hasFeedback ? "sage" : "grey",
      bubbleCount: items.length,
      notifications: items,
    });
  }

  // Sort projects: urgent first, then by most recent notification
  result.sort((a, b) => {
    const aUrgent = a.notifications.some((n) => n.priority === "urgent");
    const bUrgent = b.notifications.some((n) => n.priority === "urgent");
    if (aUrgent !== bUrgent) return aUrgent ? -1 : 1;
    const aTs = Math.max(...a.notifications.map((n) => new Date(n.timestamp).getTime()));
    const bTs = Math.max(...b.notifications.map((n) => new Date(n.timestamp).getTime()));
    return bTs - aTs;
  });

  return result;
}
