"use client";

import Link from "next/link";
import { format } from "date-fns";
import { useState } from "react";
import PortalHeader from "./portal-header";
import { workingDaysUntil } from "@/lib/utils/working-days";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
}

interface ActiveProject {
  id: string;
  name: string;
  currentRound: number;
  maxRounds: number | null;
  deadline: string | null;
  awaitingFeedback: boolean;
  feedbackSubmitted: boolean;
  proof: {
    roundId: string;
    fileName: string;
    sharedAt: string;
    pageCount: number;
  } | null;
}

export interface PastProject {
  id: string;
  name: string;
  completedRounds: number;
  completedAt: string; // ISO date string
}

interface ProjectOverviewFile {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string;
}

interface PortalHomeProps {
  token: string;
  studio: Studio;
  clientFirstName: string;
  activeProject: ActiveProject;
  pastProjects: PastProject[];
  projectOverviewFiles: ProjectOverviewFile[];
  readOnly?: boolean;
  isComplete?: boolean;
  isFrozen?: boolean;
  isOverdueFreeze?: boolean;
  completedAt?: string | null;
}

export default function PortalHome({
  token,
  studio,
  clientFirstName,
  activeProject,
  pastProjects,
  projectOverviewFiles,
  readOnly = false,
  isComplete = false,
  isFrozen = false,
  isOverdueFreeze = false,
  completedAt,
}: PortalHomeProps) {
  const [search, setSearch] = useState("");

  const filteredProjects = [...pastProjects]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    const nameMatch = p.name.toLowerCase().includes(q);
    const dateMatch = format(new Date(p.completedAt), "d MMM yyyy").toLowerCase().includes(q)
      || format(new Date(p.completedAt), "MMMM yyyy").toLowerCase().includes(q)
      || format(new Date(p.completedAt), "yyyy").includes(q);
    return nameMatch || dateMatch;
  });

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="mx-auto w-full max-w-lg px-6 py-12">

        {/* Welcome heading */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-ink">
            {readOnly ? "You're viewing this project." : `Welcome back, ${clientFirstName}.`}
          </h1>
          {pastProjects.length > 0 && (
            <p className="mt-1.5 text-sm" style={{ color: studio.brandColor }}>
              {pastProjects.length} project{pastProjects.length !== 1 ? "s" : ""} completed together with {studio.name}.
            </p>
          )}
        </div>

        {/* Current project section */}
        <div className="mb-8">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
            Your Current Project
          </p>

          {/* Folio card with brand-color tab */}
          <div className="pt-[14px]">
            <div className="relative">
              <div
                className="absolute left-0 top-[-14px] h-[14px] w-[52px] rounded-t-[4px]"
                style={{ backgroundColor: studio.brandColor }}
              />
              <div
                className="rounded-tr-card rounded-br-card rounded-bl-card border border-grey-border bg-white p-5 shadow-card"
                style={{ borderTopLeftRadius: 0 }}
              >
                {/* Project name */}
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-ink">{activeProject.name}</h2>
                </div>

                {/* Project complete banner */}
                {isComplete && (
                  <div className="mb-4 flex items-center gap-2 rounded-[6px] bg-sage-50 px-3 py-2.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4A7C62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/>
                    </svg>
                    <p className="text-[12px] font-medium text-sage-700">
                      Project complete{completedAt ? ` · ${format(new Date(completedAt), "d MMM yyyy")}` : ""}
                    </p>
                  </div>
                )}

                {/* Project frozen banner */}
                {isFrozen && !isComplete && (
                  <div className="mb-4 flex items-start gap-2 rounded-[6px] bg-grey-light px-3 py-2.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[1px] shrink-0">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    <p className="text-[12px] font-medium text-grey-500">
                      {isOverdueFreeze
                        ? `This project has been paused as the approval deadline has passed — ${studio.name} will be in touch.`
                        : "This project is currently paused — your studio will be in touch."}
                    </p>
                  </div>
                )}

                {/* Terracotta action prompt — hidden for read-only collaborators */}
                {!readOnly && !isComplete && !isFrozen && activeProject.awaitingFeedback && activeProject.proof && (
                  <div className="mb-4 flex items-center justify-between rounded-[6px] bg-terracotta-50 px-3 py-2.5">
                    <p className="text-[12px] font-medium text-terracotta-600">
                      Your feedback is needed
                    </p>
                    <Link
                      href={`/portal/${token}/proof/${activeProject.proof.roundId}/review`}
                      className="ml-3 shrink-0 rounded-btn bg-terracotta-600 px-3 py-1 text-[11px] font-medium text-white hover:opacity-90 transition-opacity"
                    >
                      Submit Feedback
                    </Link>
                  </div>
                )}

                {/* Sage confirmation — feedback has been submitted, awaiting studio */}
                {!readOnly && !isComplete && !isFrozen && activeProject.feedbackSubmitted && activeProject.proof && (
                  <div className="mb-4 flex items-center justify-between rounded-[6px] bg-sage-50 px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4A7C62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <p className="text-[12px] font-medium text-sage-700">
                        Feedback received — we&rsquo;ll be in touch soon.
                      </p>
                    </div>
                    <Link
                      href={`/portal/${token}/proof/${activeProject.proof.roundId}/submitted`}
                      className="ml-3 shrink-0 text-[11px] font-medium text-sage-700 hover:text-sage-900 transition-colors"
                    >
                      View →
                    </Link>
                  </div>
                )}
                {/* Collaborator view-only badge */}
                {readOnly && (
                  <div className="mb-4 flex items-center gap-2 rounded-[6px] bg-grey-light px-3 py-2.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    <p className="text-[12px] font-medium text-grey-500">
                      You&rsquo;re viewing as a collaborator — view only
                    </p>
                  </div>
                )}

                {/* Deadline row — always visible when a deadline is set and project is active */}
                {activeProject.deadline && !isComplete && (() => {
                  const days = workingDaysUntil(new Date(activeProject.deadline!));
                  const dateStr = format(new Date(activeProject.deadline!), "d MMM yyyy");
                  const isUrgent = days <= 5 && days >= 0;
                  const isToday  = days === 0;
                  const color    = isUrgent ? "#C05C35" : "#9CA3AF";
                  const label    = isToday
                    ? "Approval due today"
                    : days < 0
                      ? `Approval deadline passed · ${dateStr}`
                      : isUrgent
                        ? `Approval due ${dateStr} · ${days} day${days !== 1 ? "s" : ""} remaining`
                        : `Approval due ${dateStr}`;
                  return (
                    <div className="mb-4 flex items-center gap-2">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                      </svg>
                      <p className="text-[11px] font-medium" style={{ color }}>{label}</p>
                    </div>
                  );
                })()}

                {/* Proof file strip */}
                {activeProject.proof && (
                  <div className="flex items-center gap-3 rounded-[6px] border border-grey-border px-3 py-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-surface">
                      <FileIcon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-ink">
                        {activeProject.proof.fileName}
                      </p>
                      <p className="text-[10px] text-grey-400">
                        {activeProject.proof.pageCount} pages · Shared{" "}
                        {format(new Date(activeProject.proof.sharedAt), "d MMM yyyy")}
                      </p>
                    </div>
                    <Link
                      href={
                        !readOnly && activeProject.feedbackSubmitted
                          ? `/portal/${token}/proof/${activeProject.proof.roundId}/submitted`
                          : `/portal/${token}/proof/${activeProject.proof.roundId}`
                      }
                      className="shrink-0 text-[12px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
                    >
                      {!readOnly && activeProject.feedbackSubmitted ? "View Feedback →" : "View Proof →"}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Project Overview — reference files from the studio */}
        {projectOverviewFiles.length > 0 && (
          <div className="mb-8">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
              Project Overview
            </p>
            <div className="flex flex-col gap-2">
              {projectOverviewFiles.map((file) => (
                <a
                  key={file.id}
                  href={file.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-card border border-grey-border bg-white px-4 py-3 hover:border-grey-400 hover:shadow-card transition-all group"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-surface text-[10px] font-bold"
                    style={{
                      backgroundColor: file.mimeType === "application/pdf" ? "#FDF0EC" : "#EEF5F1",
                      color: file.mimeType === "application/pdf" ? "#9A3412" : "#4A7C62",
                    }}
                  >
                    {file.mimeType === "application/pdf" ? "PDF" : "IMG"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{file.fileName}</p>
                    <p className="text-[10px] text-grey-400">
                      {file.fileSizeBytes ? `${(file.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB · ` : ""}
                      Added {format(new Date(file.uploadedAt), "d MMM yyyy")}
                    </p>
                  </div>
                  <DownloadIcon />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Past projects */}
        {pastProjects.length > 0 && (
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
              Past Projects
            </p>

            {/* Search bar */}
            <div className="mb-3 flex items-center gap-2 rounded-[8px] border border-grey-border bg-white px-3 py-2 shadow-card focus-within:border-grey-400 transition-colors">
              <SearchIcon />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or date (e.g. 2024)"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-grey-300 outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-grey-300 hover:text-grey-500 transition-colors"
                  aria-label="Clear search"
                >
                  <ClearIcon />
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {filteredProjects.length === 0 ? (
                <div className="rounded-card border border-dashed border-grey-border bg-white px-5 py-8 text-center">
                  <p className="text-sm font-medium text-ink">No projects match &ldquo;{search}&rdquo;</p>
                  <p className="mt-1 text-[12px] text-grey-400">Try searching by year, month, or project name.</p>
                </div>
              ) : null}
              {filteredProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/portal/${token}/project/${project.id}`}
                  className="flex items-center gap-3 rounded-card border border-grey-border bg-white px-4 py-3 hover:border-grey-400 hover:shadow-card transition-all group"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-grey-light group-hover:bg-surface transition-colors">
                    <FolioIcon />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{project.name}</p>
                    <p className="text-[11px] text-grey-400">
                      {project.completedRounds} round{project.completedRounds !== 1 ? "s" : ""} · Completed {format(new Date(project.completedAt), "d MMM yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="badge-grey">Complete</span>
                    <ChevronRightIcon />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </main>

      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}

function FileIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function FolioIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
