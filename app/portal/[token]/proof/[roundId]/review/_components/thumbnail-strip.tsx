"use client";

import type { PageFeedback } from "./proof-reviewer";
import type { ProofFile } from "@/lib/queries/portal";

interface ThumbnailStripProps {
  files: ProofFile[];
  feedback: Record<string, PageFeedback>;
  currentFileIndex: number;
  brandColor: string;
  onSelect: (fileIndex: number) => void;
}

export default function ThumbnailStrip({
  files,
  feedback,
  currentFileIndex,
  brandColor,
  onSelect,
}: ThumbnailStripProps) {
  return (
    <div className="flex h-20 shrink-0 items-center gap-3 overflow-x-auto border-t border-grey-divider bg-white px-4">
      {files.map((file, fileIndex) => {
        const active = fileIndex === currentFileIndex;

        // Count how many pages in this file have been reviewed
        const reviewedInFile = file.pages.filter((p) => {
          const fb = feedback[p.id];
          return fb?.choice !== null && fb?.choice !== undefined;
        }).length;
        const totalInFile = file.pages.length;
        const allReviewedInFile = reviewedInFile === totalInFile;
        const hasChanges = file.pages.some((p) => feedback[p.id]?.choice === "changes");

        return (
          <button
            key={file.id}
            onClick={() => onSelect(fileIndex)}
            className="relative shrink-0 transition-transform hover:scale-105"
          >
            {/* Thumbnail card */}
            <div
              className="relative flex h-12 w-9 items-center justify-center rounded-[3px] border-2 bg-white transition-colors"
              style={{
                borderColor: active ? brandColor : "transparent",
                boxShadow: active ? `0 0 0 1px ${brandColor}` : "0 1px 3px rgba(0,0,0,0.1)",
              }}
            >
              {/* Mini page lines */}
              <div className="flex w-full flex-col gap-0.5 px-1">
                <div className="h-0.5 w-full rounded-full bg-grey-light" />
                <div className="h-0.5 w-3/4 rounded-full bg-grey-light" />
                <div className="h-0.5 w-full rounded-full bg-grey-light" />
                {totalInFile > 1 && (
                  <>
                    <div className="h-0.5 w-2/4 rounded-full bg-grey-light" />
                    <div className="h-0.5 w-3/4 rounded-full bg-grey-light" />
                  </>
                )}
              </div>

              {/* Reviewed overlay */}
              {allReviewedInFile && (
                <div
                  className="absolute inset-0 flex items-center justify-center rounded-[2px]"
                  style={{ backgroundColor: `${brandColor}22` }}
                >
                  <TickIcon color={brandColor} />
                </div>
              )}

              {/* Changes dot */}
              {hasChanges && (
                <div className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-terracotta-600 border border-white" />
              )}

              {/* Multi-page badge */}
              {totalInFile > 1 && (
                <div className="absolute -bottom-1 -right-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-grey-400 px-0.5 text-[8px] font-bold text-white">
                  {totalInFile}
                </div>
              )}
            </div>

            {/* File label — truncate to fit */}
            <p className="mt-1 w-9 truncate text-center text-[9px] text-grey-400">
              {files.length === 1
                ? (totalInFile > 1 ? `${totalInFile} pages` : "File")
                : `File ${fileIndex + 1}`}
            </p>
          </button>
        );
      })}
    </div>
  );
}

function TickIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
