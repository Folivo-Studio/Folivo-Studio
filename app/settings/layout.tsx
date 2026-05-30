import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getStudioName } from "@/lib/queries/dashboard";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import SettingsShell from "./_components/settings-shell";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [studioName, hasNotifications] = await Promise.all([
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
  ]);

  return (
    <SettingsShell studioName={studioName} hasNotifications={hasNotifications}>
      {children}
    </SettingsShell>
  );
}
