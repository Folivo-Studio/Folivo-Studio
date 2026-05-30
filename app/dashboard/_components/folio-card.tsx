"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { tabHex, badgeClass, badgeLabel } from "@/lib/types/dashboard";
import type { SerializedProject } from "@/lib/types/dashboard";

interface FolioCardProps {
  project: SerializedProject;
}

export default function FolioCard({ project }: FolioCardProps) {
  const tab = tabHex(project.status, project.hasPendingChanges, project.latestRoundApproved, project.isOverdue);
  const roundLabel = project.maxRounds
    ? `Round ${project.currentRound} of ${project.maxRounds}`
    : `Round ${project.currentRound} · Unlimited`;
  const ago = formatDistanceToNow(new Date(project.lastActivity), { addSuffix: true });

  return (
    // The wrapper's padding-top creates space for the tab that sticks up above the card
    <Link href={`/projects/${project.id}`} className="block pt-[14px]">
      <div className="relative">
        {/* Folder tab notch */}
        <div
          className="absolute left-0 top-[-14px] h-[14px] w-[52px] rounded-t-[4px]"
          style={{ backgroundColor: tab }}
        />

        {/* Card body — flat top-left corner, radius on other three */}
        <div
          className="relative rounded-tr-card rounded-br-card rounded-bl-card border border-grey-border bg-white p-5 shadow-card transition-shadow hover:shadow-modal"
          style={{ borderTopLeftRadius: 0 }}
        >
          {/* Client name */}
          <p className="mb-0.5 text-xs font-medium text-grey-400 truncate">
            {project.clientName}
          </p>

          {/* Project name */}
          <h3 className="mb-4 text-[15px] font-medium leading-snug text-ink line-clamp-2">
            {project.name}
          </h3>

          {/* Footer row */}
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-grey-400">{roundLabel}</p>
              <p className="mt-0.5 text-[10px] text-grey-300 truncate" suppressHydrationWarning>{ago}</p>
            </div>
            <span className={`${badgeClass(project.status, project.hasPendingChanges, project.latestRoundApproved, project.isOverdue)} shrink-0`}>
              {badgeLabel(project.status, project.hasPendingChanges, project.latestRoundApproved, project.isOverdue)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// Dashed "new project" folio — always the last card in the grid
export function NewProjectCard() {
  return (
    <Link href="/projects/new" className="block pt-[14px]">
      <div className="relative">
        {/* Dashed tab */}
        <div className="absolute left-0 top-[-14px] h-[14px] w-[52px] rounded-t-[4px] border border-dashed border-sage-400 bg-sage-50" />

        {/* Dashed card body */}
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-tr-card rounded-br-card rounded-bl-card border border-dashed border-sage-400 bg-white p-5 text-center transition-colors hover:bg-sage-50"
          style={{ borderTopLeftRadius: 0, minHeight: "130px" }}
        >
          <span className="text-sage-600">
            <PlusIcon />
          </span>
          <p className="text-xs font-medium text-sage-600">New Project</p>
        </div>
      </div>
    </Link>
  );
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
