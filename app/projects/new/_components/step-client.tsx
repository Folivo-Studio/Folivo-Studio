"use client";

import { useState, useRef, useEffect } from "react";
import type { NewProjectData, SelectedClient } from "./new-project-modal";
import type { ClientRow } from "@/lib/queries/clients";
import { createClient } from "../actions";

interface StepClientProps {
  data: NewProjectData;
  update: (partial: Partial<NewProjectData>) => void;
  clients: ClientRow[];
}

export default function StepClient({ data, update, clients: initialClients }: StepClientProps) {
  const [query, setQuery]           = useState("");
  const [open, setOpen]             = useState(false);
  const [clientList, setClientList] = useState<ClientRow[]>(initialClients);
  const [adding, setAdding]         = useState(false);
  const [saving, setSaving]         = useState(false);
  const [addError, setAddError]     = useState<string | null>(null);
  const [newName, setNewName]       = useState("");
  const [newEmail, setNewEmail]     = useState("");
  const [newCompany, setNewCompany] = useState("");
  const inputRef    = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setAdding(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = query.trim()
    ? clientList.filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.email.toLowerCase().includes(query.toLowerCase())
      )
    : clientList;

  function selectClient(client: SelectedClient) {
    update({ client });
    setOpen(false);
    setQuery("");
    setAdding(false);
  }

  function clearClient() {
    update({ client: null });
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function openAddForm() {
    setAdding(true);
    setAddError(null);
    setNewName("");
    setNewEmail("");
    setNewCompany("");
  }

  async function handleAddClient() {
    if (!newName.trim() || !newEmail.trim()) {
      setAddError("Name and email are required.");
      return;
    }
    setSaving(true);
    setAddError(null);
    try {
      const created = await createClient({
        fullName: newName,
        email: newEmail,
        company: newCompany,
      });
      setClientList((prev) => [...prev, created]);
      selectClient(created);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setAddError(msg.includes("unique") ? "A client with this email already exists." : "Could not save client. Try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── Confirmed state ──────────────────────────────────────────────────────────
  if (data.client) {
    return (
      <div>
        <p className="mb-4 text-sm font-medium text-ink">Who is this project for?</p>
        <div className="flex items-center justify-between rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <Avatar name={data.client.name} />
            <div>
              <p className="text-sm font-medium text-ink">{data.client.name}</p>
              <p className="text-[11px] text-grey-400">{data.client.email}</p>
            </div>
          </div>
          <button
            onClick={clearClient}
            className="text-[11px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  // ── Search + dropdown state ──────────────────────────────────────────────────
  return (
    <div>
      <p className="mb-4 text-sm font-medium text-ink">Who is this project for?</p>

      <div className="relative">
        {/* Dark search bar */}
        <div className="flex items-center gap-2.5 rounded-[8px] bg-ink px-4 py-3">
          <SearchIcon />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); setAdding(false); }}
            onFocus={() => setOpen(true)}
            placeholder="Search clients…"
            className="flex-1 bg-transparent text-sm text-white placeholder-white/40 outline-none"
          />
        </div>

        {/* Dropdown */}
        {open && (
          <div
            ref={dropdownRef}
            className="absolute left-0 right-0 top-full z-10 mt-1.5 rounded-[8px] border border-grey-border bg-white py-1 shadow-modal"
          >
            {!adding ? (
              <>
                {filtered.length > 0 ? (
                  filtered.map((client) => (
                    <button
                      key={client.id}
                      onClick={() => selectClient(client)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-grey-light transition-colors"
                    >
                      <Avatar name={client.name} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{client.name}</p>
                        <p className="text-[11px] text-grey-400">{client.email}</p>
                      </div>
                      <p className="shrink-0 text-[11px] text-grey-400">
                        {client.projectCount} project{client.projectCount !== 1 ? "s" : ""}
                      </p>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-grey-400">No clients found</div>
                )}

                <div className="my-1 border-t border-grey-divider" />
                <button
                  onClick={openAddForm}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-sage-600 hover:bg-sage-50 transition-colors"
                >
                  <PlusIcon />
                  Add a New Client
                </button>
              </>
            ) : (
              /* Inline add-client form */
              <div className="px-4 py-3 flex flex-col gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-grey-400">New Client</p>

                <input
                  autoFocus
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name *"
                  className="w-full rounded-[6px] border border-grey-border px-3 py-2 text-sm text-ink placeholder-grey-400 outline-none focus:border-sage-400"
                />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email address *"
                  className="w-full rounded-[6px] border border-grey-border px-3 py-2 text-sm text-ink placeholder-grey-400 outline-none focus:border-sage-400"
                />
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="w-full rounded-[6px] border border-grey-border px-3 py-2 text-sm text-ink placeholder-grey-400 outline-none focus:border-sage-400"
                />

                {addError && (
                  <p className="text-[11px] text-red-500">{addError}</p>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => { setAdding(false); setAddError(null); }}
                    className="flex-1 rounded-[6px] border border-grey-border py-2 text-sm text-grey-400 hover:text-ink transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddClient}
                    disabled={saving}
                    className="flex-1 rounded-[6px] bg-ink py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    {saving ? "Saving…" : "Add Client"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
