"use client";

import { useRef, useState, useTransition } from "react";
import { format, differenceInDays } from "date-fns";
import type { ProjectDetail, Round, ProofPage, RoundStatus, ArchivedSubmission } from "@/lib/types/project";
import PageFolio from "./page-folio";
import PageModal from "./page-modal";
import { attachProofFile, deleteProofFile, sendRoundToClient, createNextRound, extendRounds, reopenRound, closeRoundChanges } from "../actions";

interface RoundsTabProps {
  project: ProjectDetail;
  userRole: "owner" | "admin" | "member" | null;
  onRoundSent: (roundNumber: number) => void;
}

export default function RoundsTab({ project, userRole, onRoundSent }: RoundsTabProps) {
  const draftRoundId = project.rounds.find((r) => r.status === "draft")?.id ?? null;
  const lastRoundId  = project.rounds[project.rounds.length - 1]?.id ?? null;
  const [expandedRound, setExpandedRound] = useState<string | null>(draftRoundId ?? lastRoundId);
  const [selectedPage, setSelectedPage] = useState<{ page: ProofPage; round: Round } | null>(null);
  const [isCreatingRound, startCreateTransition] = useTransition();
  const [isExtending, startExtendTransition] = useTransition();
  const [isReopening, startReopenTransition] = useTransition();
  const [reopenConfirm, setReopenConfirm] = useState<string | null>(null); // roundId awaiting confirm
  const [reopenedRoundId, setReopenedRoundId] = useState<string | null>(null); // just reopened
  const [reopenLinkCopied, setReopenLinkCopied] = useState(false);
  const [isClosingChanges, startCloseChangesTransition] = useTransition();
  const canManage = userRole === "owner" || userRole === "admin";
  const [showExtend, setShowExtend] = useState(false);
  const [extraRounds, setExtraRounds] = useState(1);
  const [updatingRound, setUpdatingRound] = useState<string | null>(null);
  const [isDeletingFile, startDeleteFileTransition] = useTransition();

  const deadlineDays = project.deadline
    ? differenceInDays(new Date(project.deadline), new Date())
    : null;
  const deadlineUrgent = deadlineDays !== null && deadlineDays <= 3;

  const roundsUsed = project.maxRounds
    ? `${project.currentRound} of ${project.maxRounds}`
    : `${project.currentRound} · Unlimited`;

  // The draft round is the one not yet sent
  const draftRound = project.rounds.find((r) => r.status === "draft") ?? null;


  return (
    <>
      {/* Meta row */}
      <div className="mb-6 grid grid-cols-5 gap-4">
        <MetaItem label="Client"        value={project.clientName} />
        <MetaItem label="Started"       value={format(new Date(project.startedAt), "d MMM yyyy")} />
        <MetaItem
          label="Deadline"
          value={project.deadline ? format(new Date(project.deadline), "d MMM yyyy") : "—"}
          urgent={deadlineUrgent}
        />
        <MetaItem label="Rounds Used"   value={roundsUsed} />
        <MetaItem label="Last Activity" value={format(new Date(project.lastActivity), "d MMM yyyy")} />
      </div>

      {/* Round rows */}
      <div className="flex flex-col gap-3">
        {project.rounds.map((round) => {
          const isOpen = expandedRound === round.id;
          const isDraft = round.status === "draft";
          return (
            <div key={round.id} className="rounded-card border border-grey-border bg-white overflow-visible">
              <button
                onClick={() => setExpandedRound(isOpen ? null : round.id)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-grey-light/40 transition-colors rounded-card"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-50 text-[11px] font-semibold text-sage-900">
                  {round.roundNumber}
                </span>

                <span className="flex-1 text-sm font-medium text-ink">
                  Round {round.roundNumber}
                </span>

                {!isDraft && round.sentDate && (
                  <span className="text-[11px] text-grey-400">
                    Sent {format(new Date(round.sentDate), "d MMM yyyy")}
                  </span>
                )}

                {round.feedbackDate && (
                  <span className="text-[11px] text-grey-400">
                    Feedback {format(new Date(round.feedbackDate), "d MMM yyyy")}
                  </span>
                )}

                <RoundStatusBadge status={round.status} overallDecision={round.overallDecision} />
                <ChevronIcon open={isOpen} />
              </button>

              {isOpen && (
                <div className="border-t border-grey-divider px-5 pb-5 pt-5">
                  {isDraft ? (
                    <UploadZone
                      projectId={project.id}
                      roundId={round.id}
                      roundNumber={round.roundNumber}
                      onSent={() => onRoundSent(round.roundNumber)}
                    />
                  ) : (
                    <div className="flex flex-col gap-4">
                      {/* Pages grid */}
                      {round.pages.length > 0 ? (
                        <div className="grid grid-cols-4 gap-4">
                          {round.pages.map((page) => (
                            <PageFolio
                              key={page.id}
                              page={page}
                              roundComplete={round.status === "complete" || round.overallDecision === "approved"}
                              onClick={() => setSelectedPage({ page, round })}
                              onDelete={canManage ? () => {
                                startDeleteFileTransition(async () => {
                                  await deleteProofFile({ projectId: project.id, proofFileId: page.proofFileId });
                                });
                              } : undefined}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-grey-400">No pages found for this round.</p>
                      )}

                      {/* ── Client feedback summary — shows all per-page notes in one place ── */}
                      {round.status === "feedback_received" && round.pages.some((p) => p.feedback) && (
                        <div className="border-t border-grey-divider pt-4">
                          <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
                            Client Feedback
                          </p>
                          <div className="overflow-hidden rounded-[8px] border border-grey-border">
                            {round.pages.map((page, idx) => (
                              <div
                                key={page.id}
                                className={`flex items-start gap-3 bg-white px-4 py-3 ${
                                  idx < round.pages.length - 1 ? "border-b border-grey-divider" : ""
                                }`}
                              >
                                {/* Decision dot */}
                                <div
                                  className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                                    page.status === "approved" ? "bg-sage-500" : page.status === "changes" ? "bg-terracotta-500" : "bg-grey-300"
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="mb-1 flex items-center justify-between gap-2">
                                    <p className="truncate text-[11px] font-medium text-ink">{page.label}</p>
                                    <span
                                      className={`shrink-0 rounded-pill px-2 py-0.5 text-[10px] font-semibold ${
                                        page.status === "approved"
                                          ? "bg-sage-50 text-sage-900"
                                          : page.status === "changes"
                                          ? "bg-terracotta-50 text-terracotta-900"
                                          : "bg-grey-100 text-grey-500"
                                      }`}
                                    >
                                      {page.status === "approved" ? "Approved" : page.status === "changes" ? "Changes" : "Pending"}
                                    </span>
                                  </div>
                                  {page.feedback?.comment ? (
                                    <p className="text-sm leading-relaxed text-grey-500">{page.feedback.comment}</p>
                                  ) : (
                                    <p className="text-sm italic text-grey-300">No notes left.</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Approval panel — shown when client fully approved ── */}
                      {round.status === "feedback_received" && round.overallDecision === "approved" && project.status !== "complete" && (
                        <div className="border-t border-grey-divider pt-4">
                          <div className="flex items-center justify-between gap-4 rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4A7C62" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                <circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/>
                              </svg>
                              <p className="text-[12px] text-sage-700">Client approved all files.</p>
                            </div>
                            {canManage && (
                              reopenConfirm === round.id ? (
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[11px] text-grey-500">Reopen for another review? Previous feedback will be saved.</span>
                                  <button
                                    disabled={isReopening}
                                    onClick={() => startReopenTransition(async () => {
                                      await reopenRound({ projectId: project.id, roundId: round.id });
                                      setReopenConfirm(null);
                                      setReopenedRoundId(round.id);
                                    })}
                                    className="rounded-btn border border-terracotta-400 bg-white px-3 py-1 text-[11px] font-medium text-terracotta-700 hover:bg-terracotta-50 transition-colors disabled:opacity-50"
                                  >
                                    {isReopening ? "Reopening…" : "Confirm"}
                                  </button>
                                  <button onClick={() => setReopenConfirm(null)} className="text-[11px] text-grey-400 hover:text-ink transition-colors">Cancel</button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setReopenConfirm(round.id)}
                                  className="shrink-0 text-[11px] text-grey-400 hover:text-ink transition-colors"
                                >
                                  Reopen for Review
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* ── Previous feedback history — archived submissions from prior reviews ── */}
                      {round.archivedSubmissions.length > 0 && (
                        <div className="border-t border-grey-divider pt-4">
                          <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
                            Previous Feedback
                          </p>
                          <div className="flex flex-col gap-2">
                            {round.archivedSubmissions.map((sub) => (
                              <ArchivedFeedbackRow key={sub.id} submission={sub} />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Post-reopen strip — shown immediately after a studio reopens a round ── */}
                      {reopenedRoundId === round.id && round.status === "sent" && (
                        <div className="border-t border-grey-divider pt-4">
                          <div className="flex items-center justify-between gap-4 rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4A7C62" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                              </svg>
                              <div className="min-w-0">
                                <p className="text-[12px] font-medium text-sage-700">Round reopened — portal link is active.</p>
                                <p className="text-[11px] text-grey-500">Share the same link again, or replace the file below.</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => {
                                  const url = `${window.location.origin}/portal/${project.portalToken}`;
                                  navigator.clipboard.writeText(url).then(() => {
                                    setReopenLinkCopied(true);
                                    setTimeout(() => setReopenLinkCopied(false), 2000);
                                  });
                                }}
                                className="flex items-center gap-1.5 rounded-btn border border-sage-400 bg-white px-3 py-1.5 text-[11px] font-medium text-sage-700 hover:border-sage-600 hover:bg-sage-50 transition-colors"
                              >
                                {reopenLinkCopied ? (
                                  <>
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                                    Copy Link
                                  </>
                                )}
                              </button>
                              <button onClick={() => setReopenedRoundId(null)} className="text-grey-400 hover:text-ink transition-colors">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ── Changes addressed strip — shown when this round had changes_requested
                           and a subsequent round has already been sent to the client ── */}
                      {round.status === "feedback_received" && round.overallDecision === "changes_requested" && (() => {
                        const nextSentRound = project.rounds.find(
                          (r) => r.roundNumber > round.roundNumber && r.status !== "draft"
                        );
                        if (!nextSentRound) return null;
                        return (
                          <div className="border-t border-grey-divider pt-4">
                            <div className="flex items-center justify-between gap-4 rounded-[8px] border border-grey-border bg-surface px-4 py-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                  <polyline points="9 11 12 14 22 4"/>
                                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                                </svg>
                                <p className="text-[12px] text-grey-500">
                                  Changes addressed in Round {nextSentRound.roundNumber}.
                                </p>
                              </div>
                              {canManage && (
                                <button
                                  disabled={isClosingChanges}
                                  onClick={() => startCloseChangesTransition(async () => {
                                    await closeRoundChanges({ projectId: project.id, roundId: round.id });
                                  })}
                                  className="shrink-0 text-[11px] font-medium text-grey-400 hover:text-ink transition-colors disabled:opacity-50"
                                >
                                  {isClosingChanges ? "Closing…" : "Mark as Complete"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Upload file panel — only for sent rounds (not complete) */}
                      {round.status === "sent" && canManage && (
                        updatingRound === round.id ? (
                          <div className="border-t border-grey-divider pt-4">
                            <div className="mb-3 flex items-center justify-between">
                              <p className="text-xs font-medium text-ink">Upload file for this round</p>
                              <button
                                onClick={() => setUpdatingRound(null)}
                                className="text-[11px] text-grey-400 hover:text-ink transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                            <UploadZone
                              projectId={project.id}
                              roundId={round.id}
                              roundNumber={round.roundNumber}
                              onSent={() => { setUpdatingRound(null); onRoundSent(round.roundNumber); }}
                              sendLabel="Notify Client of Update"
                            />
                          </div>
                        ) : (
                          <div className="border-t border-grey-divider pt-3">
                            <button
                              onClick={() => setUpdatingRound(round.id)}
                              className="flex items-center gap-1.5 text-[12px] text-grey-400 hover:text-ink transition-colors"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                <polyline points="17 8 12 3 7 8"/>
                                <line x1="12" y1="3" x2="12" y2="15"/>
                              </svg>
                              Upload file &amp; notify client
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Bottom zone — appears after a round is sent and no draft exists yet */}
        {!draftRound && (project.status === "active" || project.status === "awaiting_feedback") && (
          project.maxRounds && project.currentRound >= project.maxRounds ? (
            /* ── At round limit ── */
            <div className="rounded-card border border-grey-border bg-white px-6 py-6 flex flex-col items-center gap-3 text-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta-50">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C05C35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Round limit reached</p>
                <p className="mt-0.5 text-[12px] text-grey-400">
                  You&rsquo;ve used all {project.maxRounds} round{project.maxRounds !== 1 ? "s" : ""} for this project.
                  Add more rounds if you&rsquo;d like to continue.
                </p>
              </div>

              {showExtend ? (
                <div className="mt-1 flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setExtraRounds((n) => Math.max(1, n - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-grey-border text-grey-400 hover:border-ink hover:text-ink transition-colors text-sm"
                    >−</button>
                    <span className="w-6 text-center text-sm font-semibold text-ink">{extraRounds}</span>
                    <button
                      onClick={() => setExtraRounds((n) => n + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-grey-border text-grey-400 hover:border-ink hover:text-ink transition-colors text-sm"
                    >+</button>
                  </div>
                  <span className="text-[12px] text-grey-400">additional round{extraRounds !== 1 ? "s" : ""}</span>
                  <button
                    disabled={isExtending}
                    onClick={() => {
                      startExtendTransition(async () => {
                        await extendRounds({ projectId: project.id, additionalRounds: extraRounds });
                        setShowExtend(false);
                      });
                    }}
                    className="rounded-btn bg-ink px-4 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    {isExtending ? "Saving…" : "Confirm"}
                  </button>
                  <button onClick={() => setShowExtend(false)} className="text-xs text-grey-400 hover:text-ink transition-colors">
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowExtend(true)}
                  className="rounded-btn border border-grey-border bg-white px-4 py-1.5 text-xs font-medium text-ink hover:border-ink transition-colors"
                >
                  Add More Rounds
                </button>
              )}
            </div>
          ) : (
            /* ── Start next round ── */
            <button
              disabled={isCreatingRound}
              onClick={() => {
                startCreateTransition(async () => {
                  const nextNum = project.currentRound + 1;
                  const { roundId } = await createNextRound({ projectId: project.id, roundNumber: nextNum });
                  setExpandedRound(roundId);
                });
              }}
              className="w-full rounded-card border-2 border-dashed border-sage-400 bg-white px-8 py-10 flex flex-col items-center gap-2 hover:border-sage-600 hover:bg-sage-50 transition-colors disabled:opacity-50"
            >
              <span className="text-sage-600"><UploadIcon /></span>
              <p className="text-sm font-medium text-sage-700">
                {isCreatingRound ? "Setting up round…" : `Start Round ${project.currentRound + 1}`}
              </p>
              <p className="text-xs text-grey-400">Click to begin uploading your next file</p>
            </button>
          )
        )}
      </div>

      {selectedPage && (
        <PageModal
          page={selectedPage.page}
          roundNumber={selectedPage.round.roundNumber}
          onClose={() => setSelectedPage(null)}
        />
      )}
    </>
  );
}

const MAX_NOTE = 300;

// ── Upload zone for a draft round ─────────────────────────────────────────────

type UploadedFile = { name: string; size: number; proofFileId: string };

function UploadZone({
  projectId,
  roundId,
  roundNumber,
  onSent,
  sendLabel = "Update Client Portal →",
}: {
  projectId: string;
  roundId: string;
  roundNumber: number;
  onSent: () => void;
  sendLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, startUploadTransition] = useTransition();
  const [isSending, startSendTransition] = useTransition();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasFiles = uploadedFiles.length > 0;

  async function handleFile(file: File) {
    setError(null);
    if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type)) {
      setError("Only PDF, PNG, or JPG files are supported."); return;
    }
    if (file.size > 50 * 1024 * 1024) { setError("File must be under 50 MB."); return; }

    const form = new FormData();
    form.append("file", file);

    startUploadTransition(async () => {
      try {
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Upload failed");

        const { proofFileId } = await attachProofFile({
          projectId,
          roundId,
          fileUrl: json.url,
          fileName: json.fileName,
          fileSize: json.fileSize,
          mimeType: json.mimeType,
          pageCount: json.pageCount ?? 1,
        });

        setUploadedFiles((prev) => [...prev, { name: json.fileName, size: json.fileSize, proofFileId }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    });
  }

  function handleSend() {
    startSendTransition(async () => {
      try {
        await sendRoundToClient({ projectId, roundId, note: note.trim() || undefined });
        onSent();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not update portal");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Uploaded files list */}
      {uploadedFiles.length > 0 && (
        <div className="flex flex-col gap-2">
          {uploadedFiles.map((f, i) => (
            <div key={i} className="flex items-center gap-3 rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-2.5">
              <FileIcon />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                <p className="text-[11px] text-grey-400">{(f.size / (1024 * 1024)).toFixed(1)} MB · Uploaded</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  deleteProofFile({ projectId, proofFileId: f.proofFileId });
                  setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i));
                }}
                className="shrink-0 text-grey-300 hover:text-terracotta-600 transition-colors"
                title="Remove file"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone — always shown to allow adding more files */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
        className={`flex w-full flex-col items-center gap-3 rounded-[8px] border-2 border-dashed px-6 py-8 text-center transition-colors disabled:opacity-50 ${
          hasFiles
            ? "border-grey-border bg-white hover:border-sage-400 hover:bg-sage-50"
            : "border-sage-400 bg-white hover:border-sage-600 hover:bg-sage-50"
        }`}
      >
        <span className={hasFiles ? "text-grey-400" : "text-sage-600"}><UploadIcon /></span>
        <div>
          <p className={`text-sm font-medium ${hasFiles ? "text-grey-500" : "text-sage-700"}`}>
            {isUploading ? "Uploading…" : hasFiles ? "Add another file" : "Upload File"}
          </p>
          <p className="mt-0.5 text-[11px] text-grey-400">PDF, PNG, JPG — up to 50 MB</p>
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />

      {/* Note + send — only shown once at least one file is uploaded */}
      {hasFiles && (
        <>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label className="text-sm font-medium text-ink">
                Note to Client <span className="font-normal text-grey-400">(optional)</span>
              </label>
              <span className={`text-[11px] tabular-nums ${note.length > MAX_NOTE ? "text-terracotta-600" : "text-grey-400"}`}>
                {note.length}/{MAX_NOTE}
              </span>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={MAX_NOTE}
              rows={3}
              placeholder="Add context, what to focus on, or any instructions for your client…"
              className="field-input resize-none"
            />
          </div>

          <button
            onClick={handleSend}
            disabled={isSending}
            className="w-full rounded-btn bg-ink py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {isSending ? "Sending…" : sendLabel}
          </button>
        </>
      )}

      {error && <p className="text-[11px] text-terracotta-600">{error}</p>}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function MetaItem({ label, value, urgent }: { label: string; value: string; urgent?: boolean }) {
  return (
    <div>
      <p className="mb-0.5 text-[10px] font-medium uppercase tracking-wide text-grey-400">{label}</p>
      <p className={`text-sm font-medium ${urgent ? "text-terracotta-600" : "text-ink"}`}>{value}</p>
    </div>
  );
}

function RoundStatusBadge({ status, overallDecision }: { status: RoundStatus; overallDecision: "approved" | "changes_requested" | null }) {
  if (status === "draft")    return <span className="badge-grey shrink-0">Draft</span>;
  if (status === "complete") return <span className="badge-grey shrink-0">Complete</span>;
  if (status === "sent")     return <span className="badge-grey shrink-0">Sent to Client</span>;
  // feedback_received
  if (overallDecision === "approved") return <span className="badge-sage shrink-0">Client Approved ✓</span>;
  return <span className="badge-terracotta shrink-0">Changes Requested</span>;
}

function FileIcon() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-sage-50 text-[10px] font-bold text-sage-700">
      PDF
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className={`shrink-0 text-grey-400 transition-transform ${open ? "rotate-180" : ""}`}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

// ── Archived feedback row ─────────────────────────────────────────────────────

function ArchivedFeedbackRow({ submission }: { submission: ArchivedSubmission }) {
  const [expanded, setExpanded] = useState(false);
  const isApproved = submission.overallDecision === "approved";
  const hasPages = submission.pages.length > 0;

  return (
    <div className="overflow-hidden rounded-[6px] border border-grey-border">
      {/* Header row — always visible, clickable if there are pages */}
      <button
        onClick={() => hasPages && setExpanded((v) => !v)}
        className={`flex w-full items-center gap-3 bg-surface px-3 py-2.5 text-left ${hasPages ? "hover:bg-grey-50 transition-colors cursor-pointer" : "cursor-default"}`}
      >
        <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${isApproved ? "bg-sage-50" : "bg-terracotta-50"}`}>
          {isApproved ? (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4A7C62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#C05C35" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          )}
        </div>
        <p className="flex-1 text-[12px] text-grey-500">
          {isApproved ? "Approved" : "Changes requested"} on{" "}
          {format(new Date(submission.submittedAt), "d MMM yyyy")}
        </p>
        <p className="text-[10px] text-grey-300">
          Reopened {format(new Date(submission.archivedAt), "d MMM yyyy")}
        </p>
        {hasPages && (
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {/* Expanded per-page breakdown */}
      {expanded && hasPages && (
        <div className="divide-y divide-grey-divider border-t border-grey-border">
          {submission.pages.map((page) => {
            const pageApproved = page.decision === "approved";
            return (
              <div key={page.id} className="flex items-start gap-3 bg-white px-4 py-3">
                <div className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${pageApproved ? "bg-sage-500" : "bg-terracotta-500"}`} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-medium text-ink">{page.label}</p>
                    <span className={`shrink-0 rounded-pill px-2 py-0.5 text-[10px] font-semibold ${pageApproved ? "bg-sage-50 text-sage-900" : "bg-terracotta-50 text-terracotta-900"}`}>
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
