"use client";

import { useState, useRef, useEffect } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type MemberRole = "owner" | "admin" | "member";

export type PendingMember = {
  id: string;
  fullName: string;
  email: string;
  role: MemberRole;
};

interface Step3Props {
  ownerName: string;
  ownerEmail: string;
  initialMembers: PendingMember[];
  onContinue: (members: PendingMember[]) => void;
  onBack: () => void;
  loading?: boolean;
}

// ─── Role definitions ─────────────────────────────────────────────────────────

const ROLES: { value: MemberRole; label: string; description: string }[] = [
  {
    value: "owner",
    label: "Owner",
    description: "Full access to everything including billing and settings.",
  },
  {
    value: "admin",
    label: "Admin",
    description:
      "Can manage projects, clients, templates, and team members. Cannot access billing.",
  },
  {
    value: "member",
    label: "Member",
    description:
      "Can upload proofs and manage assigned projects only. Cannot see other projects or team settings.",
  },
];

function roleLabel(role: MemberRole): string {
  return ROLES.find((r) => r.value === role)?.label ?? role;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Step3Team({
  ownerName,
  ownerEmail,
  initialMembers,
  onContinue,
  onBack,
  loading,
}: Step3Props) {
  const [members, setMembers]     = useState<PendingMember[]>(initialMembers);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState<{
    fullName: string;
    email: string;
    role: MemberRole;
  }>({ fullName: "", email: "", role: "member" });
  const [formError, setFormError] = useState<string | null>(null);

  function handleAddMember() {
    setFormError(null);
    if (!form.email.includes("@")) { setFormError("Enter a valid email address."); return; }
    if (members.some((m) => m.email.toLowerCase() === form.email.toLowerCase())) {
      setFormError("This email has already been invited.");
      return;
    }
    setMembers((ms) => [
      ...ms,
      { id: crypto.randomUUID(), fullName: form.fullName, email: form.email.trim(), role: form.role },
    ]);
    setForm({ fullName: "", email: "", role: "member" });
    setShowForm(false);
  }

  function removeMember(id: string) {
    setMembers((ms) => ms.filter((m) => m.id !== id));
  }

  function initials(name: string, email: string): string {
    if (name.trim()) {
      const parts = name.trim().split(" ");
      return parts.length > 1
        ? (parts[0][0] + parts.at(-1)![0]).toUpperCase()
        : parts[0].slice(0, 2).toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl text-ink" style={{ fontWeight: 500 }}>Your Team</h2>
        <p className="mt-1 text-sm" style={{ color: "#9CA3AF", fontWeight: 400 }}>
          Invite people who'll work on client projects with you.
        </p>
      </div>

      {/* Team list */}
      <div className="rounded-card border border-grey-border bg-white shadow-card">
        {/* Owner row — always shown, cannot be removed */}
        <div className="flex items-center gap-3 border-b border-grey-divider px-4 py-3">
          <Avatar initials={initials(ownerName, ownerEmail)} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink truncate">
              {ownerName || ownerEmail}
            </p>
            <p className="text-xs truncate" style={{ color: "#9CA3AF" }}>{ownerEmail}</p>
          </div>
          <span className="badge-sage shrink-0">Owner</span>
        </div>

        {/* Invited members */}
        {members.map((member) => (
          <div
            key={member.id}
            className="flex items-center gap-3 border-b border-grey-divider px-4 py-3"
          >
            <Avatar initials={initials(member.fullName, member.email)} muted />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink truncate">
                {member.fullName || member.email}
              </p>
              <p className="text-xs truncate" style={{ color: "#9CA3AF" }}>{member.email}</p>
            </div>
            <span
              className="badge shrink-0"
              style={{ backgroundColor: "#F0F2F4", color: "#6B7280" }}
            >
              {roleLabel(member.role)}
            </span>
            <button
              type="button"
              onClick={() => removeMember(member.id)}
              className="shrink-0 text-sm transition-colors"
              style={{ color: "#C4CAD2" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#C05C35")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#C4CAD2")}
              aria-label="Remove member"
            >
              ✕
            </button>
          </div>
        ))}

        {/* Invite form (inline) */}
        {showForm ? (
          <div className="border-b border-grey-divider bg-sage-50 px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "#6B7280" }}>Name</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="Full name"
                  className="field-input"
                  style={{ background: "#FFFFFF", color: "#6B7280" }}
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: "#6B7280" }}>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="name@studio.com"
                  className="field-input"
                  style={{ background: "#FFFFFF", color: "#6B7280" }}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: "#6B7280" }}>Role</label>
              <RoleDropdown
                value={form.role}
                onChange={(role) => setForm((f) => ({ ...f, role }))}
              />
            </div>

            {formError && (
              <p className="text-xs" style={{ color: "#9A3412" }}>{formError}</p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddMember}
                className="btn-sage"
                style={{ backgroundColor: "#7C9E8A" }}
              >
                Send Invite
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setFormError(null); }}
                className="btn-ghost"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          /* Add trigger */
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-grey-light"
            style={{ color: "#7C9E8A" }}
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed"
              style={{ borderColor: "#A8C4B4" }}
            >
              <PlusIcon />
            </span>
            Invite a Team Member
          </button>
        )}
      </div>

      <p className="text-xs" style={{ color: "#9CA3AF" }}>
        Clients are not added here — they're invited when you create a project.
      </p>

      {/* Navigation */}
      <div className="flex items-center gap-3 pt-1">
        <button type="button" onClick={onBack} className="btn-ghost">
          ← Back
        </button>
        <button
          type="button"
          onClick={() => onContinue(members)}
          disabled={!!loading}
          className="btn-primary flex-1 disabled:opacity-40"
          style={{ backgroundColor: "#111827" }}
        >
          {loading ? "Saving…" : "Continue →"}
        </button>
      </div>
    </div>
  );
}

// ─── Role dropdown ────────────────────────────────────────────────────────────

function RoleDropdown({
  value,
  onChange,
}: {
  value: MemberRole;
  onChange: (role: MemberRole) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = ROLES.find((r) => r.value === value)!;

  return (
    <div className="relative" ref={ref}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-input border border-grey-border bg-white px-3 py-2 text-sm outline-none transition-colors hover:border-sage-400"
        style={{ color: "#6B7280" }}
      >
        <span>{selected.label}</span>
        <ChevronIcon open={open} />
      </button>

      {/* Options panel */}
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-full overflow-hidden rounded-card border border-grey-border bg-white shadow-modal">
          {ROLES.map((role) => {
            const isSelected = role.value === value;
            return (
              <button
                key={role.value}
                type="button"
                onClick={() => { onChange(role.value); setOpen(false); }}
                className="block w-full px-3 py-2.5 text-left transition-colors hover:bg-grey-light"
                style={{ backgroundColor: isSelected ? "#EEF5F1" : undefined }}
              >
                <p
                  className="text-sm font-medium"
                  style={{ color: isSelected ? "#4A6E5A" : "#111827" }}
                >
                  {role.label}
                </p>
                <p className="mt-0.5 text-xs leading-snug" style={{ color: "#9CA3AF" }}>
                  {role.description}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ initials, muted }: { initials: string; muted?: boolean }) {
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
      style={{
        backgroundColor: muted ? "#F0F2F4" : "#111827",
        color:           muted ? "#6B7280" : "#FFFFFF",
      }}
    >
      {initials}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5"  y1="12" x2="19" y2="12" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
