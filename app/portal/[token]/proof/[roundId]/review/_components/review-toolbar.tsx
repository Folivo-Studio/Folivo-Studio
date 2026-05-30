"use client";

import Link from "next/link";

interface ReviewToolbarProps {
  studio: { name: string; logoInitial: string; brandColor: string; logoUrl?: string | null };
  fileName: string;
  roundNumber: number;
  reviewedCount: number;
  totalPages: number;
  token: string;
  readOnly?: boolean;
}

export default function ReviewToolbar({
  studio,
  fileName,
  roundNumber,
  reviewedCount,
  totalPages,
  token,
  readOnly = false,
}: ReviewToolbarProps) {
  const allReviewed = reviewedCount === totalPages;

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-grey-divider bg-white px-4">
      {/* Left: studio logo + name */}
      <div className="flex items-center gap-2.5 shrink-0">
        {studio.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={studio.logoUrl}
            alt={studio.name}
            className="h-6 w-6 rounded-[4px] object-contain"
          />
        ) : (
          <div
            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[10px] font-bold text-white"
            style={{ backgroundColor: studio.brandColor }}
          >
            {studio.logoInitial}
          </div>
        )}
        <span className="text-sm font-medium text-ink">{studio.name}</span>
      </div>

      {/* Centre: file name */}
      <div className="hidden sm:block text-right">
        <p className="text-[11px] font-medium text-ink truncate max-w-[180px]">{fileName}</p>
        <p className="text-[10px] text-grey-400">Round {roundNumber}</p>
      </div>

      {/* Right: badge + back link */}
      <div className="flex items-center gap-4 shrink-0">
        {readOnly ? (
          <span className="flex items-center gap-1.5 rounded-pill bg-grey-light px-2.5 py-0.5 text-[11px] font-medium text-grey-500">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            View only
          </span>
        ) : (
          <span
            className={`rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${
              allReviewed
                ? "bg-sage-50 text-sage-900"
                : reviewedCount === 0
                ? "bg-terracotta-100 text-terracotta-900"
                : "bg-grey-light text-grey-500"
            }`}
          >
            {reviewedCount} of {totalPages} reviewed
          </span>
        )}
        <Link
          href={`/portal/${token}`}
          className="text-[11px] font-medium text-grey-400 hover:text-ink transition-colors"
        >
          ← Back to portal
        </Link>
      </div>
    </div>
  );
}
