import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getProjectDetail } from "@/lib/queries/project";
import { getStudioName } from "@/lib/queries/dashboard";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import ProjectShell from "./_components/project-shell";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [project, studioName, hasNotifications] = await Promise.all([
    getProjectDetail(id, session.studioId),
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
  ]);

  if (!project) redirect("/dashboard");

  // Members can only access projects they're assigned to
  if (session.role === "member") {
    const isAssigned = project.assignedMembers.some((m) => m.userId === session.id);
    if (!isAssigned) redirect("/dashboard");
  }

  return <ProjectShell project={project} studioName={studioName} userRole={session.role} hasNotifications={hasNotifications} />;
}
