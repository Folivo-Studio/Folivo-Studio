import PortalHeader from "./portal-header";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
  accountEmail: string;
}

interface FrozenStateProps {
  studio: Studio;
  clientFirstName: string;
  projectName: string;
}

export default function FrozenState({ studio, clientFirstName, projectName }: FrozenStateProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md text-center">

          {/* Icon */}
          <div className="mb-8 flex justify-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: `${studio.brandColor}15` }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={studio.brandColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v6m0 8v6M4.93 4.93l4.24 4.24m5.66 5.66 4.24 4.24M2 12h6m8 0h6M4.93 19.07l4.24-4.24m5.66-5.66 4.24-4.24"/>
              </svg>
            </div>
          </div>

          {/* Text */}
          <h1 className="mb-3 text-2xl font-semibold text-ink">
            Project Paused
          </h1>
          <p className="mb-2 text-sm leading-relaxed text-grey-500">
            Hi {clientFirstName}, <span className="font-medium text-ink">{projectName}</span> has been
            temporarily paused by {studio.name}.
          </p>
          <p className="mb-8 text-sm text-grey-400">
            This portal will become active again once the project is resumed.
            If you have any questions, get in touch using the <span className="font-medium text-ink">Need help?</span> button above.
          </p>

          {/* Status card */}
          <div className="rounded-card border border-grey-border bg-white px-6 py-5 text-left">
            <div className="flex items-start gap-3">
              <div
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${studio.brandColor}15` }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={studio.brandColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              <div>
                <p className="mb-0.5 text-sm font-medium text-ink">Your feedback is safe</p>
                <p className="text-[12px] leading-relaxed text-grey-400">
                  Any feedback you&rsquo;ve already submitted has been saved and can be
                  viewed by {studio.name}.
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}
