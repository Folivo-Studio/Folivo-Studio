"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import type { ProjectNotifications, NotificationItem, FilterTab, NotificationPriority } from "./types";

const DOT_COLOR: Record<NotificationPriority, string> = {
  urgent:   "#C05C35",
  feedback: "#7C9E8A",
  activity: "#9CA3AF",
};

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "all",      label: "All" },
  { key: "urgent",   label: "Urgent" },
  { key: "feedback", label: "Feedback" },
  { key: "activity", label: "Activity" },
];

interface DetailPanelProps {
  projects: ProjectNotifications[];
  selectedProject: ProjectNotifications | null;
  readIds: Set<string>;
  onRead: (id: string) => void;
}

type FlatNotification = NotificationItem & {
  projectId: string;
  projectName: string;
  clientName: string;
};

export default function DetailPanel({ projects, selectedProject, readIds, onRead }: DetailPanelProps) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Flatten all notifications or just the selected project's
  const allNotifications: FlatNotification[] = selectedProject
    ? selectedProject.notifications.map((n) => ({
        ...n,
        projectId: selectedProject.id,
        projectName: selectedProject.name,
        clientName: selectedProject.clientName,
      }))
    : projects.flatMap((p) =>
        p.notifications.map((n) => ({
          ...n,
          projectId: p.id,
          projectName: p.name,
          clientName: p.clientName,
        }))
      );

  // Sort by timestamp descending
  const sorted = [...allNotifications].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const filtered = sorted.filter((n) => {
    if (filter === "all") return true;
    return n.priority === filter;
  });

  function toggle(id: string) {
    const next = expandedId === id ? null : id;
    setExpandedId(next);
    if (next) onRead(id);
  }

  const isAllView = !selectedProject;

  return (
    <div className="min-w-0 flex-1">
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        {isAllView ? (
          <h2 className="text-base font-semibold text-ink">All Notifications</h2>
        ) : (
          <>
            <FolioIcon />
            <div>
              <h2 className="text-base font-semibold text-ink">{selectedProject.name}</h2>
              <p className="text-[12px] text-grey-400">{selectedProject.clientName}</p>
            </div>
            <Link
              href={`/projects/${selectedProject.id}`}
              className="ml-auto text-[11px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
            >
              View Project →
            </Link>
          </>
        )}
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex gap-0 border-b border-grey-divider">
        {FILTER_TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              filter === key
                ? "border-sage-600 text-sage-900"
                : "border-transparent text-grey-400 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Notification rows */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-sm text-grey-400">No {filter === "all" ? "" : filter} notifications.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((n) => {
            const isExpanded = expandedId === n.id;
            const isRead = readIds.has(n.id);

            return (
              <div
                key={n.id}
                className={`rounded-card border bg-white transition-shadow ${
                  isExpanded ? "border-grey-border shadow-card" : "border-grey-border"
                }`}
              >
                {/* Collapsed row */}
                <button
                  onClick={() => toggle(n.id)}
                  className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-grey-light/40 transition-colors rounded-card"
                >
                  <div
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: DOT_COLOR[n.priority] }}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`text-sm ${isRead ? "font-normal text-grey-500" : "font-medium text-ink"}`}>
                        {n.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-grey-400" suppressHydrationWarning>
                        {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-grey-400">{n.subtitle}</p>
                    {/* Show project name in all-projects view */}
                    {isAllView && (
                      <p className="mt-1 text-[11px] font-medium text-sage-600">{n.projectName}</p>
                    )}
                  </div>

                  <ChevronIcon open={isExpanded} />
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-grey-divider px-4 pb-4 pt-3">
                    {n.detail && (
                      <p className="mb-4 text-sm leading-relaxed text-grey-500">{n.detail}</p>
                    )}
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/projects/${n.projectId}`}
                        className="rounded-btn bg-ink px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90 transition-opacity"
                      >
                        Go to Project →
                      </Link>
                      {!isRead && (
                        <button
                          onClick={() => onRead(n.id)}
                          className="text-[11px] font-medium text-grey-400 hover:text-ink transition-colors"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FolioIcon() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-sage-50">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7C9E8A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={`mt-1 shrink-0 text-grey-400 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
