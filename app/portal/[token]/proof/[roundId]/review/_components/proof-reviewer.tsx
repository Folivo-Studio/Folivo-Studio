"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReviewToolbar from "./review-toolbar";
import ProofViewer from "./proof-viewer";
import FeedbackPanel from "./feedback-panel";
import ThumbnailStrip from "./thumbnail-strip";
import { submitFeedback } from "../../actions";
import type { ProofFile, ProofPage } from "@/lib/queries/portal";

export type PageFeedback = {
  choice: "approved" | "changes" | null;
  note: string;
};

interface ReviewData {
  studio: { name: string; logoInitial: string; logoUrl: string | null; brandColor: string };
  project: { name: string };
  round: {
    id: string;
    number: number;
    files: ProofFile[];
  };
  client: { id: string; firstName: string; fullName: string };
}

interface ProofReviewerProps {
  token: string;
  data: ReviewData;
  readOnly?: boolean;
  isCollaborator?: boolean;
  previousFeedback?: Record<string, { decision: "approved" | "changes_requested"; notes: string }>;
}

export default function ProofReviewer({ token, data, readOnly = false, isCollaborator = false, previousFeedback = {} }: ProofReviewerProps) {
  const router = useRouter();
  const { studio, round, client } = data;
  const files = round.files;

  // Flat list of all pages across all files (for feedback state + submit)
  const allPages: ProofPage[] = files.flatMap((f) => f.pages);

  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const currentPageIndex = 0;
  const [feedback, setFeedback] = useState<Record<string, PageFeedback>>(
    Object.fromEntries(allPages.map((p) => [p.id, { choice: null, note: "" }]))
  );
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showApprovalConfirm, setShowApprovalConfirm] = useState(false);

  const currentFile = files[currentFileIndex];
  const currentPage = currentFile.pages[currentPageIndex];
  const currentFeedback = feedback[currentPage.id];

  const reviewedCount = Object.values(feedback).filter((f) => f.choice !== null).length;
  const totalPages = allPages.length;
  const allReviewed = reviewedCount === totalPages;

  const isLastFile = currentFileIndex === files.length - 1;
  const isVeryLastPage = isLastFile;

  function updateFeedback(pageId: string, partial: Partial<PageFeedback>) {
    setFeedback((prev) => ({ ...prev, [pageId]: { ...prev[pageId], ...partial } }));
  }

  function selectFile(fileIndex: number) {
    setCurrentFileIndex(fileIndex);
  }

  function saveAndNext() {
    if (!isLastFile) {
      setCurrentFileIndex((i) => i + 1);
    }
  }

  const allApproved = allReviewed && Object.values(feedback).every((f) => f.choice === "approved");

  function handleSubmitClick() {
    if (allApproved) {
      setShowApprovalConfirm(true);
    } else {
      runSubmit();
    }
  }

  function runSubmit() {
    setShowApprovalConfirm(false);
    setSubmitError(null);
    startSubmitTransition(async () => {
      try {
        const pageInputs = Object.entries(feedback).map(([pageId, f]) => ({
          proofPageId: pageId,
          decision: f.choice === "approved" ? "approved" as const : "changes_requested" as const,
          notes: f.note,
        }));
        const hasChanges = pageInputs.some((p) => p.decision === "changes_requested");
        const overallDecision = hasChanges ? "changes_requested" as const : "approved" as const;
        await submitFeedback({ token, roundId: round.id, pages: pageInputs, overallDecision });
        router.push(`/portal/${token}/proof/${round.id}/submitted`);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div className="flex h-screen flex-col bg-surface overflow-hidden">
      <ReviewToolbar
        studio={studio}
        fileName={currentFile.fileName}
        roundNumber={round.number}
        reviewedCount={reviewedCount}
        totalPages={totalPages}
        token={token}
        readOnly={readOnly}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Viewer */}
        <div className="flex flex-1 flex-col overflow-hidden border-r border-grey-divider">
          <ProofViewer
            page={currentPage}
            fileUrl={currentFile.fileUrl}
            mimeType={currentFile.mimeType}
            clientFullName={client.fullName}
            brandColor={studio.brandColor}
          />
        </div>

        <div className="w-[40%] shrink-0 overflow-y-auto bg-white">
          {readOnly ? (
            <ReadOnlyPanel token={token} roundId={round.id} brandColor={studio.brandColor} isCollaborator={isCollaborator} />
          ) : (
            <FeedbackPanel
              page={currentPage}
              feedback={currentFeedback}
              previousFeedback={previousFeedback[currentPage.id] ?? null}
              isLastPage={isVeryLastPage}
              allReviewed={allReviewed}
              brandColor={studio.brandColor}
              isSubmitting={isSubmitting}
              submitError={submitError}
              onChange={(partial) => updateFeedback(currentPage.id, partial)}
              onSaveAndNext={saveAndNext}
              onSubmit={handleSubmitClick}
            />
          )}
        </div>
      </div>

      {/* File thumbnail strip */}
      <ThumbnailStrip
        files={files}
        feedback={feedback}
        currentFileIndex={currentFileIndex}
        brandColor={studio.brandColor}
        onSelect={selectFile}
      />

      {/* Full-approval confirmation modal */}
      {showApprovalConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
          <div className="w-full max-w-sm rounded-card bg-white p-6 shadow-modal">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-terracotta-50">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C05C35" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <h2 className="mb-2 text-base font-semibold text-ink">Before You Confirm</h2>
            <p className="mb-6 text-sm leading-relaxed text-grey-500">
              Please take a moment to review your feedback one last time. Once submitted,
              no further changes can be made and your studio will be notified that the project is approved in full.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={runSubmit}
                disabled={isSubmitting}
                className="w-full rounded-btn py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: studio.brandColor }}
              >
                {isSubmitting ? "Submitting…" : "Confirm Full Approval →"}
              </button>
              <button
                onClick={() => setShowApprovalConfirm(false)}
                className="w-full rounded-btn border border-grey-border bg-white py-2.5 text-sm font-medium text-grey-500 hover:border-grey-400 hover:text-ink transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Read-only panel ────────────────────────────────────────────────────────────

function ReadOnlyPanel({ token, roundId, brandColor, isCollaborator }: { token: string; roundId: string; brandColor: string; isCollaborator: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 py-10 text-center">
      <div
        className="mb-5 flex h-14 w-14 items-center justify-center rounded-full"
        style={{ backgroundColor: `${brandColor}15` }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={brandColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      </div>
      {isCollaborator ? (
        <>
          <h3 className="mb-2 text-base font-semibold text-ink">View Only</h3>
          <p className="text-sm leading-relaxed text-grey-400">
            You&rsquo;re viewing this proof as a collaborator. Only the client can submit feedback.
          </p>
        </>
      ) : (
        <>
          <h3 className="mb-2 text-base font-semibold text-ink">Feedback Locked</h3>
          <p className="mb-6 text-sm leading-relaxed text-grey-400">
            You&rsquo;ve already submitted your feedback for this round.
            You can browse the files but no further changes can be made.
          </p>
          <Link
            href={`/portal/${token}/proof/${roundId}/submitted`}
            className="inline-flex items-center gap-1.5 rounded-btn border border-grey-border bg-white px-4 py-2 text-sm font-medium text-grey-500 hover:border-grey-400 hover:text-ink transition-colors"
          >
            View submitted feedback →
          </Link>
        </>
      )}
    </div>
  );
}

