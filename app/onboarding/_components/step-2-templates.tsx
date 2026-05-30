"use client";

import { useState } from "react";
import ChipSelector from "./chip-selector";

// ─── Types ────────────────────────────────────────────────────────────────────

export type TemplateData = {
  id: string;
  emoji: string;
  name: string;
  expanded: boolean;
  revisionRounds: number | null; // 2 | 3 | 4 | 5 | null (unlimited)
  deadlineDays: number | null;   // 7 | 14 | 21 | 30 | null (no deadline)
};

export const DEFAULT_STEP2: TemplateData[] = [
  {
    id: "t1",
    emoji: "📁",
    name: "",
    expanded: true,
    revisionRounds: 3,
    deadlineDays: 14,
  },
];

interface Step2Props {
  initialData: TemplateData[];
  onContinue: (data: TemplateData[]) => void;
  onBack: () => void;
  loading?: boolean;
}

// ─── Chip options ─────────────────────────────────────────────────────────────

const ROUND_OPTIONS = [
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
  { label: "∞ Unlimited", value: null },
] as const;

const DEADLINE_OPTIONS = [
  { label: "7 days",    value: 7  },
  { label: "14 days",   value: 14 },
  { label: "21 days",   value: 21 },
  { label: "30 days",   value: 30 },
  { label: "No deadline", value: null },
] as const;

// ─── Component ────────────────────────────────────────────────────────────────

export default function Step2Templates({ initialData, onContinue, onBack, loading }: Step2Props) {
  const [templates, setTemplates] = useState<TemplateData[]>(
    initialData.length ? initialData : DEFAULT_STEP2,
  );

  function updateTemplate(id: string, patch: Partial<TemplateData>) {
    setTemplates((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function toggleExpand(id: string) {
    setTemplates((ts) =>
      ts.map((t) => (t.id === id ? { ...t, expanded: !t.expanded } : t)),
    );
  }

  function removeTemplate(id: string) {
    setTemplates((ts) => ts.filter((t) => t.id !== id));
  }

  function addTemplate() {
    setTemplates((ts) => [
      ...ts,
      {
        id: crypto.randomUUID(),
        emoji: "📁",
        name: "",
        expanded: true,
        revisionRounds: 3,
        deadlineDays: 14,
      },
    ]);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl text-ink" style={{ fontWeight: 500 }}>Your Templates</h2>
        <p className="mt-1 text-sm" style={{ color: "#9CA3AF", fontWeight: 400 }}>
          Build templates for the types of work you do. You can always add more later.
        </p>
      </div>

      {/* Template list */}
      <div className="space-y-3">
        {templates.map((template) => (
          <TemplateRow
            key={template.id}
            template={template}
            canRemove={templates.length > 1}
            onUpdate={(patch) => updateTemplate(template.id, patch)}
            onToggle={() => toggleExpand(template.id)}
            onRemove={() => removeTemplate(template.id)}
          />
        ))}
      </div>

      {/* Add another template */}
      <button
        type="button"
        onClick={addTemplate}
        className="flex w-full items-center gap-2 rounded-card border border-dashed px-4 py-3 text-sm font-medium transition-colors"
        style={{ borderColor: "#A8C4B4", backgroundColor: "#FFFFFF", color: "#7C9E8A" }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#EEF5F1")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")}
      >
        <PlusIcon />
        Add Another Template
      </button>

      {/* Navigation */}
      <div className="flex items-center gap-3 pt-1">
        <button type="button" onClick={onBack} className="btn-ghost">
          ← Back
        </button>
        <button
          type="button"
          onClick={() => onContinue(templates)}
          disabled={!!loading}
          className="btn-primary flex-1 disabled:opacity-40"
          style={{ backgroundColor: "#111827" }}
        >
          {loading ? "Saving…" : "Continue →"}
        </button>
      </div>
    </div>
  );
}

// ─── Template row ─────────────────────────────────────────────────────────────

function TemplateRow({
  template,
  canRemove,
  onUpdate,
  onToggle,
  onRemove,
}: {
  template: TemplateData;
  canRemove: boolean;
  onUpdate: (patch: Partial<TemplateData>) => void;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-card border border-grey-border shadow-card"
      style={{ backgroundColor: "#FFFFFF" }}
    >
      {/* Header row — always WHITE background, grey text */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ background: "#FFFFFF" }}
      >
        {/* Template icon */}
        <div
          className="flex shrink-0 items-center justify-center rounded border border-grey-border text-grey-400"
          style={{ width: 40, height: 36, background: "#FFFFFF" }}
        >
          <FolderIcon />
        </div>

        {/* Name input — explicit white bg, grey text per design spec */}
        <input
          type="text"
          value={template.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Template name"
          className="flex-1 rounded border border-grey-border px-3 py-2 text-sm outline-none transition-colors focus:border-sage-400"
          style={{ background: "#FFFFFF", color: "#6B7280" }}
        />

        {/* Remove (if allowed) */}
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 text-sm transition-colors"
            style={{ color: "#C4CAD2" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#C05C35")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#C4CAD2")}
            aria-label="Remove template"
          >
            ✕
          </button>
        )}

        {/* Expand/collapse */}
        <button
          type="button"
          onClick={onToggle}
          className="shrink-0 rounded p-1 transition-colors hover:bg-grey-light"
          aria-label={template.expanded ? "Collapse" : "Expand"}
          style={{ color: "#9CA3AF" }}
        >
          <ChevronIcon open={template.expanded} />
        </button>
      </div>

      {/* Expanded panel */}
      {template.expanded && (
        <div
          className="border-t border-grey-divider px-4 py-4 space-y-4"
          style={{ backgroundColor: "#FFFFFF" }}
        >
          <div>
            <p className="mb-2 text-xs font-medium" style={{ color: "#6B7280" }}>
              Revision Rounds
            </p>
            <ChipSelector
              options={ROUND_OPTIONS as unknown as { label: string; value: number | null }[]}
              value={template.revisionRounds}
              onChange={(v) => onUpdate({ revisionRounds: v })}
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium" style={{ color: "#6B7280" }}>
              Client Deadline
            </p>
            <ChipSelector
              options={DEADLINE_OPTIONS as unknown as { label: string; value: number | null }[]}
              value={template.deadlineDays}
              onChange={(v) => onUpdate({ deadlineDays: v })}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5"  y1="12" x2="19" y2="12" />
    </svg>
  );
}
