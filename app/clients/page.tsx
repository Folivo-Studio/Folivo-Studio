import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getStudioName } from "@/lib/queries/dashboard";
import { getStudioClients } from "@/lib/queries/clients";
import { hasNotificationsForStudio } from "@/lib/queries/notifications";
import ClientsShell from "./_components/clients-shell";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const memberOpts = { role: session.role, userId: session.id };
  const [clients, studioName, hasNotifications] = await Promise.all([
    getStudioClients(session.studioId),
    getStudioName(session.studioId),
    hasNotificationsForStudio(session.studioId, memberOpts),
  ]);

  return <ClientsShell studioName={studioName} clients={clients} hasNotifications={hasNotifications} />;
}
