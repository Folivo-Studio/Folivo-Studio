import type { ProofPage, PageStatus } from "@/lib/types/project";

interface PageFolioProps {
  page: ProofPage;
  roundComplete?: boolean;
  onClick: () => void;
  onDelete?: () => void;
}

function tabColor(status: PageStatus, roundComplete: boolean): string {
  // Completed rounds → everything grey
  if (roundComplete) return "#D1D5DB";
  switch (status) {
    case "approved": return "#7C9E8A"; // sage-600
    case "changes":  return "#C05C35"; // terracotta-600
    case "pending":  return "#C05C35"; // terracotta-600 — active, awaiting review
  }
}

export default function PageFolio({ page, roundComplete = false, onClick, onDelete }: PageFolioProps) {
  const color = tabColor(page.status, roundComplete);
  const tab = color;
  const dot = color;

  return (
    // pt-[10px] reserves space for the tab that sticks up above the card
    <div className="relative block w-full pt-[10px] group">
      {/* Delete button — top-right, above the card */}
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="absolute right-0 top-0 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-grey-300 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-terracotta-600"
          title="Delete file"
        >
          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      )}
      <button onClick={onClick} className="block w-full text-left">
      <div className="relative">
        {/* Folder tab */}
        <div
          className="absolute left-0 top-[-10px] h-[10px] w-[36px] rounded-t-[3px]"
          style={{ backgroundColor: tab }}
        />

        {/* Card body — flat top-left, rounded on other three */}
        <div
          className="relative border border-grey-border bg-white p-3 transition-shadow group-hover:shadow-card"
          style={{
            borderTopLeftRadius: 0,
            borderTopRightRadius: 6,
            borderBottomRightRadius: 6,
            borderBottomLeftRadius: 6,
          }}
        >
          {/* Status dot — top right */}
          <div
            className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full"
            style={{ backgroundColor: dot }}
          />

          {/* Preview placeholder */}
          <div className="mb-2.5 flex h-16 items-center justify-center rounded-[4px] bg-surface">
            {page.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.previewUrl} alt={page.label} className="h-full w-full rounded-[4px] object-cover" />
            ) : (
              <PageIcon />
            )}
          </div>

          {/* File name + type badge */}
          <p className="truncate text-[11px] font-medium text-ink leading-snug">{page.label}</p>
          <p className="mt-0.5 text-[10px] text-grey-400 uppercase tracking-wide">
            {page.mimeType === "application/pdf" ? "PDF" : page.mimeType?.startsWith("image/") ? "Image" : "File"}
          </p>
        </div>
      </div>
      </button>
    </div>
  );
}

function PageIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
