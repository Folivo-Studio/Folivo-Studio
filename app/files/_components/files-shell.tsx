"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import TopBar from "@/app/dashboard/_components/top-bar";
import type { StudioFileRow } from "@/lib/queries/files";

interface FilesShellProps {
  studioName: string;
  hasNotifications?: boolean;
  files: StudioFileRow[];
}

type FilterType = "all" | "proof" | "overview" | "pdf" | "image";

export default function FilesShell({ studioName, hasNotifications = false, files }: FilesShellProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered = files.filter((f) => {
    const q = search.toLowerCase().trim();
    if (q) {
      const matches =
        f.fileName.toLowerCase().includes(q) ||
        f.projectName.toLowerCase().includes(q) ||
        f.clientName.toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (filter === "proof")    return f.kind === "proof";
    if (filter === "overview") return f.kind === "overview";
    if (filter === "pdf")      return f.mimeType === "application/pdf";
    if (filter === "image")    return f.mimeType?.startsWith("image/") ?? false;
    return true;
  });

  const FILTERS: { key: FilterType; label: string }[] = [
    { key: "all",      label: "All files" },
    { key: "proof",    label: "Proofs" },
    { key: "overview", label: "Overview" },
    { key: "pdf",      label: "PDF" },
    { key: "image",    label: "Images" },
  ];

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">Files</h1>
            <p className="mt-0.5 text-sm text-grey-400">All proof files and uploads across your projects</p>
          </div>
          <span className="rounded-pill bg-grey-light px-2.5 py-1 text-[11px] font-medium text-grey-500">
            {files.length} file{files.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Search + filter bar */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-[8px] border border-grey-border bg-white px-3 py-2 shadow-card focus-within:border-grey-400 transition-colors">
            <SearchIcon />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by file name, project or client…"
              className="flex-1 bg-transparent text-sm text-ink placeholder:text-grey-300 outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="shrink-0 text-grey-300 hover:text-grey-500 transition-colors"
                aria-label="Clear"
              >
                <ClearIcon />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-pill border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  filter === f.key
                    ? "border-ink bg-ink text-white"
                    : "border-grey-border bg-white text-grey-500 hover:border-grey-400 hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* File list */}
        {files.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-grey-border bg-white py-24 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-50">
              <FileIcon className="text-sage-600" size={24} />
            </div>
            <p className="text-sm font-medium text-ink">No files yet</p>
            <p className="mt-1 text-sm text-grey-400">Files will appear here once you upload proofs to a project.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-grey-border bg-white py-16 text-center">
            <p className="text-sm font-medium text-ink">No files match &ldquo;{search}&rdquo;</p>
            <p className="mt-1 text-[12px] text-grey-400">Try a different search term or clear the filter.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-card border border-grey-border bg-white shadow-card">
            <div className="divide-y divide-grey-divider">
              {filtered.map((file) => (
                <div key={file.id} className="flex items-center gap-4 px-5 py-3.5">
                  {/* Type badge */}
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[9px] font-bold"
                    style={
                      file.mimeType === "application/pdf"
                        ? { backgroundColor: "#FDF0EC", color: "#9A3412" }
                        : { backgroundColor: "#EEF5F1", color: "#4A7C62" }
                    }
                  >
                    {file.mimeType === "application/pdf" ? "PDF" : "IMG"}
                  </div>

                  {/* File info */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{file.fileName}</p>
                    <p className="text-[11px] text-grey-400">
                      <Link href={`/projects/${file.projectId}`} className="hover:text-ink transition-colors">
                        {file.projectName}
                      </Link>
                      {" · "}
                      {file.clientName}
                      {file.roundNumber != null && ` · Round ${file.roundNumber}`}
                      {file.kind === "overview" && " · Overview file"}
                    </p>
                  </div>

                  {/* Size */}
                  <p className="shrink-0 text-[11px] text-grey-400 hidden md:block">
                    {file.fileSizeBytes ? `${(file.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB` : "—"}
                  </p>

                  {/* Date */}
                  <p className="shrink-0 text-[11px] text-grey-400 hidden lg:block w-24 text-right">
                    {format(new Date(file.uploadedAt), "d MMM yyyy")}
                  </p>

                  {/* Download */}
                  <a
                    href={file.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="shrink-0 text-[12px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function FileIcon({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <polyline points="13 2 13 9 20 9" />
    </svg>
  );
}
