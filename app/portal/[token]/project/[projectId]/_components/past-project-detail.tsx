"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import PortalHeader from "../../../_components/portal-header";

type PageChoice = "approved" | "changes";

interface ProofPage {
  id: string;
  pageNumber: number;
  label: string;
  choice: PageChoice;
  note: string;
}

interface Round {
  id: string;
  roundNumber: number;
  sharedAt: string;
  submittedAt: string;
  file: { name: string; pageCount: number; fileUrl: string };
  pages: ProofPage[];
}

interface Invoice {
  id: string;
  label: string;
  issuedAt: string;
  amount: string;
  status: "paid" | "unpaid";
  fileUrl: string;
}

interface PastProjectData {
  studio: {
    name: string;
    tagline: string | null;
    logoInitial: string;
    logoUrl?: string | null;
    brandColor: string;
  };
  project: {
    id: string;
    name: string;
    completedAt: string;
    totalRounds: number;
  };
  rounds: Round[];
  invoices: Invoice[];
}

type Tab = "rounds" | "files" | "invoices";

export default function PastProjectDetail({
  token,
  data,
}: {
  token: string;
  data: PastProjectData;
}) {
  const { studio, project, rounds, invoices } = data;
  const [activeTab, setActiveTab] = useState<Tab>("rounds");
  const [expandedRounds, setExpandedRounds] = useState<Set<string>>(new Set([rounds[rounds.length - 1]?.id]));

  function toggleRound(id: string) {
    setExpandedRounds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const allFiles = rounds.map((r) => ({
    ...r.file,
    roundNumber: r.roundNumber,
    sharedAt: r.sharedAt,
    roundId: r.id,
  }));

  const TABS: { key: Tab; label: string }[] = [
    { key: "rounds", label: "Rounds & Feedback" },
    { key: "files", label: "Files" },
    { key: "invoices", label: `Invoices${invoices.length > 0 ? ` (${invoices.length})` : ""}` },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={{ ...studio, tagline: studio.tagline ?? "" }} />

      <main className="mx-auto w-full max-w-2xl px-6 py-10">

        {/* Back link */}
        <Link
          href={`/portal/${token}`}
          className="mb-6 inline-flex items-center gap-1.5 text-[12px] font-medium text-grey-400 hover:text-ink transition-colors"
        >
          <ChevronLeftIcon />
          Back to Portal
        </Link>

        {/* Project header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">{project.name}</h1>
            <p className="mt-1 text-[12px] text-grey-400">
              {project.totalRounds} round{project.totalRounds !== 1 ? "s" : ""} · Completed {format(new Date(project.completedAt), "d MMM yyyy")}
            </p>
          </div>
          <span className="badge-grey mt-1">Complete</span>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex border-b border-grey-divider">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className="relative mr-6 pb-3 text-sm font-medium transition-colors"
              style={{
                color: activeTab === t.key ? "#111827" : "#9CA3AF",
              }}
            >
              {t.label}
              {activeTab === t.key && (
                <span
                  className="absolute bottom-0 left-0 h-[2px] w-full rounded-full"
                  style={{ backgroundColor: studio.brandColor }}
                />
              )}
            </button>
          ))}
        </div>

        {/* ── Rounds & Feedback tab ── */}
        {activeTab === "rounds" && (
          <div className="space-y-3">
            {rounds.map((round) => {
              const isOpen = expandedRounds.has(round.id);
              const approvedCount = round.pages.filter((p) => p.choice === "approved").length;
              const changesCount  = round.pages.filter((p) => p.choice === "changes").length;
              return (
                <div key={round.id} className="overflow-hidden rounded-card border border-grey-border bg-white shadow-card">
                  {/* Round header */}
                  <button
                    type="button"
                    onClick={() => toggleRound(round.id)}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-surface transition-colors"
                  >
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                      style={{ backgroundColor: studio.brandColor }}
                    >
                      {round.roundNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink">Round {round.roundNumber}</p>
                      <p className="text-[11px] text-grey-400">
                        Feedback submitted {format(new Date(round.submittedAt), "d MMM yyyy")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {approvedCount > 0 && (
                        <span className="rounded-pill bg-sage-50 px-2 py-0.5 text-[10px] font-semibold text-sage-900">
                          {approvedCount} approved
                        </span>
                      )}
                      {changesCount > 0 && (
                        <span className="rounded-pill bg-terracotta-100 px-2 py-0.5 text-[10px] font-semibold text-terracotta-900">
                          {changesCount} changes
                        </span>
                      )}
                      <ChevronDownIcon open={isOpen} />
                    </div>
                  </button>

                  {/* Expanded content */}
                  {isOpen && (
                    <div className="border-t border-grey-divider">
                      {/* File row */}
                      <div className="flex items-center gap-3 border-b border-grey-divider px-5 py-3">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-surface">
                          <FileIcon />
                        </div>
                        <p className="flex-1 truncate text-[12px] font-medium text-ink">{round.file.name}</p>
                        <p className="shrink-0 text-[11px] text-grey-400">{round.file.pageCount} pages</p>
                      </div>

                      {/* Per-page feedback */}
                      <div className="divide-y divide-grey-divider">
                        {round.pages.map((page) => (
                          <div key={page.id} className="px-5 py-3.5">
                            <div className="mb-1.5 flex items-center justify-between">
                              <p className="text-[11px] font-medium uppercase tracking-wide text-grey-400">
                                Page {page.pageNumber} — {page.label}
                              </p>
                              <span
                                className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${
                                  page.choice === "approved"
                                    ? "bg-sage-50 text-sage-900"
                                    : "bg-terracotta-100 text-terracotta-900"
                                }`}
                              >
                                {page.choice === "approved" ? "Approved" : "Changes Needed"}
                              </span>
                            </div>
                            {page.note ? (
                              <p className="text-[12px] leading-relaxed text-grey-500">{page.note}</p>
                            ) : (
                              <p className="text-[12px] italic text-grey-300">No additional notes.</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Files tab ── */}
        {activeTab === "files" && (
          <div className="rounded-card border border-grey-border bg-white overflow-hidden shadow-card">
            <div className="divide-y divide-grey-divider">
              {allFiles.map((file, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-surface">
                    <FileIcon />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                    <p className="text-[11px] text-grey-400">
                      Round {file.roundNumber} · {file.pageCount} pages · Shared {format(new Date(file.sharedAt), "d MMM yyyy")}
                    </p>
                  </div>
                  {file.fileUrl ? (
                    <a
                      href={file.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="shrink-0 text-[12px] font-medium transition-colors"
                      style={{ color: studio.brandColor }}
                    >
                      Download
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Invoices tab ── */}
        {activeTab === "invoices" && (
          <>
            {invoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-grey-border bg-white py-14 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface">
                  <ReceiptIcon />
                </div>
                <p className="text-sm font-medium text-ink">No invoices yet</p>
                <p className="mt-1 text-[12px] text-grey-400">
                  {data.studio.name} will attach invoices here when they're ready.
                </p>
              </div>
            ) : (
              <div className="rounded-card border border-grey-border bg-white overflow-hidden shadow-card">
                <div className="divide-y divide-grey-divider">
                  {invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center gap-3 px-5 py-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-surface">
                        <ReceiptIcon />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{inv.label}</p>
                        <p className="text-[11px] text-grey-400">
                          Issued {format(new Date(inv.issuedAt), "d MMM yyyy")} · {inv.amount}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${
                            inv.status === "paid"
                              ? "bg-sage-50 text-sage-900"
                              : "bg-terracotta-100 text-terracotta-900"
                          }`}
                        >
                          {inv.status === "paid" ? "Paid" : "Unpaid"}
                        </span>
                        <a
                          href={inv.fileUrl}
                          className="text-[12px] font-medium transition-colors"
                          style={{ color: studio.brandColor }}
                        >
                          Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

      </main>

      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
      <line x1="8" y1="10" x2="16" y2="10" />
      <line x1="8" y1="14" x2="14" y2="14" />
    </svg>
  );
}
