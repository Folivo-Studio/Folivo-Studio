"use client";

import { useEffect } from "react";
import { format } from "date-fns";
import type { ProofPage } from "@/lib/types/project";

interface PageModalProps {
  page: ProofPage;
  roundNumber: number;
  onClose: () => void;
}

export default function PageModal({ page, roundNumber, onClose }: PageModalProps) {
  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative flex w-full max-w-2xl flex-col rounded-card bg-white shadow-modal max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-grey-divider px-6 py-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">
              Round {roundNumber}
            </p>
            <h2 className="text-base font-semibold text-ink">{page.label}</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-btn text-grey-400 hover:bg-grey-light hover:text-ink transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          {/* Proof preview area */}
          <div className="flex h-64 items-center justify-center border-b border-grey-divider bg-surface">
            {page.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={page.previewUrl}
                alt={page.label}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-grey-300">
                <PreviewPlaceholderIcon />
                <p className="text-xs text-grey-400">No preview available</p>
              </div>
            )}
          </div>

          {/* Feedback section */}
          <div className="px-6 py-5">
            {page.feedback ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">
                    Client Feedback
                  </p>
                  {page.feedback.locked && (
                    <span className="flex items-center gap-1 text-[10px] font-medium text-grey-400">
                      <LockIcon />
                      Locked
                    </span>
                  )}
                </div>

                <div className="rounded-[8px] bg-surface p-4">
                  <p className="text-sm leading-relaxed text-ink">{page.feedback.comment}</p>
                  <p className="mt-3 text-[11px] text-grey-400">
                    {page.feedback.author} ·{" "}
                    {format(new Date(page.feedback.timestamp), "d MMM yyyy, h:mm a")}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <p className="text-sm text-grey-400">
                  No feedback yet — awaiting client review.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function PreviewPlaceholderIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
