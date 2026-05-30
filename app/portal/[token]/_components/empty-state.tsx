import { format } from "date-fns";
import PortalHeader from "./portal-header";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
}

interface ProjectOverviewFile {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  uploadedAt: string;
}

interface EmptyStateProps {
  token: string;
  studio: Studio;
  clientFirstName: string;
  projectOverviewFiles: ProjectOverviewFile[];
}

const WHAT_TO_EXPECT = [
  {
    icon: <BellIcon />,
    title: "We'll Notify You When Your Proof Is Ready",
    description: "You'll receive an email as soon as your studio has uploaded something for you to review.",
  },
  {
    icon: <PageIcon />,
    title: "Review Each Page at Your Own Pace",
    description: "Go through the proof page by page and leave comments directly on the work.",
  },
  {
    icon: <SendIcon />,
    title: "Your Feedback Goes Straight to the Studio",
    description: "Once you submit, your studio receives your notes instantly and gets started.",
  },
];

// Journey step labels
const JOURNEY = [
  "In Preparation",
  "Ready to Review",
  "Your Feedback",
  "Complete",
];

export default function EmptyState({ studio, clientFirstName, projectOverviewFiles }: EmptyStateProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">

          {/* Empty folio illustration */}
          <div className="mb-8 flex justify-center">
            <FolioIllustration brandColor={studio.brandColor} />
          </div>

          {/* Personalised heading */}
          <div className="mb-6 text-center">
            <h1 className="mb-2 text-2xl font-semibold text-ink">
              Welcome, {clientFirstName}.
            </h1>
            <p className="text-sm leading-relaxed text-grey-500">
              {studio.name} is preparing your proof. There's nothing to do right
              now — we'll let you know as soon as it's ready for you to review.
            </p>
          </div>

          {/* Journey dots */}
          <div className="mb-8 flex items-center justify-center gap-0">
            {JOURNEY.map((label, i) => {
              const active = i === 0;
              const done = false;
              return (
                <div key={label} className="flex items-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className="h-2.5 w-2.5 rounded-full transition-all"
                      style={{
                        backgroundColor: done || active ? studio.brandColor : "#E8EAED",
                        boxShadow: active ? `0 0 0 3px ${studio.brandColor}30` : "none",
                      }}
                    />
                    <p className="w-16 text-center text-[9px] font-medium leading-tight"
                      style={{ color: active ? studio.brandColor : "#9CA3AF" }}>
                      {label}
                    </p>
                  </div>
                  {i < JOURNEY.length - 1 && (
                    <div className="mb-3.5 mx-2 h-px w-10 bg-grey-divider" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Project Overview files (if any) */}
          {projectOverviewFiles.length > 0 && (
            <div className="mb-6">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-grey-400">
                Project Overview
              </p>
              <div className="flex flex-col gap-2">
                {projectOverviewFiles.map((file) => (
                  <a
                    key={file.id}
                    href={file.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-card border border-grey-border bg-white px-4 py-3 hover:border-grey-400 hover:shadow-card transition-all"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] text-[10px] font-bold"
                      style={{
                        backgroundColor: file.mimeType === "application/pdf" ? "#FDF0EC" : "#EEF5F1",
                        color: file.mimeType === "application/pdf" ? "#9A3412" : "#4A7C62",
                      }}
                    >
                      {file.mimeType === "application/pdf" ? "PDF" : "IMG"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{file.fileName}</p>
                      <p className="text-[10px] text-grey-400">
                        {file.fileSizeBytes ? `${(file.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB · ` : ""}
                        Added {format(new Date(file.uploadedAt), "d MMM yyyy")}
                      </p>
                    </div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* What to expect card */}
          <div className="rounded-card border border-grey-border bg-white p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-grey-400">
              What to Expect
            </p>
            <div className="flex flex-col divide-y divide-grey-divider">
              {WHAT_TO_EXPECT.map(({ icon, title, description }) => (
                <div key={title} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="mt-0.5 shrink-0 text-grey-400">{icon}</span>
                  <div>
                    <p className="text-sm font-medium text-ink">{title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-grey-400">{description}</p>
                  </div>
                </div>
              ))}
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

function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function PageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function FolioIllustration({ brandColor }: { brandColor: string }) {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
      {/* Folder body */}
      <rect x="8" y="28" width="80" height="56" rx="6" fill="white" stroke="#E5E7EB" strokeWidth="1.5" />
      {/* Folder tab */}
      <rect x="8" y="20" width="28" height="12" rx="4" fill={brandColor} opacity="0.2" />
      <rect x="8" y="28" width="28" height="4" fill={brandColor} opacity="0.2" />
      {/* Page lines */}
      <rect x="20" y="46" width="40" height="3" rx="1.5" fill="#E8EAED" />
      <rect x="20" y="54" width="32" height="3" rx="1.5" fill="#E8EAED" />
      <rect x="20" y="62" width="36" height="3" rx="1.5" fill="#E8EAED" />
      {/* Waiting dots */}
      <circle cx="38" cy="74" r="3" fill={brandColor} opacity="0.3" />
      <circle cx="48" cy="74" r="3" fill={brandColor} opacity="0.6" />
      <circle cx="58" cy="74" r="3" fill={brandColor} opacity="0.9" />
    </svg>
  );
}
