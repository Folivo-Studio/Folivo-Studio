"use client";

import { useState } from "react";
import type { NewProjectData } from "./new-project-modal";
import type { TemplateRow } from "@/lib/queries/templates";

const ROUND_OPTIONS = [1, 2, 3, 4, 5] as const;

interface StepProjectProps {
  data: NewProjectData;
  update: (partial: Partial<NewProjectData>) => void;
  templates: TemplateRow[];
}

// Nudge weekend dates to the previous Friday
function toWorkingDay(dateStr: string): { date: string; adjusted: boolean } {
  const d = new Date(dateStr + "T12:00:00");
  const day = d.getDay();
  if (day === 6) { d.setDate(d.getDate() - 1); return { date: d.toISOString().slice(0, 10), adjusted: true }; }
  if (day === 0) { d.setDate(d.getDate() - 2); return { date: d.toISOString().slice(0, 10), adjusted: true }; }
  return { date: dateStr, adjusted: false };
}

// Add N working days (Mon–Fri) to a date
function addWorkingDays(start: Date, days: number): Date {
  const date = new Date(start);
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return date;
}

export default function StepProject({ data, update, templates }: StepProjectProps) {
  const [personaliseOpen, setPersonaliseOpen] = useState(false);
  const [deadlineAdjusted, setDeadlineAdjusted] = useState(false);

  function selectTemplate(t: TemplateRow) {
    let deadline = data.deadline;
    if (t.deadlineDays) {
      const due = addWorkingDays(new Date(), t.deadlineDays);
      deadline = due.toISOString().slice(0, 10);
    }
    update({ template: t, rounds: t.defaultRounds, deadline });
    setDeadlineAdjusted(false);
    setPersonaliseOpen(true);
  }

  function handleDeadlineChange(raw: string) {
    if (!raw) { update({ deadline: "" }); setDeadlineAdjusted(false); return; }
    const { date, adjusted } = toWorkingDay(raw);
    update({ deadline: date });
    setDeadlineAdjusted(adjusted);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Project name */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-ink">
          Project Name
        </label>
        <input
          autoFocus
          type="text"
          value={data.projectName}
          onChange={(e) => update({ projectName: e.target.value })}
          placeholder="e.g. Brand Identity System"
          className="field-input"
        />
      </div>

      {/* Template selection */}
      <div>
        <p className="mb-3 text-sm font-medium text-ink">Select a Template</p>
        {templates.length === 0 ? (
          <p className="text-sm text-grey-400">
            No templates yet.{" "}
            <a href="/settings/brand" className="text-sage-600 hover:underline">
              Add templates in Settings →
            </a>
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {templates.map((template) => {
              const selected = data.template?.id === template.id;
              return (
                <button
                  key={template.id}
                  onClick={() => selectTemplate(template)}
                  className={`rounded-[8px] border px-4 py-3 text-left transition-colors ${
                    selected
                      ? "border-sage-400 bg-sage-50"
                      : "border-grey-border bg-white hover:border-sage-200 hover:bg-sage-50/40"
                  }`}
                >
                  <p className={`flex items-center gap-2 text-sm font-medium ${selected ? "text-sage-900" : "text-ink"}`}>
                    <FolderIcon />
                    {template.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-grey-400">
                    {template.defaultRounds
                      ? `${template.defaultRounds} round${template.defaultRounds !== 1 ? "s" : ""}`
                      : "Unlimited rounds"}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Personalise drawer — only shown if a template is selected */}
      {data.template && (
        <div>
          <button
            onClick={() => setPersonaliseOpen((v) => !v)}
            className="flex items-center gap-1.5 text-[12px] font-medium text-grey-400 hover:text-ink transition-colors"
          >
            <ChevronIcon open={personaliseOpen} />
            Personalise this template for this project
          </button>

          {personaliseOpen && (
            <div className="mt-4 rounded-[8px] border border-grey-border bg-surface p-4 flex flex-col gap-4">
              {/* Rounds chips */}
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-grey-400">
                  Rounds
                </p>
                <div className="flex flex-wrap gap-2">
                  {ROUND_OPTIONS.map((n) => {
                    const active = data.rounds === n;
                    return (
                      <button
                        key={n}
                        onClick={() => update({ rounds: active ? data.template?.defaultRounds ?? null : n })}
                        className={`rounded-pill px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "bg-sage-600 text-white"
                            : "border border-grey-border bg-white text-grey-500 hover:border-sage-400"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => update({ rounds: null })}
                    className={`rounded-pill px-3 py-1 text-xs font-medium transition-colors ${
                      data.rounds === null
                        ? "bg-sage-600 text-white"
                        : "border border-grey-border bg-white text-grey-500 hover:border-sage-400"
                    }`}
                  >
                    Unlimited
                  </button>
                </div>
              </div>

              {/* Deadline */}
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-grey-400">
                  Deadline (Optional)
                </p>
                <input
                  type="date"
                  value={data.deadline}
                  onChange={(e) => handleDeadlineChange(e.target.value)}
                  className="field-input"
                />
                {deadlineAdjusted && (
                  <p className="mt-1.5 text-[11px] text-sage-600">
                    Adjusted to the previous Friday — deadlines always fall on a working day.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FolderIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={`transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
