"use client";

import { useState } from "react";
import Link from "next/link";
import TopBar from "@/app/dashboard/_components/top-bar";
import type { ClientRow } from "@/lib/queries/clients";

interface ClientsShellProps {
  studioName: string;
  clients: ClientRow[];
  hasNotifications?: boolean;
}

export default function ClientsShell({ studioName, clients, hasNotifications = false }: ClientsShellProps) {
  const [search, setSearch] = useState("");

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">Clients</h1>
            <p className="mt-0.5 text-sm text-grey-400">
              {clients.length === 0
                ? "No clients yet"
                : `${clients.length} client${clients.length !== 1 ? "s" : ""}`}
            </p>
          </div>
        </div>

        {clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-50">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7C9E8A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <p className="text-sm font-medium text-ink">No clients yet</p>
            <p className="mt-1 text-sm text-grey-400">Clients are added when you create a new project.</p>
          </div>
        ) : (
          <>
            {/* Search bar */}
            <div className="mb-4 flex items-center gap-2 rounded-[8px] border border-grey-border bg-white px-3 py-2 shadow-card focus-within:border-grey-400 transition-colors">
              <SearchIcon />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email…"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-grey-300 outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-grey-300 hover:text-grey-500 transition-colors"
                  aria-label="Clear"
                >
                  <ClearIcon />
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-grey-border bg-white py-16 text-center">
                <p className="text-sm font-medium text-ink">No clients match &ldquo;{search}&rdquo;</p>
                <p className="mt-1 text-[12px] text-grey-400">Try searching by name or email address.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-card border border-grey-border bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-grey-divider">
                      <th className="px-5 py-3 text-left text-xs font-medium text-grey-400">Name</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-grey-400">Email</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-grey-400">Projects</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-grey-divider">
                    {filtered.map((client) => (
                      <tr key={client.id} className="group hover:bg-grey-light/40 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-50 text-[13px] font-semibold text-sage-700">
                              {client.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-ink">{client.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-grey-500">{client.email}</td>
                        <td className="px-5 py-3.5 text-grey-500">
                          {client.projectCount === 0
                            ? <span className="text-grey-300">—</span>
                            : `${client.projectCount} project${client.projectCount !== 1 ? "s" : ""}`}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/dashboard?client=${client.id}`}
                            className="text-[11px] font-medium text-sage-600 opacity-0 transition-opacity group-hover:opacity-100 hover:text-sage-900"
                          >
                            View Projects →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
