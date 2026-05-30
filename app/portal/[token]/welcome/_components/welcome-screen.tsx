"use client";

import { useRouter } from "next/navigation";
import PortalHeader from "../../_components/portal-header";

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  brandColor: string;
}

interface WelcomeScreenProps {
  token: string;
  studio: Studio;
}

const HOW_IT_WORKS = [
  {
    step: 1,
    title: "Your Studio Shares a Proof",
    description: "Each round of work is uploaded here for you to review.",
  },
  {
    step: 2,
    title: "You Review Page by Page",
    description: "Go through each page and leave your feedback directly on the proof.",
  },
  {
    step: 3,
    title: "Your Feedback Goes Straight to the Studio",
    description: "Once submitted, your studio receives it instantly and gets to work.",
  },
];

export default function WelcomeScreen({ token, studio }: WelcomeScreenProps) {
  const router = useRouter();

  function goToPortal() {
    // Mark as seen so this screen is never shown again
    try {
      localStorage.setItem("folivo_portal_welcomed", "1");
    } catch {}
    router.push(`/portal/${token}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      {/* Main content */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          {/* Large logo mark */}
          <div className="mb-8 flex justify-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-[16px] text-3xl font-bold text-white shadow-card"
              style={{ backgroundColor: studio.brandColor }}
            >
              {studio.logoInitial}
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8 text-center">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-grey-400">
              A message from {studio.name}
            </p>
            <h1 className="mb-3 text-2xl font-semibold text-ink">
              Welcome to Your Private Studio Portal.
            </h1>
            <p className="text-sm leading-relaxed text-grey-500">
              {studio.name} has set up this space especially for you. It's where
              you'll review proofs, leave feedback, and track the progress of your
              project — all in one place.
            </p>
          </div>

          {/* How it works card */}
          <div className="mb-8 rounded-card border border-grey-border bg-white p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-grey-400">
              Here's How It Works
            </p>
            <div className="flex flex-col gap-4">
              {HOW_IT_WORKS.map(({ step, title, description }) => (
                <div key={step} className="flex gap-3">
                  <div
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                    style={{ backgroundColor: studio.brandColor }}
                  >
                    {step}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">{title}</p>
                    <p className="mt-0.5 text-[12px] text-grey-400">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={goToPortal}
              className="w-full rounded-btn bg-ink py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Go to My Portal →
            </button>
            <p className="text-center text-[11px] text-grey-400">
              This message won't appear again — your portal is always at this link.
            </p>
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
