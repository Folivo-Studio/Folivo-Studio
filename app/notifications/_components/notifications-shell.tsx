"use client";

import { useState } from "react";
import TopBar from "@/app/dashboard/_components/top-bar";
import FilingCabinet from "./filing-cabinet";
import DetailPanel from "./detail-panel";
import type { ProjectNotifications, SortOption } from "./types";

interface NotificationsShellProps {
  studioName: string;
  projects: ProjectNotifications[];
}

export default function NotificationsShell({ studioName, projects }: NotificationsShellProps) {
  // null = "All projects" view
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOption>("newest");
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  function markAllRead() {
    const all = projects.flatMap((p) => p.notifications.map((n) => n.id));
    setReadIds(new Set(all));
  }

  function handleSelect(id: string | null) {
    // Clicking the already-selected project deselects back to "All"
    setSelectedId((prev) => (prev === id ? null : id));
  }

  // Apply sort to project list
  const sorted = [...projects].sort((a, b) => {
    if (sort === "feedback") {
      const score = (p: ProjectNotifications) =>
        p.notifications.some((n) => n.priority === "feedback") ? 0 : 1;
      return score(a) - score(b);
    }
    if (sort === "deadline") {
      // Projects with soonest deadline first; no deadline goes last
      const ts = (p: ProjectNotifications) =>
        p.deadline ? new Date(p.deadline).getTime() : Infinity;
      return ts(a) - ts(b);
    }
    if (sort === "inactive") {
      // Projects with oldest latest activity first (least recent = most inactive)
      const latestTs = (p: ProjectNotifications) =>
        Math.max(...p.notifications.map((n) => new Date(n.timestamp).getTime()));
      return latestTs(a) - latestTs(b);
    }
    // Default: newest activity first
    const latestTs = (p: ProjectNotifications) =>
      Math.max(...p.notifications.map((n) => new Date(n.timestamp).getTime()));
    return latestTs(b) - latestTs(a);
  });

  const selectedProject = selectedId ? projects.find((p) => p.id === selectedId) ?? null : null;

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={projects.some((p) => p.bubbleCount > 0)} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-50">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7C9E8A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </div>
            <p className="text-sm font-medium text-ink">You're all caught up</p>
            <p className="mt-1 text-sm text-grey-400">No notifications right now — check back after sending a round.</p>
          </div>
        ) : (
        <div className="flex items-start gap-6">
          {/* Filing cabinet */}
          <FilingCabinet
            projects={sorted}
            selectedId={selectedId}
            sort={sort}
            readIds={readIds}
            onSelect={handleSelect}
            onSortChange={setSort}
            onMarkAllRead={markAllRead}
          />

          {/* Detail panel — all projects or single project */}
          <DetailPanel
            projects={projects}
            selectedProject={selectedProject}
            readIds={readIds}
            onRead={(id) => setReadIds((s) => new Set([...s, id]))}
          />
        </div>
        )}
      </main>
    </div>
  );
}
