"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { badgeClass, badgeLabel } from "@/lib/types/dashboard";
import type { SerializedProject } from "@/lib/types/dashboard";
import FolioIcon from "./folio-icon";

interface ListViewProps {
  projects: SerializedProject[];
}

export default function ListView({ projects }: ListViewProps) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-sm text-grey-400">No projects yet.</p>
        <Link href="/projects/new" className="mt-3 text-sm font-medium text-sage-600 hover:underline">
          Create your first project →
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-grey-border bg-white shadow-card">
      {/* Header row */}
      <div className="grid grid-cols-[auto_1fr_160px_120px_120px] items-center gap-4 border-b border-grey-divider px-4 py-2.5">
        <span className="w-7" aria-hidden />
        <span className="text-[11px] font-medium uppercase tracking-wide text-grey-400">Project</span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-grey-400">Client</span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-grey-400">Round</span>
        <span className="text-[11px] font-medium uppercase tracking-wide text-grey-400">Status</span>
      </div>

      <ul>
        {projects.map((project, i) => (
          <ListRow key={project.id} project={project} last={i === projects.length - 1} />
        ))}
      </ul>

      {/* Add project footer row */}
      <Link
        href="/projects/new"
        className="flex items-center gap-3 border-t border-dashed border-sage-400 px-4 py-3 text-sm font-medium text-sage-600 transition-colors hover:bg-sage-50"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-sage-400 text-sage-600">
          <PlusIcon />
        </span>
        New project
      </Link>
    </div>
  );
}

function ListRow({
  project,
  last,
}: {
  project: SerializedProject;
  last: boolean;
}) {
  const roundLabel = project.maxRounds
    ? `${project.currentRound} / ${project.maxRounds}`
    : `${project.currentRound} · ∞`;
  const ago = formatDistanceToNow(new Date(project.lastActivity), { addSuffix: true });

  return (
    <li className={last ? "" : "border-b border-grey-divider"}>
      <Link
        href={`/projects/${project.id}`}
        className="grid grid-cols-[auto_1fr_160px_120px_120px] items-center gap-4 px-4 py-3 transition-colors hover:bg-grey-light"
      >
        {/* Folio icon */}
        <FolioIcon status={project.status} hasPendingChanges={project.hasPendingChanges} latestRoundApproved={project.latestRoundApproved} isOverdue={project.isOverdue} size={28} />

        {/* Project name + last activity */}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{project.name}</p>
          <p className="truncate text-[11px] text-grey-300" suppressHydrationWarning>{ago}</p>
        </div>

        {/* Client */}
        <p className="truncate text-sm text-grey-400">{project.clientName}</p>

        {/* Round */}
        <p className="text-sm text-grey-400">{roundLabel}</p>

        {/* Status badge */}
        <span className={badgeClass(project.status, project.hasPendingChanges, project.latestRoundApproved, project.isOverdue)}>
          {badgeLabel(project.status, project.hasPendingChanges, project.latestRoundApproved, project.isOverdue)}
        </span>
      </Link>
    </li>
  );
}

function PlusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
