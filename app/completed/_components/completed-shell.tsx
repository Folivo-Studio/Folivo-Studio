"use client";

import { useState } from "react";
import type { SerializedProject } from "@/lib/types/dashboard";
import TopBar from "@/app/dashboard/_components/top-bar";
import GridView from "@/app/dashboard/_components/grid-view";

interface CompletedShellProps {
  studioName: string;
  projects: SerializedProject[];
  hasNotifications?: boolean;
}

export default function CompletedShell({ studioName, projects, hasNotifications = false }: CompletedShellProps) {
  const [search, setSearch] = useState("");

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center gap-3">
          <h2 className="text-[13px] font-medium uppercase tracking-wide text-grey-400">
            Completed projects
          </h2>
          {projects.length > 0 && (
            <span className="rounded-pill bg-grey-light px-2 py-0.5 text-[11px] font-medium text-grey-500">
              {projects.length}
            </span>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-sm text-grey-400">No completed projects yet.</p>
          </div>
        ) : (
          <>
            {/* Search bar */}
            <div className="mb-6 flex items-center gap-2 rounded-[8px] border border-grey-border bg-white px-3 py-2 shadow-card focus-within:border-grey-400 transition-colors">
              <SearchIcon />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by project or client name…"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-grey-300 outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-grey-300 hover:text-grey-500 transition-colors"
                  aria-label="Clear"
                >
                  <ClearIcon />
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-grey-border bg-white py-16 text-center">
                <p className="text-sm font-medium text-ink">No projects match &ldquo;{search}&rdquo;</p>
                <p className="mt-1 text-[12px] text-grey-400">Try searching by project or client name.</p>
              </div>
            ) : (
              <GridView projects={filtered} hideNewCard />
            )}
          </>
        )}
      </main>
    </div>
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
