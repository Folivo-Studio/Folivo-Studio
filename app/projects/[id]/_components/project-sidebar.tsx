"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format, differenceInDays } from "date-fns";
import type { ProjectDetail } from "@/lib/types/project";
import { deleteProject, freezeProject, unfreezeProject, addProjectCollaborator, removeProjectCollaborator, assignMember, unassignMember, updateProjectDeadline, updateProjectMaxRounds } from "../actions";

interface ProjectSidebarProps {
  project: ProjectDetail;
  userRole: "owner" | "admin" | "member" | null;
}

export default function ProjectSidebar({ project, userRole }: ProjectSidebarProps) {
  const router = useRouter();
  const [addingCollaborator, setAddingCollaborator] = useState(false);
  const [collabEmail, setCollabEmail] = useState("");
  const [grantAllRounds, setGrantAllRounds] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [isInviting, startInviteTransition] = useTransition();
  const [showAssignMenu, setShowAssignMenu] = useState(false);
  const [isAssigning, startAssignTransition] = useTransition();

  const assignedIds = new Set(project.assignedMembers.map((m) => m.userId));
  const unassignedMembers = project.studioMembers.filter((m) => !assignedIds.has(m.userId));
  const [copied, setCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showFreezeConfirm, setShowFreezeConfirm] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isFreezing, startFreezeTransition] = useTransition();
  const isFrozen = project.status === "frozen";
  const canManage = userRole === "owner" || userRole === "admin";

  // Deadline editing
  const [editingDeadline, setEditingDeadline] = useState(false);
  const [deadlineInput, setDeadlineInput] = useState(
    project.deadline ? format(new Date(project.deadline), "yyyy-MM-dd") : ""
  );
  const [isSavingDeadline, startDeadlineTransition] = useTransition();

  // Rounds editing
  const [editingRounds, setEditingRounds] = useState(false);
  const [roundsInput, setRoundsInput] = useState(project.maxRounds?.toString() ?? "");
  const [roundsUnlimited, setRoundsUnlimited] = useState(project.maxRounds === null);
  const [roundsError, setRoundsError] = useState<string | null>(null);
  const [isSavingRounds, startRoundsTransition] = useTransition();

  const deadlineDays = project.deadline
    ? differenceInDays(new Date(project.deadline), new Date())
    : null;
  const deadlineUrgent = deadlineDays !== null && deadlineDays <= 3;

  const [copiedCollab, setCopiedCollab] = useState(false);

  function copyLink() {
    const url = `${window.location.origin}/portal/${project.portalToken}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <aside className="w-[240px] shrink-0 flex flex-col gap-4">
      {/* Client */}
      <SidebarCard>
        <SectionLabel>Client</SectionLabel>
        <div className="mt-2.5 flex items-center gap-2.5">
          <Avatar name={project.clientName} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{project.clientName}</p>
            <p className="truncate text-[11px] text-grey-400">{project.clientEmail}</p>
          </div>
        </div>
      </SidebarCard>

      {/* Portal link */}
      <SidebarCard>
        <SectionLabel>Portal Link</SectionLabel>
        <div className="mt-2 flex items-center gap-1.5 rounded-[6px] border border-grey-border bg-surface px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-[11px] text-grey-500">
            {typeof window !== "undefined"
              ? `${window.location.origin}/portal/${project.portalToken}`
              : `/portal/${project.portalToken}`}
          </span>
          <button
            onClick={copyLink}
            title="Copy portal link"
            className="shrink-0 rounded p-0.5 text-grey-400 hover:text-sage-600 transition-colors"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </button>
        </div>
      </SidebarCard>

      {/* Collaborator view link */}
      {canManage && (
        <SidebarCard>
          <SectionLabel>Collaborator View Link</SectionLabel>
          <p className="mt-1 mb-2 text-[11px] text-grey-400">Share this read-only link with collaborators.</p>
          <div className="flex items-center gap-1.5 rounded-[6px] border border-grey-border bg-surface px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-[11px] text-grey-500">
              {typeof window !== "undefined"
                ? `${window.location.origin}/portal/${project.collaboratorToken}`
                : `/portal/${project.collaboratorToken}`}
            </span>
            <button
              onClick={() => {
                const url = `${window.location.origin}/portal/${project.collaboratorToken}`;
                navigator.clipboard.writeText(url).then(() => {
                  setCopiedCollab(true);
                  setTimeout(() => setCopiedCollab(false), 2000);
                });
              }}
              title="Copy collaborator link"
              className="shrink-0 rounded p-0.5 text-grey-400 hover:text-sage-600 transition-colors"
            >
              {copiedCollab ? <CheckIcon /> : <CopyIcon />}
            </button>
          </div>
        </SidebarCard>
      )}

      {/* Collaborators */}
      <SidebarCard>
        <SectionLabel>Collaborators</SectionLabel>
        <div className="mt-2.5 flex flex-col gap-2">
          {project.collaborators.map((c) => (
            <div key={c.id} className="flex items-center gap-2 group">
              <Avatar name={c.name} small />
              <p className="truncate text-[12px] text-ink flex-1">{c.name}</p>
              {canManage && (
                <button
                  onClick={() => startInviteTransition(async () => {
                    await removeProjectCollaborator({ projectId: project.id, userId: c.id });
                  })}
                  className="shrink-0 text-grey-300 hover:text-terracotta-600 transition-colors opacity-0 group-hover:opacity-100"
                  title="Remove collaborator"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>

        {addingCollaborator ? (
          <div className="mt-3">
            <input
              autoFocus
              type="email"
              value={collabEmail}
              onChange={(e) => { setCollabEmail(e.target.value); setCollabError(null); }}
              placeholder="Email address"
              className="w-full rounded-[6px] border border-grey-border px-3 py-1.5 text-xs focus:border-sage-400 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setAddingCollaborator(false);
                  setCollabEmail("");
                  setCollabError(null);
                  setGrantAllRounds(false);
                }
              }}
            />
            {collabError && (
              <p className="mt-1 text-[10px] text-terracotta-600">{collabError}</p>
            )}
            <div className="mt-2 flex gap-1.5">
              <button
                onClick={() => {
                  setAddingCollaborator(false);
                  setCollabEmail("");
                  setCollabError(null);
                  setGrantAllRounds(false);
                }}
                className="flex-1 rounded-[6px] border border-grey-border py-1 text-[11px] text-grey-500 hover:bg-grey-light transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={isInviting || !collabEmail.trim()}
                onClick={() => {
                  startInviteTransition(async () => {
                    const result = await addProjectCollaborator({
                      projectId: project.id,
                      email: collabEmail,
                      grantAllRounds,
                    });
                    if (result.alreadyExists) {
                      setCollabError("Already a collaborator.");
                    } else {
                      setAddingCollaborator(false);
                      setCollabEmail("");
                      setCollabError(null);
                      setGrantAllRounds(false);
                    }
                  });
                }}
                className="flex-1 rounded-[6px] bg-ink py-1 text-[11px] text-white hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {isInviting ? "Adding…" : "Add"}
              </button>
            </div>
            <button
              onClick={() => setGrantAllRounds((v) => !v)}
              className={`mt-2 text-[10px] transition-colors ${grantAllRounds ? "font-medium text-sage-700" : "text-grey-400 hover:text-ink"}`}
            >
              {grantAllRounds ? "✓ Access to all rounds" : "Grant Access to Previous Rounds"}
            </button>
          </div>
        ) : (
          canManage && (
            <button
              onClick={() => setAddingCollaborator(true)}
              className="mt-2.5 flex items-center gap-1.5 text-[11px] text-grey-400 hover:text-ink transition-colors"
            >
              <PlusCircleIcon />
              Add Collaborator
            </button>
          )
        )}
      </SidebarCard>

      {/* Team */}
      <SidebarCard>
        <SectionLabel>Team</SectionLabel>
        <div className="mt-2.5 flex flex-col gap-2">
          {project.assignedMembers.length === 0 && (
            <p className="text-[11px] text-grey-400 italic">No members assigned</p>
          )}
          {project.assignedMembers.map((m) => (
            <div key={m.userId} className="flex items-center gap-2 group">
              <Avatar name={m.name ?? m.email} small />
              <p className="truncate text-[12px] text-ink flex-1">{m.name ?? m.email}</p>
              {canManage && (
                <button
                  onClick={() => startAssignTransition(async () => {
                    await unassignMember({ projectId: project.id, userId: m.userId });
                  })}
                  className="shrink-0 text-grey-300 hover:text-terracotta-600 transition-colors opacity-0 group-hover:opacity-100"
                  title="Unassign member"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>

        {canManage && unassignedMembers.length > 0 && (
          <div className="relative mt-2.5">
            {showAssignMenu ? (
              <div className="flex flex-col gap-1">
                {unassignedMembers.map((m) => (
                  <button
                    key={m.userId}
                    disabled={isAssigning}
                    onClick={() => {
                      startAssignTransition(async () => {
                        await assignMember({ projectId: project.id, userId: m.userId });
                        setShowAssignMenu(false);
                      });
                    }}
                    className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-[12px] text-ink hover:bg-grey-light transition-colors disabled:opacity-40"
                  >
                    <Avatar name={m.name ?? m.email} small />
                    <span className="truncate">{m.name ?? m.email}</span>
                  </button>
                ))}
                <button
                  onClick={() => setShowAssignMenu(false)}
                  className="mt-0.5 text-[11px] text-grey-400 hover:text-ink transition-colors text-left"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAssignMenu(true)}
                className="flex items-center gap-1.5 text-[11px] text-grey-400 hover:text-ink transition-colors"
              >
                <PlusCircleIcon />
                Assign Member
              </button>
            )}
          </div>
        )}
      </SidebarCard>

      {/* Deadline */}
      <SidebarCard>
        <div className="flex items-center justify-between">
          <SectionLabel>Deadline</SectionLabel>
          {canManage && !editingDeadline && (
            <button
              onClick={() => setEditingDeadline(true)}
              className="text-grey-300 hover:text-sage-600 transition-colors"
              title="Edit deadline"
            >
              <PencilIcon />
            </button>
          )}
        </div>

        {editingDeadline ? (
          <div className="mt-2 flex flex-col gap-2">
            <input
              type="date"
              value={deadlineInput}
              onChange={(e) => setDeadlineInput(e.target.value)}
              className="w-full rounded-[6px] border border-grey-border px-2.5 py-1.5 text-xs text-ink focus:border-sage-400 focus:outline-none"
            />
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  startDeadlineTransition(async () => {
                    await updateProjectDeadline({
                      projectId: project.id,
                      deadline: deadlineInput || null,
                    });
                    setEditingDeadline(false);
                  });
                }}
                disabled={isSavingDeadline}
                className="flex-1 rounded-[6px] bg-ink py-1 text-[11px] font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSavingDeadline ? "Saving…" : "Save"}
              </button>
              {deadlineInput && (
                <button
                  onClick={() => {
                    startDeadlineTransition(async () => {
                      await updateProjectDeadline({ projectId: project.id, deadline: null });
                      setDeadlineInput("");
                      setEditingDeadline(false);
                    });
                  }}
                  disabled={isSavingDeadline}
                  className="flex-1 rounded-[6px] border border-grey-border py-1 text-[11px] text-terracotta-600 hover:bg-terracotta-50 transition-colors disabled:opacity-50"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setEditingDeadline(false)}
                className="flex-1 rounded-[6px] border border-grey-border py-1 text-[11px] text-grey-500 hover:bg-grey-light transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : project.deadline ? (
          <div className="mt-1.5">
            <p className={`text-sm font-medium ${deadlineUrgent ? "text-terracotta-600" : "text-ink"}`}>
              {format(new Date(project.deadline), "d MMM yyyy")}
            </p>
            {deadlineUrgent && deadlineDays !== null && (
              <p className="mt-0.5 text-[11px] text-terracotta-600">
                {deadlineDays <= 0
                  ? "Overdue"
                  : `${deadlineDays} day${deadlineDays === 1 ? "" : "s"} left`}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-1.5 text-sm text-grey-300 italic">
            {canManage ? "No deadline set" : "No deadline set"}
          </p>
        )}
      </SidebarCard>

      {/* Round meter */}
      <SidebarCard>
        <div className="flex items-center justify-between">
          <SectionLabel>Rounds</SectionLabel>
          {canManage && !editingRounds && (
            <button
              onClick={() => {
                setRoundsInput(project.maxRounds?.toString() ?? "");
                setRoundsUnlimited(project.maxRounds === null);
                setRoundsError(null);
                setEditingRounds(true);
              }}
              className="text-grey-300 hover:text-sage-600 transition-colors"
              title="Edit rounds"
            >
              <PencilIcon />
            </button>
          )}
        </div>

        {editingRounds ? (
          <div className="mt-2 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={project.currentRound}
                value={roundsUnlimited ? "" : roundsInput}
                onChange={(e) => { setRoundsInput(e.target.value); setRoundsError(null); }}
                disabled={roundsUnlimited}
                placeholder="e.g. 3"
                className="w-full rounded-[6px] border border-grey-border px-2.5 py-1.5 text-xs text-ink focus:border-sage-400 focus:outline-none disabled:bg-grey-light disabled:text-grey-300"
              />
            </div>
            <button
              onClick={() => setRoundsUnlimited((v) => !v)}
              className={`text-left text-[11px] transition-colors ${roundsUnlimited ? "font-medium text-sage-700" : "text-grey-400 hover:text-ink"}`}
            >
              {roundsUnlimited ? "✓ Unlimited rounds" : "Set as unlimited"}
            </button>
            {roundsError && <p className="text-[11px] text-terracotta-600">{roundsError}</p>}
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  const max = roundsUnlimited ? null : parseInt(roundsInput, 10);
                  if (!roundsUnlimited && (isNaN(max!) || max! < project.currentRound)) {
                    setRoundsError(`Must be at least ${project.currentRound}`);
                    return;
                  }
                  startRoundsTransition(async () => {
                    try {
                      await updateProjectMaxRounds({ projectId: project.id, maxRounds: max });
                      setEditingRounds(false);
                    } catch (e) {
                      setRoundsError(e instanceof Error ? e.message : "Failed to save");
                    }
                  });
                }}
                disabled={isSavingRounds}
                className="flex-1 rounded-[6px] bg-ink py-1 text-[11px] font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSavingRounds ? "Saving…" : "Save"}
              </button>
              <button
                onClick={() => setEditingRounds(false)}
                className="flex-1 rounded-[6px] border border-grey-border py-1 text-[11px] text-grey-500 hover:bg-grey-light transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {project.maxRounds
                ? Array.from({ length: project.maxRounds }, (_, i) => {
                    const n = i + 1;
                    const done    = n < project.currentRound;
                    const current = n === project.currentRound;
                    return (
                      <div
                        key={n}
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: done || current ? "#6B9080" : "#E8EAED",
                        }}
                        title={`Round ${n}`}
                      />
                    );
                  })
                : Array.from({ length: project.currentRound }, (_, i) => (
                    <div key={i} className="h-2.5 w-2.5 rounded-full bg-sage-600" />
                  ))}
            </div>
            <p className="mt-1.5 text-[11px] text-grey-400">
              {project.maxRounds
                ? `Round ${project.currentRound} of ${project.maxRounds}`
                : `Round ${project.currentRound} · Unlimited`}
            </p>
          </>
        )}
      </SidebarCard>

      {/* Recent activity */}
      <SidebarCard>
        <SectionLabel>Recent Activity</SectionLabel>
        <div className="mt-2.5 flex flex-col gap-3">
          {project.activity.slice(0, 4).map((entry) => (
            <div key={entry.id}>
              <p className="text-[11px] leading-snug text-ink">{entry.text}</p>
              <p className="mt-0.5 text-[10px] text-grey-400">
                {format(new Date(entry.timestamp), "d MMM yyyy")}
              </p>
            </div>
          ))}
        </div>
      </SidebarCard>

      {/* Danger zone — owner/admin only */}
      {canManage && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => isFrozen
              ? startFreezeTransition(async () => { await unfreezeProject({ projectId: project.id }); })
              : setShowFreezeConfirm(true)
            }
            disabled={isFreezing}
            className={`w-full rounded-btn border py-2 text-xs font-medium transition-colors disabled:opacity-50 ${
              isFrozen
                ? "border-sage-400 bg-sage-50 text-sage-700 hover:bg-sage-100"
                : "border-terracotta-400 bg-white text-terracotta-600 hover:bg-terracotta-50"
            }`}
          >
            {isFreezing ? "…" : isFrozen ? "Unfreeze Project" : "Freeze Project"}
          </button>
          {project.status !== "complete" && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full rounded-btn border border-grey-border bg-white py-2 text-xs font-medium text-grey-400 hover:border-terracotta-400 hover:text-terracotta-600 transition-colors"
            >
              Delete Project
            </button>
          )}
        </div>
      )}

      {/* Freeze confirmation modal */}
      {showFreezeConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
          <div className="w-full max-w-sm rounded-card bg-white p-6 shadow-modal">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-terracotta-50">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C05C35" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v6m0 8v6M4.93 4.93l4.24 4.24m5.66 5.66 4.24 4.24M2 12h6m8 0h6M4.93 19.07l4.24-4.24m5.66-5.66 4.24-4.24"/>
              </svg>
            </div>
            <h2 className="mb-2 text-base font-semibold text-ink">Freeze Project?</h2>
            <p className="mb-1 text-sm leading-relaxed text-grey-500">
              The client portal will be locked — <span className="font-medium text-ink">{project.clientName}</span> will see a
              paused screen and won't be able to submit feedback until you unfreeze it.
            </p>
            <p className="mb-6 text-sm text-grey-400">You can unfreeze at any time.</p>
            <div className="flex flex-col gap-2">
              <button
                disabled={isFreezing}
                onClick={() => {
                  setShowFreezeConfirm(false);
                  startFreezeTransition(async () => {
                    await freezeProject({ projectId: project.id });
                  });
                }}
                className="w-full rounded-btn bg-terracotta-600 py-2.5 text-sm font-medium text-white hover:bg-terracotta-700 transition-colors disabled:opacity-50"
              >
                {isFreezing ? "Freezing…" : "Yes, Freeze Project"}
              </button>
              <button
                onClick={() => setShowFreezeConfirm(false)}
                className="w-full rounded-btn border border-grey-border bg-white py-2.5 text-sm font-medium text-grey-500 hover:border-grey-400 hover:text-ink transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
          <div className="w-full max-w-sm rounded-card bg-white p-6 shadow-modal">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-terracotta-50">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C05C35" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M10 11v6"/><path d="M14 11v6"/>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </div>
            <h2 className="mb-2 text-base font-semibold text-ink">Delete Project?</h2>
            <p className="mb-1 text-sm leading-relaxed text-grey-500">
              <span className="font-medium text-ink">{project.name}</span> and all its rounds,
              files, and feedback will be permanently deleted.
            </p>
            <p className="mb-6 text-sm text-grey-400">This cannot be undone.</p>
            <div className="flex flex-col gap-2">
              <button
                disabled={isDeleting}
                onClick={() => startDeleteTransition(async () => {
                  await deleteProject({ projectId: project.id });
                  router.push("/dashboard");
                })}
                className="w-full rounded-btn bg-terracotta-600 py-2.5 text-sm font-medium text-white hover:bg-terracotta-700 transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Deleting…" : "Yes, Delete Project"}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full rounded-btn border border-grey-border bg-white py-2.5 text-sm font-medium text-grey-500 hover:border-grey-400 hover:text-ink transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SidebarCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-grey-border bg-white p-4">{children}</div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">{children}</p>
  );
}

function Avatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <div
      className={`shrink-0 rounded-full bg-ink text-white font-semibold flex items-center justify-center ${
        small ? "h-5 w-5 text-[9px]" : "h-7 w-7 text-[11px]"
      }`}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function CopyIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function PlusCircleIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
