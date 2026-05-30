"use client";

import { useState } from "react";
import type { PageFeedback } from "./proof-reviewer";

interface PreviousFeedback {
  decision: "approved" | "changes_requested";
  notes: string;
}

interface FeedbackPanelProps {
  page: { id: string; label: string; pageNumber: number };
  feedback: PageFeedback;
  previousFeedback?: PreviousFeedback | null;
  isLastPage: boolean;
  allReviewed: boolean;
  brandColor: string;
  isSubmitting?: boolean;
  submitError?: string | null;
  onChange: (partial: Partial<PageFeedback>) => void;
  onSaveAndNext: () => void;
  onSubmit: () => void;
}

export default function FeedbackPanel({
  page,
  feedback,
  previousFeedback = null,
  isLastPage,
  allReviewed,
  brandColor,
  isSubmitting = false,
  submitError,
  onChange,
  onSaveAndNext,
  onSubmit,
}: FeedbackPanelProps) {
  const { choice, note } = feedback;
  const [prevExpanded, setPrevExpanded] = useState(false);

  return (
    <div className="flex h-full flex-col p-6">
      {/* Header */}
      <div className="mb-6">
        <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">
          Page {page.pageNumber}
        </p>
        <h2 className="mt-0.5 text-base font-semibold text-ink">{page.label}</h2>
        <p className="mt-1 text-[12px] text-grey-400">
          How does this look? Select one and add any notes below.
        </p>
      </div>

      {/* Approval chips */}
      <div className="mb-5 grid grid-cols-2 gap-3">
        {/* Approved */}
        <button
          onClick={() => onChange({ choice: choice === "approved" ? null : "approved" })}
          className={`flex items-center gap-2.5 rounded-[8px] border-2 px-4 py-3 transition-colors ${
            choice === "approved"
              ? "border-sage-400 bg-sage-50"
              : "border-grey-border bg-white hover:border-grey-300"
          }`}
        >
          <CheckIcon active={choice === "approved"} />
          <span className={`text-sm font-medium ${choice === "approved" ? "text-sage-900" : "text-grey-500"}`}>
            Approved
          </span>
        </button>

        {/* Changes needed */}
        <button
          onClick={() => onChange({ choice: choice === "changes" ? null : "changes" })}
          className={`flex items-center gap-2.5 rounded-[8px] border-2 px-4 py-3 transition-colors ${
            choice === "changes"
              ? "border-terracotta-400 bg-terracotta-50"
              : "border-grey-border bg-white hover:border-grey-300"
          }`}
        >
          <EditIcon active={choice === "changes"} />
          <span className={`text-sm font-medium ${choice === "changes" ? "text-terracotta-900" : "text-grey-500"}`}>
            Changes Needed
          </span>
        </button>
      </div>

      {/* Notes textarea */}
      <div className="mb-6 flex-1">
        <label className="mb-1.5 block text-[11px] font-medium text-grey-400">
          Notes{" "}
          <span className="font-normal text-grey-300">(optional)</span>
        </label>
        <textarea
          value={note}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder={
            choice === "approved"
              ? "Anything else you'd like to mention..."
              : "Describe what you'd like changed..."
          }
          className="field-input h-36 resize-none"
        />
      </div>

      {/* Previous feedback drawer — only shown when this round was reopened */}
      {previousFeedback && (
        <div className="mb-4 overflow-hidden rounded-[8px] border border-grey-border">
          <button
            type="button"
            onClick={() => setPrevExpanded((v) => !v)}
            className="flex w-full items-center justify-between bg-surface px-4 py-2.5 text-left hover:bg-grey-50 transition-colors"
          >
            <span className="text-[11px] font-medium text-grey-400">Your previous feedback</span>
            <svg
              width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              className={`shrink-0 transition-transform ${prevExpanded ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {prevExpanded && (
            <div className="border-t border-grey-border bg-white px-4 py-3">
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${
                    previousFeedback.decision === "approved"
                      ? "bg-sage-50 text-sage-900"
                      : "bg-terracotta-50 text-terracotta-900"
                  }`}
                >
                  {previousFeedback.decision === "approved" ? "Approved" : "Changes Needed"}
                </span>
              </div>
              {previousFeedback.notes ? (
                <p className="text-[12px] leading-relaxed text-grey-500">{previousFeedback.notes}</p>
              ) : (
                <p className="text-[12px] italic text-grey-300">No notes left.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action button */}
      <div className="flex flex-col gap-2">
        {!isLastPage ? (
          <button
            onClick={onSaveAndNext}
            disabled={!choice}
            className="w-full rounded-btn bg-ink py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            Save & Next Page →
          </button>
        ) : (
          <button
            onClick={onSubmit}
            disabled={!allReviewed || isSubmitting}
            className="w-full rounded-btn py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ backgroundColor: choice ? brandColor : undefined, opacity: (!allReviewed || isSubmitting) ? 0.4 : 1 }}
          >
            {isSubmitting ? "Submitting…" : "Submit All Feedback →"}
          </button>
        )}

        {submitError && (
          <p className="text-center text-[11px] text-terracotta-600">{submitError}</p>
        )}

        {!choice && !submitError && (
          <p className="text-center text-[11px] text-grey-400">
            Select approved or changes needed to continue.
          </p>
        )}

        {isLastPage && !allReviewed && !submitError && (
          <p className="text-center text-[11px] text-grey-400">
            Review all pages before submitting.
          </p>
        )}
      </div>
    </div>
  );
}

function CheckIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke={active ? "#4A6E5A" : "#9CA3AF"} strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="8 12 11 15 16 9" />
    </svg>
  );
}

function EditIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke={active ? "#9A3412" : "#9CA3AF"} strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
