import React from "react";
import { format } from "date-fns";
import PortalHeader from "../../../../_components/portal-header";
import Link from "next/link";

interface SubmissionData {
  studio: {
    name: string;
    tagline: string;
    logoInitial: string;
    logoUrl?: string | null;
    brandColor: string;
    accountEmail: string;
  };
  client: { firstName: string };
  project: {
    name: string;
    currentRound: number;
    maxRounds: number | null;
  };
  submittedAt: string;
  pages: {
    id: string;
    label: string;
    pageNumber: number;
    choice: "approved" | "changes";
    note: string;
  }[];
}

interface SubmittedScreenProps {
  token: string;
  roundId: string;
  data: SubmissionData;
}

export default function SubmittedScreen({ token, roundId, data }: SubmittedScreenProps) {
  const { studio, client, project, submittedAt, pages } = data;

  const allApproved = pages.length > 0 && pages.every((p) => p.choice === "approved");

  const roundLabel = project.maxRounds
    ? `Round ${project.currentRound} of ${project.maxRounds}`
    : `Round ${project.currentRound}`;

  const JOURNEY = ["In Preparation", "Ready to Review", "Your Feedback", "Complete"];
  // If all approved the project is done — light up "Complete"; otherwise "Your Feedback"
  const currentDot = allApproved ? 3 : 2;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <PortalHeader studio={studio} />

      <main className="flex flex-1 flex-col items-center px-6 py-12">
        <div className="w-full max-w-lg">

          {/* Confirmation icon + heading */}
          <div className="mb-8 flex flex-col items-center text-center">
            <div
              className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: `${studio.brandColor}20` }}
            >
              {allApproved ? (
                <ConfirmIcon color={studio.brandColor} />
              ) : (
                <FeedbackIcon color={studio.brandColor} />
              )}
            </div>

            {allApproved ? (
              <>
                <h1 className="mb-2 text-2xl font-semibold text-ink">Project Approved</h1>
                <p className="text-sm leading-relaxed text-grey-500">
                  Thank you, {client.firstName}. You&rsquo;ve approved all files.
                  A member of the {studio.name} team will be in touch with you shortly.
                </p>
              </>
            ) : (
              <>
                <h1 className="mb-2 text-2xl font-semibold text-ink">Feedback Submitted</h1>
                <p className="text-sm leading-relaxed text-grey-500">
                  Thank you, {client.firstName}. {studio.name} has received your feedback
                  and will be in touch once the next round is ready.
                </p>
              </>
            )}
          </div>

          {/* Submitted feedback */}
          <div className="mb-6 rounded-card border border-grey-border bg-white overflow-hidden">
            {/* Card header */}
            <div className="flex items-center justify-between border-b border-grey-divider px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-ink">{project.name}</p>
                <p className="text-[11px] text-grey-400">{roundLabel}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <LockIcon />
                <span className="text-[11px] font-medium text-grey-400">Locked</span>
              </div>
            </div>

            {/* Timestamp */}
            <div className="border-b border-grey-divider px-5 py-2.5">
              <p className="text-[11px] text-grey-400" suppressHydrationWarning>
                Submitted {format(new Date(submittedAt), "d MMM yyyy 'at' h:mm a")}
              </p>
            </div>

            {/* Per-page feedback */}
            <div className="divide-y divide-grey-divider">
              {pages.map((page) => (
                <div key={page.id} className="px-5 py-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-grey-400">
                      {page.label}
                    </p>
                    <span
                      className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${
                        page.choice === "approved"
                          ? "bg-sage-50 text-sage-900"
                          : "bg-terracotta-100 text-terracotta-900"
                      }`}
                    >
                      {page.choice === "approved" ? "Approved" : "Changes Needed"}
                    </span>
                  </div>
                  {page.note ? (
                    <p className="text-sm leading-relaxed text-grey-500">{page.note}</p>
                  ) : (
                    <p className="text-sm italic text-grey-300">No additional notes.</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* View proof link */}
          <div className="mb-4 text-center">
            <Link
              href={`/portal/${token}/proof/${roundId}/review`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-grey-400 hover:text-ink transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              View proof
            </Link>
          </div>

          {/* What happens next */}
          <div className="mb-8 rounded-card border border-grey-border bg-white p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-grey-400">
              What Happens Next
            </p>
            <div className="flex flex-col gap-3.5">
              {allApproved ? (
                <>
                  <WhatNextRow
                    icon={<TeamIcon />}
                    text={`A member of the ${studio.name} team will reach out to you shortly to discuss next steps.`}
                  />
                  <WhatNextRow
                    icon={<LinkIcon2 />}
                    text="This portal link stays the same — bookmark it for easy reference."
                  />
                </>
              ) : (
                <>
                  <WhatNextRow
                    icon={<InboxIcon />}
                    text={`${studio.name} will review your feedback and prepare the next round.`}
                  />
                  <WhatNextRow
                    icon={<MailIcon />}
                    text="You'll receive an email when your next proof is ready to review."
                  />
                  <WhatNextRow
                    icon={<LinkIcon2 />}
                    text="This portal link stays the same — bookmark it for easy access."
                  />
                </>
              )}
            </div>
          </div>

          {/* Round progress dots */}
          <div className="mb-8 flex items-center justify-center gap-0">
            {JOURNEY.map((label, i) => {
              const done   = i < currentDot;
              const active = i === currentDot;
              return (
                <div key={label} className="flex items-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: active
                          ? studio.brandColor
                          : done
                          ? `${studio.brandColor}60`
                          : "#E8EAED",
                        boxShadow: active ? `0 0 0 3px ${studio.brandColor}30` : "none",
                      }}
                    />
                    <p
                      className="w-16 text-center text-[9px] font-medium leading-tight"
                      style={{
                        color: active
                          ? studio.brandColor
                          : done
                          ? `${studio.brandColor}80`
                          : "#9CA3AF",
                      }}
                    >
                      {label}
                    </p>
                  </div>
                  {i < JOURNEY.length - 1 && (
                    <div
                      className="mb-3.5 mx-2 h-px w-10"
                      style={{ backgroundColor: done ? `${studio.brandColor}60` : "#E8EAED" }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Back to portal */}
          <div className="text-center">
            <Link
              href={`/portal/${token}`}
              className="text-sm font-medium text-grey-400 hover:text-ink transition-colors"
            >
              ← Back to Your Portal
            </Link>
          </div>

        </div>
      </main>

      <footer className="py-5 text-center">
        <p className="text-[11px] text-grey-300">Powered by Folivo.</p>
      </footer>
    </div>
  );
}

function WhatNextRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-grey-400">{icon}</span>
      <p className="text-sm leading-relaxed text-grey-500">{text}</p>
    </div>
  );
}

function InboxIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

function LinkIcon2() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function FeedbackIcon({ color }: { color: string }) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function TeamIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ConfirmIcon({ color }: { color: string }) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="8 12 11 15 16 9" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
