import { format } from "date-fns";
import PortalHeader from "./portal-header";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
  accountEmail: string;
}

interface CompleteStateProps {
  studio: Studio;
  clientFirstName: string;
  projectName: string;
  completedAt?: string | null;
}

export default function CompleteState({
  studio,
  clientFirstName,
  projectName,
  completedAt,
}: CompleteStateProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">

          {/* Icon */}
          <div className="mb-8 flex justify-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: `${studio.brandColor}18` }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={studio.brandColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="8 12 11 15 16 9" />
              </svg>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8 text-center">
            <h1 className="mb-2 text-2xl font-semibold text-ink">
              Project Complete
            </h1>
            <p className="text-sm leading-relaxed text-grey-500">
              Thank you, {clientFirstName}. <span className="font-medium text-ink">{projectName}</span> has been
              marked as complete by {studio.name}.
              {" "}A team member will be in touch with you directly to discuss next steps.
            </p>
            {completedAt && (
              <p className="mt-3 text-[11px] text-grey-400">
                Completed {format(new Date(completedAt), "d MMMM yyyy")}
              </p>
            )}
          </div>

          {/* Status card */}
          <div className="mb-6 rounded-card border border-grey-border bg-white p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-grey-400">
              What This Means
            </p>
            <div className="flex flex-col gap-3.5">
              <StatusRow
                icon={<TeamIcon color={studio.brandColor} />}
                text={`${studio.name} will reach out to you directly to confirm next steps and share any final deliverables.`}
              />
              <StatusRow
                icon={<LockIcon color={studio.brandColor} />}
                text="No further changes can be made through this portal. Reach out to your studio directly if you have questions."
              />
              <StatusRow
                icon={<ArchiveIcon color={studio.brandColor} />}
                text="This portal will remain accessible for your records."
              />
            </div>
          </div>

          {/* Journey dots — all lit */}
          <div className="flex items-center justify-center gap-0">
            {["In Preparation", "Ready to Review", "Your Feedback", "Complete"].map((label, i) => (
              <div key={label} className="flex items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: studio.brandColor,
                      boxShadow: i === 3 ? `0 0 0 3px ${studio.brandColor}30` : "none",
                    }}
                  />
                  <p
                    className="w-16 text-center text-[9px] font-medium leading-tight"
                    style={{ color: i === 3 ? studio.brandColor : `${studio.brandColor}99` }}
                  >
                    {label}
                  </p>
                </div>
                {i < 3 && (
                  <div
                    className="mb-3.5 mx-2 h-px w-10"
                    style={{ backgroundColor: studio.brandColor }}
                  />
                )}
              </div>
            ))}
          </div>

        </div>
      </main>

      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}

function StatusRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p className="text-sm leading-relaxed text-grey-500">{text}</p>
    </div>
  );
}

function TeamIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.7 }}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function LockIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.7 }}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function ArchiveIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.7 }}>
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  );
}
