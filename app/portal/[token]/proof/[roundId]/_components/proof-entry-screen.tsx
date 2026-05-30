"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import PortalHeader from "../../../_components/portal-header";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
  accountEmail: string;
}

interface ArchivedSubmissionPage {
  id: string;
  label: string;
  decision: "approved" | "changes_requested";
  notes: string;
}

interface ArchivedSubmission {
  id: string;
  overallDecision: "approved" | "changes_requested";
  submittedAt: string; // ISO
  pages: ArchivedSubmissionPage[];
}

interface ProofEntryData {
  studio: Studio;
  project: {
    name: string;
    currentRound: number;
    maxRounds: number | null;
  };
  round: {
    id: string;
    sharedAt: string;
    studioNote: string | null;
    file: {
      name: string;
      pageCount: number;
    };
  };
  archivedSubmissions?: ArchivedSubmission[];
}

interface ProofEntryScreenProps {
  token: string;
  data: ProofEntryData;
  readOnly?: boolean;
}

export default function ProofEntryScreen({ token, data, readOnly = false }: ProofEntryScreenProps) {
  const router = useRouter();
  const { studio, project, round, archivedSubmissions = [] } = data;

  const roundLabel = project.maxRounds
    ? `Round ${project.currentRound} of ${project.maxRounds}${readOnly ? "" : " — ready to review"}`
    : `Round ${project.currentRound}${readOnly ? "" : " — ready to review"}`;

  function openProof() {
    router.push(`/portal/${token}/proof/${round.id}/review`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">

          {/* Folio card with sage tab */}
          <div className="pt-[14px]">
            <div className="relative">
              {/* Folder tab */}
              <div
                className="absolute left-0 top-[-14px] h-[14px] w-[52px] rounded-t-[4px]"
                style={{ backgroundColor: studio.brandColor }}
              />

              {/* Card body */}
              <div
                className="rounded-tr-card rounded-br-card rounded-bl-card border border-grey-border bg-white p-6 shadow-card"
                style={{ borderTopLeftRadius: 0 }}
              >
                {/* Round badge */}
                <span
                  className="mb-4 inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-medium text-white"
                  style={{ backgroundColor: studio.brandColor }}
                >
                  {roundLabel}
                </span>

                {/* Project name */}
                <h1 className="mb-1 text-2xl font-light text-ink">{project.name}</h1>
                <p className="mb-5 text-[12px] text-grey-400">Shared by {studio.name}</p>

                <div className="border-t border-grey-divider" />

                {/* Studio note */}
                {round.studioNote && (
                  <>
                    <div className="py-5">
                      <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-grey-400">
                        A note from {studio.name}
                      </p>
                      <p className="text-sm leading-relaxed text-grey-500">{round.studioNote}</p>
                    </div>
                    <div className="border-t border-grey-divider" />
                  </>
                )}

                {/* Proof file row */}
                <div className="flex items-center gap-3 py-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-grey-border bg-surface">
                    <FileIcon />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{round.file.name}</p>
                    <p className="text-[11px] text-grey-400">
                      {round.file.pageCount} page{round.file.pageCount !== 1 ? "s" : ""} ·{" "}
                      Shared {format(new Date(round.sharedAt), "d MMM yyyy")}
                    </p>
                  </div>
                </div>

                <div className="border-t border-grey-divider" />

                {/* Previous feedback history (shown after reopen) */}
                {archivedSubmissions.length > 0 && (
                  <>
                    <div className="py-5">
                      <p className="mb-3 text-[10px] font-medium uppercase tracking-wide text-grey-400">
                        Previous Feedback
                      </p>
                      <div className="flex flex-col gap-2">
                        {archivedSubmissions.map((s) => (
                          <ExpandableArchivedRow key={s.id} submission={s} token={token} roundId={round.id} />
                        ))}
                      </div>
                    </div>
                    <div className="border-t border-grey-divider" />
                  </>
                )}

                {/* CTA */}
                <div className="flex flex-col items-center gap-3 pt-5">
                  <button
                    onClick={openProof}
                    className="w-full rounded-btn bg-ink py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
                  >
                    {readOnly ? "View Proof →" : "Open Proof →"}
                  </button>
                  <p className="text-center text-[11px] text-grey-400">
                    {readOnly
                      ? "You're viewing this proof as a collaborator — view only."
                      : "Take your time — you can come back to this link whenever you're ready."}
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}

// ── Expandable archived submission row ───────────────────────────────────────

function ExpandableArchivedRow({ submission, token, roundId }: { submission: ArchivedSubmission; token: string; roundId: string }) {
  const [expanded, setExpanded] = useState(false);
  const isApproved = submission.overallDecision === "approved";
  const hasPages = submission.pages.length > 0;

  return (
    <div className="overflow-hidden rounded-[6px] border border-grey-border">
      <button
        onClick={() => hasPages && setExpanded((v) => !v)}
        className={`flex w-full items-center gap-2 bg-surface px-3 py-2.5 text-left ${hasPages ? "hover:bg-grey-50 transition-colors" : "cursor-default"}`}
      >
        {isApproved ? (
          <CheckCircleIcon className="h-4 w-4 shrink-0 text-green-500" />
        ) : (
          <EditCircleIcon className="h-4 w-4 shrink-0 text-amber-500" />
        )}
        <span className="flex-1 text-sm text-ink">
          {isApproved ? "Approved" : "Changes requested"}
        </span>
        <span className="text-[11px] text-grey-400">
          {format(new Date(submission.submittedAt), "d MMM yyyy")}
        </span>
        {hasPages && (
          <svg
            width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {expanded && hasPages && (
        <div className="divide-y divide-grey-divider border-t border-grey-border">
          {submission.pages.map((page) => {
            const pageApproved = page.decision === "approved";
            return (
              <div key={page.id} className="flex items-start gap-3 bg-white px-4 py-3">
                <div className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${pageApproved ? "bg-green-500" : "bg-amber-500"}`} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-medium text-ink">{page.label}</p>
                    <span className={`shrink-0 rounded-pill px-2 py-0.5 text-[10px] font-semibold ${pageApproved ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-900"}`}>
                      {pageApproved ? "Approved" : "Changes"}
                    </span>
                  </div>
                  {page.notes ? (
                    <p className="text-[12px] leading-relaxed text-grey-500">{page.notes}</p>
                  ) : (
                    <p className="text-[12px] italic text-grey-300">No notes.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}

function EditCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.5 14.5l1-3 5.5-5.5 2 2-5.5 5.5-3 1z" />
    </svg>
  );
}
