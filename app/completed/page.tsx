import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getDashboardProjects, getStudioName } from "@/lib/queries/dashboard";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import type { SerializedProject } from "@/lib/types/dashboard";
import CompletedShell from "./_components/completed-shell";

export const metadata: Metadata = { title: "Completed Projects" };

export default async function CompletedPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [rawProjects, studioName, hasNotifications] = await Promise.all([
    getDashboardProjects(session.studioId, memberOpts),
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
  ]);

  const projects: SerializedProject[] = rawProjects
    .filter((p) => p.status === "complete")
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
      hasPendingChanges:   false,
      latestRoundApproved: false,
      isOverdue:           false,
    }));

  return <CompletedShell studioName={studioName} projects={projects} hasNotifications={hasNotifications} />;
}
