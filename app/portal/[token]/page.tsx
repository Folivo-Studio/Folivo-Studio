import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPortalData } from "@/lib/queries/portal";
import EmptyState from "./_components/empty-state";
import PortalHome from "./_components/portal-home";
import CompleteState from "./_components/complete-state";
import FrozenState from "./_components/frozen-state";

export const metadata: Metadata = { title: "Your portal" };

export default async function PortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const data = await getPortalData(token);

  if (!data) notFound();

  const { clientFirstName, hasProof, isComplete, isFrozen, isOverdueFreeze, completedAt, activeProject, pastProjects, projectOverviewFiles, readOnly } = data;
  const studio = {
    ...data.studio,
    tagline: data.studio.tagline ?? "",
  };

  const isReturningClient = pastProjects.length > 0 || hasProof;

  // Returning clients always see the full hub — never a dead-end screen
  if (isReturningClient && activeProject) {
    return (
      <PortalHome
        token={token}
        studio={studio}
        clientFirstName={clientFirstName}
        activeProject={activeProject}
        pastProjects={pastProjects}
        projectOverviewFiles={projectOverviewFiles}
        readOnly={readOnly}
        isComplete={isComplete}
        isFrozen={isFrozen}
        isOverdueFreeze={isOverdueFreeze}
        completedAt={completedAt}
      />
    );
  }

  // First-time client: project frozen
  if (isFrozen) {
    return (
      <FrozenState
        studio={studio}
        clientFirstName={clientFirstName}
        projectName={activeProject?.name ?? "Your Project"}
      />
    );
  }

  // First-time client: project complete (edge case)
  if (isComplete) {
    return (
      <CompleteState
        studio={studio}
        clientFirstName={clientFirstName}
        projectName={activeProject?.name ?? "Your Project"}
        completedAt={completedAt}
      />
    );
  }

  // First-time client: nothing to show yet
  return (
    <EmptyState
      token={token}
      studio={studio}
      clientFirstName={clientFirstName}
      projectOverviewFiles={projectOverviewFiles}
    />
  );
}
