import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { getStudioClients } from "@/lib/queries/clients";
import { getStudioTemplates } from "@/lib/queries/templates";
import NewProjectModal from "./_components/new-project-modal";

export const metadata: Metadata = { title: "New Project" };

export default async function NewProjectPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.studioId) redirect("/onboarding");

  const [clients, templates] = await Promise.all([
    getStudioClients(session.studioId),
    getStudioTemplates(session.studioId),
  ]);

  return <NewProjectModal clients={clients} templates={templates} />;
}
