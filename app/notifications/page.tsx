import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getNotificationsData } from "@/lib/queries/notifications";
import { getStudioName } from "@/lib/queries/dashboard";
import NotificationsShell from "./_components/notifications-shell";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [projects, studioName] = await Promise.all([
    getNotificationsData(session.studioId, memberOpts),
    getStudioName(session.studioId),
  ]);

  return <NotificationsShell studioName={studioName} projects={projects} />;
}
