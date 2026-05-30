import { eq, and, gte, lte, count, ne, sql, inArray, desc, isNull } from "drizzle-orm";
import { startOfWeek, endOfWeek } from "date-fns";
import { db } from "@/lib/db";
import { projects, clients, rounds, studios, projectAssignments, feedbackSubmissions } from "@/lib/db/schema";
import type { DashboardStats } from "@/lib/types/dashboard";

export type DbProject = {
  id: string;
  name: string;
  status: "active" | "awaiting_feedback" | "frozen" | "complete";
  maxRounds: number | null;
  deadline: Date | null;
  updatedAt: Date;
  portalToken: string;
  clientName: string;
  clientAvatarUrl: string | null;
  currentRound: number;
  hasPendingChanges: boolean;
  latestRoundApproved: boolean;
};

export async function getStudioName(studioId: string): Promise<string> {
  const [row] = await db
    .select({ name: studios.name })
    .from(studios)
    .where(eq(studios.id, studioId))
    .limit(1);
  return row?.name ?? "Your Studio";
}

export async function getDashboardProjects(
  studioId: string,
  opts?: { role?: string | null; userId?: string },
): Promise<DbProject[]> {
  // Members only see projects they're explicitly assigned to
  const isMember = opts?.role === "member" && opts?.userId;

  let assignedProjectIds: string[] | null = null;
  if (isMember) {
    const assigned = await db
      .select({ projectId: projectAssignments.projectId })
      .from(projectAssignments)
      .where(eq(projectAssignments.userId, opts!.userId!));
    assignedProjectIds = assigned.map((a) => a.projectId);
    if (assignedProjectIds.length === 0) return [];
  }

  const rows = await db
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
      assignedProjectIds
        ? and(eq(projects.studioId, studioId), inArray(projects.id, assignedProjectIds))
        : eq(projects.studioId, studioId),
    )
    .orderBy(desc(projects.updatedAt));

  if (rows.length === 0) return [];

  const projectIds = rows.map((r) => r.id);

  const latestRounds = await db
    .select({
      projectId: rounds.projectId,
      currentRound: sql<number>`max(${rounds.roundNumber})`.as("current_round"),
    })
    .from(rounds)
    .where(inArray(rounds.projectId, projectIds))
    .groupBy(rounds.projectId);

  const roundMap = new Map(latestRounds.map((r) => [r.projectId, r.currentRound]));

  // Find the highest round number that has actually been SENT (draft doesn't count).
  const sentRoundRows = await db
    .select({
      projectId: rounds.projectId,
      maxSentRound: sql<number>`max(${rounds.roundNumber})`.as("max_sent_round"),
    })
    .from(rounds)
    .where(
      and(
        inArray(rounds.projectId, projectIds),
        ne(rounds.status, "draft"),
      )
    )
    .groupBy(rounds.projectId);

  const maxSentRoundMap = new Map(sentRoundRows.map((r) => [r.projectId, r.maxSentRound]));

  // Fetch all feedback_in rounds with their decision in one query.
  // We'll use this to derive both hasPendingChanges and latestRoundApproved.
  const feedbackRows = await db
    .select({
      projectId:       rounds.projectId,
      roundNumber:     rounds.roundNumber,
      overallDecision: feedbackSubmissions.overallDecision,
    })
    .from(rounds)
    .innerJoin(feedbackSubmissions, eq(feedbackSubmissions.roundId, rounds.id))
    .where(
      and(
        inArray(rounds.projectId, projectIds),
        eq(rounds.status, "feedback_in"),
        isNull(feedbackSubmissions.archivedAt),
      )
    );

  const pendingChangesSet = new Set<string>();
  const latestRoundApprovedSet = new Set<string>();

  for (const r of feedbackRows) {
    const maxSent = maxSentRoundMap.get(r.projectId) ?? 0;
    if (r.roundNumber >= maxSent) {
      if (r.overallDecision === "changes_requested") pendingChangesSet.add(r.projectId);
      if (r.overallDecision === "approved")          latestRoundApprovedSet.add(r.projectId);
    }
  }

  return rows.map((row) => ({
    ...row,
    clientName:           row.clientName,
    clientAvatarUrl:      row.clientAvatarUrl,
    currentRound:         roundMap.get(row.id) ?? 0,
    hasPendingChanges:    pendingChangesSet.has(row.id),
    latestRoundApproved:  latestRoundApprovedSet.has(row.id),
  }));
}

export async function getDashboardStats(
  studioId: string,
  opts?: { role?: string | null; userId?: string },
): Promise<DashboardStats> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  // Members only count their assigned projects
  const isMember = opts?.role === "member" && opts?.userId;
  let assignedIds: string[] | null = null;
  if (isMember) {
    const assigned = await db
      .select({ projectId: projectAssignments.projectId })
      .from(projectAssignments)
      .where(eq(projectAssignments.userId, opts!.userId!));
    assignedIds = assigned.map((a) => a.projectId);
    if (assignedIds.length === 0) return { activeProjects: 0, awaitingFeedback: 0, deadlinesThisWeek: 0 };
  }

  const scope = (extra: ReturnType<typeof and>) =>
    assignedIds
      ? and(eq(projects.studioId, studioId), inArray(projects.id, assignedIds!), extra)
      : and(eq(projects.studioId, studioId), extra);

  const [active, awaiting, deadlines] = await Promise.all([
    db.select({ count: count() }).from(projects).where(scope(eq(projects.status, "active"))),
    db.select({ count: count() }).from(projects).where(scope(eq(projects.status, "awaiting_feedback"))),
    db.select({ count: count() }).from(projects).where(
      scope(and(ne(projects.status, "complete"), gte(projects.deadline, weekStart), lte(projects.deadline, weekEnd))!),
    ),
  ]);

  return {
    activeProjects:    Number(active[0]?.count    ?? 0),
    awaitingFeedback:  Number(awaiting[0]?.count  ?? 0),
    deadlinesThisWeek: Number(deadlines[0]?.count ?? 0),
  };
}
