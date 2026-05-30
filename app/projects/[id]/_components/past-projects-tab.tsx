import type { SerializedProject } from "@/lib/types/dashboard";
import FolioCard from "@/app/dashboard/_components/folio-card";

interface PastProjectsTabProps {
  clientName: string;
  clientEmail: string;
  projects: SerializedProject[];
}

export default function PastProjectsTab({
  clientName,
  clientEmail,
  projects,
}: PastProjectsTabProps) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-sm text-grey-400">
          No other completed projects for {clientName}.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-5 text-xs text-grey-400">
        All completed projects linked to{" "}
        <span className="font-medium text-ink">{clientEmail}</span>
      </p>
      <div className="grid grid-cols-3 gap-x-5 gap-y-8">
        {projects.map((project) => (
          <FolioCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  );
}
