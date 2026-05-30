"use client";

import type { ProjectNotifications, SortOption } from "./types";

const TAB_COLOR: Record<ProjectNotifications["tabColor"], string> = {
  terracotta: "#C05C35",
  sage:       "#7C9E8A",
  grey:       "#D1D5DB",
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest",   label: "Newest Activity" },
  { value: "deadline", label: "Deadline" },
  { value: "feedback", label: "Awaiting Feedback" },
  { value: "inactive", label: "Inactive" },
];

interface FilingCabinetProps {
  projects: ProjectNotifications[];
  selectedId: string | null;
  sort: SortOption;
  readIds: Set<string>;
  onSelect: (id: string | null) => void;
  onSortChange: (sort: SortOption) => void;
  onMarkAllRead: () => void;
}

export default function FilingCabinet({
  projects,
  selectedId,
  sort,
  readIds,
  onSelect,
  onSortChange,
  onMarkAllRead,
}: FilingCabinetProps) {
  return (
    <aside className="w-[240px] shrink-0">
      {/* Header */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Notifications</h2>
          <button
            onClick={onMarkAllRead}
            className="text-[11px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
          >
            Mark All Read
          </button>
        </div>

        {/* Sort dropdown */}
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="w-full appearance-none rounded-[6px] border border-grey-border bg-white py-1.5 pl-3 pr-8 text-[11px] text-grey-500 focus:border-sage-400 focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-grey-400">
            <ChevronIcon />
          </div>
        </div>
      </div>

      {/* Project folio stack */}
      <div className="flex flex-col gap-2">
        {/* All projects entry */}
        <button
          onClick={() => onSelect(null)}
          className={`w-full rounded-[8px] border px-3 py-2.5 text-left transition-colors ${
            selectedId === null
              ? "border-sage-400 bg-sage-50 shadow-card"
              : "border-grey-border bg-white hover:shadow-card"
          }`}
        >
          <p className="text-[12px] font-medium text-ink">All Projects</p>
          <p className="text-[10px] text-grey-400">
            {projects.reduce((sum, p) => sum + p.notifications.filter((n) => !readIds.has(n.id)).length, 0)} unread
          </p>
        </button>

        {projects.map((project) => {
          const tab = TAB_COLOR[project.tabColor];
          const selected = project.id === selectedId;
          const unread = project.notifications.filter((n) => !readIds.has(n.id)).length;

          return (
            // pt-[12px] reserves space for the tab notch
            <button
              key={project.id}
              onClick={() => onSelect(project.id)}
              className="block w-full pt-[12px] text-left"
            >
              <div className="relative">
                {/* Folder tab */}
                <div
                  className="absolute left-0 top-[-12px] h-[12px] w-[44px] rounded-t-[4px]"
                  style={{ backgroundColor: tab }}
                />

                {/* Card */}
                <div
                  className={`relative rounded-tr-[8px] rounded-br-[8px] rounded-bl-[8px] border px-3 py-2.5 transition-shadow ${
                    selected
                      ? "border-sage-400 bg-sage-50 shadow-card"
                      : "border-grey-border bg-white hover:shadow-card"
                  }`}
                  style={{ borderTopLeftRadius: 0 }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-ink">{project.name}</p>
                      <p className="truncate text-[10px] text-grey-400">{project.clientName}</p>
                    </div>

                    {/* Notification bubble */}
                    {unread > 0 && (
                      <span
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                        style={{ backgroundColor: tab }}
                      >
                        {unread}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

function ChevronIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
