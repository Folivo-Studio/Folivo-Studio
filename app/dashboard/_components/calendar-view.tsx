"use client";

/**
 * Studio-only calendar — must never be rendered inside the client portal.
 * Client portal views must not import or display this component.
 *
 * Two event types only:
 *   • Project deadlines  → terracotta #C05C35  (pulled from project.deadline)
 *   • Studio notes       → sage #7C9E8A        (added by clicking any date cell)
 */

import { useState, useEffect, useRef } from "react";
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isSameDay,
  isSameMonth,
  format,
  parseISO,
} from "date-fns";
import { cn } from "@/lib/utils";
import type { SerializedProject } from "@/lib/types/dashboard";

// ─── Types ────────────────────────────────────────────────────────────────────

type StudioNote = { id: string; date: string; label: string };

interface CalendarViewProps {
  projects: SerializedProject[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function toIsoMonday(sundayIndex: number): number {
  return (sundayIndex + 6) % 7;
}

function buildCalendarGrid(month: Date): (Date | null)[] {
  const first = startOfMonth(month);
  const last  = endOfMonth(month);
  const days  = eachDayOfInterval({ start: first, end: last });
  const leadingBlanks = toIsoMonday(getDay(first));
  const grid: (Date | null)[] = [...Array(leadingBlanks).fill(null), ...days];
  while (grid.length % 7 !== 0) grid.push(null);
  return grid;
}

const NOTES_KEY = "folivo_studio_notes";

function loadNotes(): StudioNote[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(NOTES_KEY) ?? "[]"); }
  catch { return []; }
}

function persistNotes(notes: StudioNote[]) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CalendarView({ projects }: CalendarViewProps) {
  const [month,       setMonth]       = useState(() => startOfMonth(new Date()));
  const [notes,       setNotes]       = useState<StudioNote[]>([]);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [noteInput,   setNoteInput]   = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const today = new Date();
  const grid  = buildCalendarGrid(month);

  useEffect(() => { setNotes(loadNotes()); }, []);

  // Focus the input whenever a date becomes active
  useEffect(() => {
    if (editingDate) {
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [editingDate]);

  function handleCellClick(day: Date) {
    const key = format(day, "yyyy-MM-dd");
    if (editingDate === key) return;
    setEditingDate(key);
    setNoteInput("");
  }

  function commitNote() {
    if (!editingDate || !noteInput.trim()) {
      setEditingDate(null);
      setNoteInput("");
      return;
    }
    const updated = [
      ...notes,
      { id: crypto.randomUUID(), date: editingDate, label: noteInput.trim() },
    ];
    setNotes(updated);
    persistNotes(updated);
    setEditingDate(null);
    setNoteInput("");
  }

  function cancelNote() {
    setEditingDate(null);
    setNoteInput("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter")  { e.preventDefault(); commitNote(); }
    if (e.key === "Escape") { e.preventDefault(); cancelNote(); }
  }

  return (
    <div className="calendar-root overflow-hidden rounded-card border border-grey-border bg-white shadow-card">

      {/* Month header */}
      <div className="flex items-center justify-between border-b border-grey-divider px-5 py-3.5">
        <button
          onClick={() => setMonth((m) => subMonths(m, 1))}
          className="flex h-7 w-7 items-center justify-center rounded-btn text-grey-400 transition-colors hover:bg-grey-light hover:text-ink"
          aria-label="Previous month"
        >
          <ChevronLeft />
        </button>
        <h2 className="text-sm font-medium text-ink">{format(month, "MMMM yyyy")}</h2>
        <button
          onClick={() => setMonth((m) => addMonths(m, 1))}
          className="flex h-7 w-7 items-center justify-center rounded-btn text-grey-400 transition-colors hover:bg-grey-light hover:text-ink"
          aria-label="Next month"
        >
          <ChevronRight />
        </button>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 border-b border-grey-divider">
        {DAY_LABELS.map((d) => (
          <div
            key={d}
            className="py-2 text-center text-[10px] font-medium uppercase tracking-wide text-grey-400"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7">
        {grid.map((day, i) => {
          const colIndex  = i % 7;
          const rowIndex  = Math.floor(i / 7);
          const totalRows = Math.floor(grid.length / 7);

          const borderCls = cn(
            "border-b border-r border-grey-divider",
            colIndex  === 6           && "border-r-0",
            rowIndex  === totalRows-1 && "border-b-0",
          );

          if (!day) {
            return <div key={`blank-${i}`} className={cn("min-h-[80px] p-2", borderCls)} />;
          }

          const dateKey        = format(day, "yyyy-MM-dd");
          const isToday        = isSameDay(day, today);
          const isCurrentMonth = isSameMonth(day, month);
          const isEditing      = editingDate === dateKey;

          const deadlines = projects
            .filter((p) => p.deadline && isSameDay(parseISO(p.deadline), day))
            .map((p) => p.name);

          const dayNotes = notes.filter((n) => isSameDay(parseISO(n.date), day));

          const totalEvents   = deadlines.length + dayNotes.length;
          const visibleSlots  = isEditing ? 2 : 3;
          let   slotsLeft     = visibleSlots;

          return (
            <div
              key={day.toISOString()}
              onClick={() => handleCellClick(day)}
              className={cn(
                "group min-h-[80px] cursor-pointer p-2 transition-colors",
                borderCls,
                !isCurrentMonth && "opacity-30",
                isEditing ? "bg-sage-50" : "hover:bg-grey-light",
              )}
            >
              {/* Day number */}
              <div
                className={cn(
                  "mb-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                  isToday ? "border border-sage-600 text-sage-600" : "text-grey-500",
                )}
              >
                {format(day, "d")}
              </div>

              {/* Events */}
              <div className="space-y-0.5">
                {/* Project deadlines — terracotta */}
                {deadlines.slice(0, slotsLeft).map((name, ei) => {
                  slotsLeft--;
                  return (
                    <div key={`d-${ei}`} className="flex items-center gap-1 overflow-hidden" title={name}>
                      <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta-600" />
                      <span className="truncate text-[10px] leading-tight text-grey-500">{name}</span>
                    </div>
                  );
                })}

                {/* Studio notes — sage */}
                {dayNotes.slice(0, slotsLeft).map((note) => (
                  <div
                    key={note.id}
                    className="flex items-center gap-1 overflow-hidden"
                    title={note.label}
                  >
                    <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage-600" />
                    <span className="truncate text-[10px] leading-tight text-grey-500">{note.label}</span>
                  </div>
                ))}

                {/* Overflow indicator */}
                {!isEditing && totalEvents > visibleSlots && (
                  <p className="text-[10px] text-grey-400">+{totalEvents - visibleSlots} more</p>
                )}
              </div>

              {/* Note input — appears only on the clicked date */}
              {isEditing && (
                <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                  <input
                    ref={inputRef}
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={(e) => {
                      // Only cancel if focus moves outside the calendar entirely
                      if (!e.currentTarget.closest(".calendar-root")?.contains(e.relatedTarget as Node)) {
                        cancelNote();
                      }
                    }}
                    placeholder="Add note… (Enter to save)"
                    className="w-full rounded border border-sage-400 bg-white px-1.5 py-1 text-[11px] text-ink outline-none placeholder:text-grey-300"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 border-t border-grey-divider px-5 py-3">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-terracotta-600" />
          <span className="text-[11px] text-grey-400">Project deadline</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-sage-600" />
          <span className="text-[11px] text-grey-400">Studio note</span>
        </div>
      </div>

    </div>
  );
}

function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
