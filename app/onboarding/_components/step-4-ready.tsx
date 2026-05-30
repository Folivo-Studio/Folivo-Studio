"use client";

import { useState } from "react";

interface Step4Props {
  studioSlug: string;
  onComplete: () => void;
  loading?: boolean;
}

export default function Step4Ready({ studioSlug, onComplete, loading }: Step4Props) {
  const [copied, setCopied] = useState(false);

  const workspaceUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://folivo.studio"}/studio/${studioSlug}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(workspaceUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6 text-center">
      {/* Confirmation icon */}
      <div
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
        style={{ backgroundColor: "#EEF5F1" }}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7C9E8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      </div>

      <div>
        <h2 className="text-2xl text-ink" style={{ fontWeight: 300 }}>You're ready.</h2>
        <p className="mt-2 text-sm" style={{ color: "#9CA3AF", fontWeight: 400 }}>
          Your studio workspace is set up. Here's your link.
        </p>
      </div>

      {/* Workspace link */}
      <div
        className="overflow-hidden rounded-card border border-grey-border shadow-card"
        style={{ backgroundColor: "#FFFFFF" }}
      >
        <div className="px-4 py-3 border-b border-grey-divider">
          <p className="text-xs font-medium text-left" style={{ color: "#6B7280" }}>
            Your studio workspace link
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-3">
          <p
            className="flex-1 truncate text-left text-sm font-medium"
            style={{ color: "#111827" }}
          >
            {workspaceUrl}
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded-btn border border-grey-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-sage-400 hover:text-ink"
            style={{ color: copied ? "#7C9E8A" : "#6B7280" }}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      </div>

      {/* Client portal note */}
      <div
        className="rounded-card border border-grey-border px-4 py-4 text-left shadow-card"
        style={{ backgroundColor: "#FFFFFF" }}
      >
        <div className="flex gap-3">
          <div
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: "#EEF5F1" }}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#7C9E8A" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8"  x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-ink">Client portal links are project-specific</p>
            <p className="mt-0.5 text-xs" style={{ color: "#9CA3AF" }}>
              Each client gets a unique portal link when you create their first project. You'll find it on the project detail screen.
            </p>
          </div>
        </div>
      </div>

      {/* Go to studio */}
      <button
        type="button"
        onClick={onComplete}
        disabled={!!loading}
        className="btn-primary w-full disabled:opacity-40"
        style={{ backgroundColor: "#111827" }}
      >
        {loading ? "Setting up…" : "Go to your studio →"}
      </button>
    </div>
  );
}
