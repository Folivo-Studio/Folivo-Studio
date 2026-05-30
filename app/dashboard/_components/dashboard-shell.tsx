"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { SerializedProject, DashboardStats } from "@/lib/types/dashboard";
import TopBar from "./top-bar";
import SummaryCards from "./summary-cards";
import GridView from "./grid-view";
import ListView from "./list-view";
import CalendarView from "./calendar-view";

type View = "grid" | "list" | "calendar";
const STORAGE_KEY = "folivo_dashboard_view";

interface DashboardShellProps {
  studioName: string;
  projects: SerializedProject[];
  stats: DashboardStats;
  hasNotifications: boolean;
}

export default function DashboardShell({
  studioName,
  projects,
  stats,
  hasNotifications,
}: DashboardShellProps) {
  const [view, setView] = useState<View>("grid");

  // Read stored preference after mount to avoid hydration mismatch
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as View | null;
    if (stored === "grid" || stored === "list" || stored === "calendar") {
      setView(stored);
    }
  }, []);

  function handleViewChange(v: View) {
    setView(v);
    localStorage.setItem(STORAGE_KEY, v);
  }

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Summary cards */}
        <section className="mb-8">
          <SummaryCards stats={stats} />
        </section>

        {/* View toggle + heading */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-grey-400 uppercase tracking-wide">
            Projects
          </h2>
          <ViewToggle view={view} onChange={handleViewChange} />
        </div>

        {/* Active view */}
        {view === "grid"     && <GridView     projects={projects} />}
        {view === "list"     && <ListView     projects={projects} />}
        {view === "calendar" && <CalendarView projects={projects} />}
      </main>
    </div>
  );
}

// ─── View toggle ──────────────────────────────────────────────────────────────

const VIEWS: { id: View; label: string; icon: React.ReactNode }[] = [
  { id: "grid",     label: "Grid",     icon: <GridIcon />     },
  { id: "list",     label: "List",     icon: <ListIcon />     },
  { id: "calendar", label: "Calendar", icon: <CalendarIcon /> },
];

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="flex items-center gap-0.5 rounded-btn border border-grey-border bg-white p-0.5 shadow-card">
      {VIEWS.map(({ id, label, icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-label={label}
          title={label}
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-xs font-medium transition-colors",
            view === id
              ? "bg-sage-600 text-white"
              : "text-grey-400 hover:bg-grey-light hover:text-ink",
          )}
        >
          {icon}
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

function GridIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3"  y="3"  width="7" height="7" />
      <rect x="14" y="3"  width="7" height="7" />
      <rect x="3"  y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8"  y1="6"  x2="21" y2="6"  />
      <line x1="8"  y1="12" x2="21" y2="12" />
      <line x1="8"  y1="18" x2="21" y2="18" />
      <line x1="3"  y1="6"  x2="3.01" y2="6"  />
      <line x1="3"  y1="12" x2="3.01" y2="12" />
      <line x1="3"  y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8"  y1="2" x2="8"  y2="6" />
      <line x1="3"  y1="10" x2="21" y2="10" />
    </svg>
  );
}
