import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getStudioName } from "@/lib/queries/dashboard";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import { getStudioFiles } from "@/lib/queries/files";
import FilesShell from "./_components/files-shell";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [studioName, hasNotifications, files] = await Promise.all([
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
    getStudioFiles(session.studioId),
  ]);

  return <FilesShell studioName={studioName} hasNotifications={hasNotifications} files={files} />;
}
