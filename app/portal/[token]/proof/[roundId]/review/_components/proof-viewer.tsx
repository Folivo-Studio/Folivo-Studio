interface ProofViewerProps {
  page: { id: string; label: string; pageNumber: number; imageUrl: string | null };
  fileUrl: string;
  mimeType: string;
  clientFullName: string;
  brandColor: string;
}

export default function ProofViewer({ page, fileUrl, mimeType, clientFullName, brandColor }: ProofViewerProps) {
  const isImage = mimeType.startsWith("image/");
  const displayUrl = page.imageUrl ?? fileUrl;

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-auto bg-grey-light/40 p-8">
      <div className="relative w-full max-w-2xl shadow-modal">
        {isImage ? (
          /* Image files — show directly */
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayUrl}
              alt={page.label}
              className="w-full rounded-[4px] object-contain"
            />
            {/* Watermark overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-[4px]">
              <p
                className="select-none whitespace-nowrap text-[13px] font-semibold uppercase tracking-widest"
                style={{ color: brandColor, opacity: 0.1, transform: "rotate(-35deg)" }}
              >
                FOR REVIEW — {clientFullName.toUpperCase()}
              </p>
            </div>
          </div>
        ) : (
          /* PDF files — embed directly in browser */
          <div className="relative w-full" style={{ aspectRatio: "1 / 1.414" }}>
            <iframe
              src={`${fileUrl}#toolbar=0&navpanes=0`}
              className="h-full w-full rounded-[4px] border-0"
              title={page.label}
            />
            {/* Watermark overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-[4px]">
              <p
                className="select-none whitespace-nowrap text-[13px] font-semibold uppercase tracking-widest"
                style={{ color: brandColor, opacity: 0.08, transform: "rotate(-35deg)" }}
              >
                FOR REVIEW — {clientFullName.toUpperCase()}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Single-page label pill — hidden for multi-page files (reviewer shows its own) */}
    </div>
  );
}
