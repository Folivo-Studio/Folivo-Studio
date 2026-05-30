import type { SerializedProject } from "@/lib/types/dashboard";
import FolioCard, { NewProjectCard } from "./folio-card";

interface GridViewProps {
  projects: SerializedProject[];
  hideNewCard?: boolean;
}

export default function GridView({ projects, hideNewCard = false }: GridViewProps) {
  return (
    <div className="grid grid-cols-3 gap-x-5 gap-y-8">
      {projects.map((project) => (
        <FolioCard key={project.id} project={project} />
      ))}
      {!hideNewCard && <NewProjectCard />}
    </div>
  );
}
