"use client";

import { useState, useEffect, useTransition } from "react";
import {
  getTeamMembers,
  updateMemberRole,
  updateMemberName,
  removeMember as removeMemberAction,
  inviteMember,
  type TeamMemberData,
} from "../actions";

type Role = "owner" | "admin" | "member";

const ROLES: { value: Role; label: string; description: string }[] = [
  { value: "owner",  label: "Owner",  description: "Full access including billing and settings." },
  { value: "admin",  label: "Admin",  description: "Manage projects and team. No billing access." },
  { value: "member", label: "Member", description: "Assigned projects only. Limited visibility." },
];

export default function TeamPage() {
  const [members, setMembers]           = useState<TeamMemberData[]>([]);
  const [loaded, setLoaded]             = useState(false);
  const [inviteEmail, setInviteEmail]   = useState("");
  const [inviteName, setInviteName]     = useState("");
  const [showInvite, setShowInvite]     = useState(false);
  const [inviteError, setInviteError]   = useState<string | null>(null);
  const [openRoleId, setOpenRoleId]     = useState<string | null>(null);
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [editingNameVal, setEditingNameVal] = useState("");
  const [isPending, startTransition]    = useTransition();

  function reload() {
    getTeamMembers().then((data) => {
      setMembers(data);
      setLoaded(true);
    });
  }

  useEffect(() => {
    reload();
  }, []);

  function handleUpdateRole(memberId: string, role: "admin" | "member") {
    setOpenRoleId(null);
    startTransition(async () => {
      await updateMemberRole({ memberId, role });
      reload();
    });
  }

  function handleRemove(memberId: string) {
    startTransition(async () => {
      try {
        await removeMemberAction({ memberId });
        reload();
      } catch (err: unknown) {
        console.error("Remove member failed:", err);
      }
    });
  }

  function startEditingName(member: TeamMemberData) {
    setEditingNameId(member.id);
    setEditingNameVal(member.name ?? "");
  }

  function handleSaveName(userId: string) {
    setEditingNameId(null);
    startTransition(async () => {
      await updateMemberName({ userId, name: editingNameVal });
      reload();
    });
  }

  function handleInvite() {
    if (!inviteEmail.trim()) return;
    setInviteError(null);
    startTransition(async () => {
      try {
        await inviteMember({ email: inviteEmail, name: inviteName });
        setInviteEmail("");
        setInviteName("");
        setShowInvite(false);
        reload();
      } catch (err: unknown) {
        setInviteError(err instanceof Error ? err.message : "Failed to send invite.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-ink">Team</h2>
        <p className="mt-0.5 text-sm text-grey-400">Manage who has access to your studio.</p>
      </div>

      {/* Team table */}
      <div className="rounded-card border border-grey-border bg-white overflow-visible">
        {/* Header row */}
        <div className="grid grid-cols-[1fr_140px_120px_32px] gap-4 border-b border-grey-divider px-5 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">Name</p>
          <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">Role</p>
          <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">Status</p>
          <div />
        </div>

        {/* Member rows */}
        {!loaded ? (
          <div className="px-5 py-6 text-sm text-grey-400">Loading…</div>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              className="grid grid-cols-[1fr_140px_120px_32px] gap-4 items-center border-b border-grey-divider px-5 py-3.5 last:border-0"
            >
              {/* Avatar + name + email */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
                  {(member.name ?? member.email).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  {editingNameId === member.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={editingNameVal}
                      onChange={(e) => setEditingNameVal(e.target.value)}
                      onBlur={() => handleSaveName(member.userId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveName(member.userId);
                        if (e.key === "Escape") setEditingNameId(null);
                      }}
                      className="w-full rounded px-1.5 py-0.5 text-sm font-medium text-ink outline-none ring-1 ring-sage-400 bg-white"
                    />
                  ) : (
                    <button
                      onClick={() => startEditingName(member)}
                      className="group flex items-center gap-1.5 max-w-full text-left"
                      title="Click to edit name"
                    >
                      <span className="truncate text-sm font-medium text-ink group-hover:text-sage-700 transition-colors">
                        {member.name ?? <span className="text-grey-400 italic font-normal">Add name</span>}
                      </span>
                      <PencilIcon />
                    </button>
                  )}
                  <p className="truncate text-[11px] text-grey-400">{member.email}</p>
                </div>
              </div>

              {/* Role dropdown */}
              <div className="relative">
                <button
                  onClick={() => setOpenRoleId(openRoleId === member.id ? null : member.id)}
                  disabled={member.role === "owner" || isPending}
                  className="flex w-full items-center justify-between gap-1.5 rounded-[6px] border border-grey-border bg-white px-2.5 py-1.5 text-left text-xs font-medium text-grey-500 hover:border-sage-400 transition-colors disabled:cursor-default disabled:opacity-60"
                >
                  {ROLES.find((r) => r.value === member.role)?.label}
                  {member.role !== "owner" && <ChevronIcon />}
                </button>

                {openRoleId === member.id && (
                  <div className="absolute left-0 top-full z-20 mt-1 w-64 rounded-[8px] border border-grey-border bg-white py-1 shadow-modal">
                    {ROLES.filter((r) => r.value !== "owner").map((r) => (
                      <button
                        key={r.value}
                        onClick={() => handleUpdateRole(member.id, r.value as "admin" | "member")}
                        className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-grey-light transition-colors"
                      >
                        <span className="text-sm font-medium text-ink">{r.label}</span>
                        <span className="text-[11px] text-grey-400">{r.description}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status */}
              <div className="flex items-center gap-1.5">
                <div
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: member.status === "active" ? "#7C9E8A" : "#D1D5DB" }}
                />
                <span className="text-xs text-grey-500 capitalize">{member.status}</span>
              </div>

              {/* Remove */}
              <button
                onClick={() => handleRemove(member.id)}
                disabled={member.role === "owner" || member.isCurrentUser || isPending}
                className="flex items-center justify-center text-grey-300 hover:text-terracotta-600 transition-colors disabled:opacity-0 disabled:pointer-events-none"
              >
                <RemoveIcon />
              </button>
            </div>
          ))
        )}

        {/* Invite row */}
        <div className="px-5 py-3.5 border-t border-grey-divider">
          {showInvite ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full name"
                  className="field-input w-40 shrink-0"
                  style={{ background: "#FFFFFF", color: "#6B7280" }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") { setShowInvite(false); setInviteEmail(""); setInviteName(""); setInviteError(null); }
                    if (e.key === "Enter") handleInvite();
                  }}
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => { setInviteEmail(e.target.value); setInviteError(null); }}
                  placeholder="Email address"
                  className="field-input flex-1"
                  style={{ background: "#FFFFFF", color: "#6B7280" }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") { setShowInvite(false); setInviteEmail(""); setInviteName(""); setInviteError(null); }
                    if (e.key === "Enter") handleInvite();
                  }}
                />
                <button
                  onClick={() => { setShowInvite(false); setInviteEmail(""); setInviteName(""); setInviteError(null); }}
                  className="text-sm text-grey-400 hover:text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvite}
                  disabled={isPending || !inviteEmail.trim()}
                  className="rounded-btn bg-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isPending ? "Sending…" : "Send Invite"}
                </button>
              </div>
              {inviteError && (
                <p className="text-[11px] text-terracotta-600">{inviteError}</p>
              )}
            </div>
          ) : (
            <button
              onClick={() => setShowInvite(true)}
              className="flex items-center gap-1.5 text-sm font-medium text-sage-600 hover:text-sage-900 transition-colors"
            >
              <PlusIcon />
              Invite a Team Member
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      className="shrink-0 text-grey-300 opacity-0 group-hover:opacity-100 transition-opacity"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
