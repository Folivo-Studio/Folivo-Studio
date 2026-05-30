"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { ProjectDetail } from "@/lib/types/project";
import TopBar from "@/app/dashboard/_components/top-bar";
import { badgeClass, badgeLabel } from "@/lib/types/dashboard";
import RoundsTab from "./rounds-tab";
import FilesTab from "./files-tab";
import ActivityTab from "./activity-tab";
import ProjectSidebar from "./project-sidebar";
import { markProjectComplete } from "../actions";

type Tab = "rounds" | "files" | "activity";

interface ProjectShellProps {
  project: ProjectDetail;
  studioName: string;
  userRole: "owner" | "admin" | "member" | null;
  hasNotifications?: boolean;
}

export default function ProjectShell({ project, studioName, userRole, hasNotifications = false }: ProjectShellProps) {
  const [tab, setTab]           = useState<Tab>("rounds");
  const [copied, setCopied]     = useState(false);
  const [showSuccess, setShowSuccess]   = useState(false);
  const [successRound, setSuccessRound] = useState<number | null>(null);
  const [bannerCopied, setBannerCopied] = useState(false);
  const [isCompleting, startCompleteTransition] = useTransition();

  const canManage = userRole === "owner" || userRole === "admin";

  // The round that's eligible for project closure (client fully approved, not yet closed)
  const approvedRound = project.status !== "complete"
    ? project.rounds.find((r) => r.status === "feedback_received" && r.overallDecision === "approved") ?? null
    : null;

  function copyPortalLink() {
    const url = `${window.location.origin}/portal/${project.portalToken}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function copyBannerLink() {
    const url = `${window.location.origin}/portal/${project.portalToken}`;
    navigator.clipboard.writeText(url).then(() => {
      setBannerCopied(true);
      setTimeout(() => setBannerCopied(false), 2000);
    });
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "rounds",   label: "Rounds & Feedback" },
    { key: "files",    label: "Files" },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-xs text-grey-400 hover:text-ink transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Back to Projects
        </Link>

        {showSuccess && (
          <div className="mb-5 flex items-center justify-between gap-4 rounded-[10px] border border-sage-400 bg-sage-50 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polyline points="20 6 9 17 4 12"/></svg>
              <p className="text-sm text-ink">
                <span className="font-medium">Round {successRound} is live on the client portal.</span>
                {" "}Share this link with {project.clientName}:
              </p>
              <span className="truncate text-sm text-sage-700 font-medium">
                {typeof window !== "undefined" ? `${window.location.origin}/portal/${project.portalToken}` : `/portal/${project.portalToken}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={copyBannerLink}
                className="flex items-center gap-1.5 rounded-btn border border-sage-400 bg-white px-3 py-1.5 text-xs font-medium text-sage-700 hover:border-sage-600 hover:bg-sage-50 transition-colors"
              >
                {bannerCopied ? (
                  <>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Copied!
                  </>
                ) : (
                  <>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy Link
                  </>
                )}
              </button>
              <button onClick={() => setShowSuccess(false)} className="text-grey-400 hover:text-ink transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
        )}

        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-xl font-semibold text-ink truncate">{project.name}</h1>
            <span className={`${badgeClass(project.status)} shrink-0`}>{badgeLabel(project.status)}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {canManage && approvedRound && (
              <button
                disabled={isCompleting}
                onClick={() => startCompleteTransition(async () => {
                  await markProjectComplete({ projectId: project.id, roundId: approvedRound.id });
                })}
                className="flex items-center gap-1.5 rounded-btn bg-sage-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sage-700 transition-colors disabled:opacity-50"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                {isCompleting ? "Closing…" : "Mark as Complete"}
              </button>
            )}
            <button onClick={copyPortalLink}
              className="flex items-center gap-1.5 rounded-btn border border-grey-border bg-white px-3 py-1.5 text-xs font-medium text-grey-500 hover:border-sage-400 hover:text-ink transition-colors">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              {copied ? "Copied!" : "Copy Portal Link"}
            </button>
          </div>
        </div>

        <div className="mb-6 flex gap-0 border-b border-grey-divider">
          {tabs.map(({ key, label }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${tab === key ? "border-sage-600 text-sage-900" : "border-transparent text-grey-400 hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-start gap-8">
          <div className="min-w-0 flex-1">
            {tab === "rounds"   && <RoundsTab project={project} userRole={userRole} onRoundSent={(n) => { setSuccessRound(n); setShowSuccess(true); }} />}
            {tab === "files"    && <FilesTab projectId={project.id} projectFiles={project.projectFiles} />}
            {tab === "activity" && <ActivityTab activity={project.activity} />}
          </div>
          <ProjectSidebar project={project} userRole={userRole} />
        </div>
      </main>

    </div>
  );
}
