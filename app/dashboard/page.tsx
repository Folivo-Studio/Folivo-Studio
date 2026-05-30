import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import {
  getDashboardProjects,
  getDashboardStats,
  getStudioName,
} from "@/lib/queries/dashboard";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import type { SerializedProject } from "@/lib/types/dashboard";
import DashboardShell from "./_components/dashboard-shell";

export const metadata: Metadata = { title: "Projects" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [rawProjects, stats, studioName, hasNotifications] = await Promise.all([
    getDashboardProjects(session.studioId, memberOpts),
    getDashboardStats(session.studioId, memberOpts),
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
  ]);

  const now = new Date();

  // Completed projects are excluded from the main dashboard — they live at /completed.
  const projects: SerializedProject[] = rawProjects
    .filter((p) => p.status !== "complete")
    .map((p) => ({
      id:                p.id,
      name:              p.name,
      clientName:        p.clientName,
      clientAvatarUrl:   p.clientAvatarUrl,
      status:            p.status,
      currentRound:      p.currentRound,
      maxRounds:         p.maxRounds,
      deadline:          p.deadline?.toISOString() ?? null,
      lastActivity:      p.updatedAt.toISOString(),
      portalToken:       p.portalToken,
      hasPendingChanges:   p.hasPendingChanges,
      latestRoundApproved: p.latestRoundApproved,
      isOverdue: !!p.deadline && p.deadline < now && p.status !== "frozen" && p.status !== "complete",
    }));

  return (
    <DashboardShell
      studioName={studioName}
      projects={projects}
      stats={stats}
      hasNotifications={hasNotifications}
    />
  );
}
