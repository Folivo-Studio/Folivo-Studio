"use client";

import { useState, useRef, useEffect } from "react";

type ContactType = "email" | "phone" | "whatsapp" | "instagram" | "website";

interface ContactMethod {
  type: string;
  value: string;
}

interface Studio {
  name: string;
  tagline: string;
  logoInitial: string;
  logoUrl?: string | null;
  brandColor: string;
  contactMethods?: ContactMethod[];
}

interface PortalHeaderProps {
  studio: Studio;
}

const CONTACT_LABELS: Record<string, string> = {
  email: "Email",
  phone: "Phone",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  website: "Website",
};

export default function PortalHeader({ studio }: PortalHeaderProps) {
  const [open, setOpen] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        popoverRef.current && !popoverRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleCopy(value: string, index: number) {
    navigator.clipboard.writeText(value).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  }

  return (
    <header className="flex items-center justify-between border-b border-grey-divider bg-white px-6 py-4">
      {/* Studio identity */}
      <div className="flex items-center gap-3">
        {studio.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={studio.logoUrl}
            alt={studio.name}
            className="h-8 w-8 rounded-[6px] object-contain"
          />
        ) : (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-sm font-bold text-white"
            style={{ backgroundColor: studio.brandColor }}
          >
            {studio.logoInitial}
          </div>
        )}
        <div>
          <p className="text-sm font-semibold text-ink">{studio.name}</p>
          <p className="text-[11px] text-grey-400">{studio.tagline}</p>
        </div>
      </div>

      {/* Need help button + popover */}
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-xs font-medium text-grey-400 hover:text-ink transition-colors"
        >
          Need help?
        </button>

        {open && (
          <div
            ref={popoverRef}
            className="absolute right-0 top-8 z-50 w-64 rounded-card border border-grey-border bg-white p-4 shadow-modal"
          >
            {/* Studio avatar + name */}
            <div className="mb-4 flex items-center gap-2.5">
              {studio.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={studio.logoUrl}
                  alt={studio.name}
                  className="h-8 w-8 shrink-0 rounded-[6px] object-contain"
                />
              ) : (
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-sm font-bold text-white"
                  style={{ backgroundColor: studio.brandColor }}
                >
                  {studio.logoInitial}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-ink">{studio.name}</p>
                <p className="text-[11px] text-grey-400">Get in Touch</p>
              </div>
            </div>

            {/* Contact methods — only shown when configured in settings */}
            {studio.contactMethods && studio.contactMethods.length > 0 ? (
              <div className="flex flex-col gap-2">
                {studio.contactMethods.map((method, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 rounded-[6px] border border-grey-border px-3 py-2.5"
                  >
                    <span className="shrink-0 text-grey-400">
                      <ContactIcon type={method.type} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">
                        {CONTACT_LABELS[method.type] ?? method.type}
                      </p>
                      <p className="truncate text-[12px] font-medium text-ink">{method.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(method.value, i)}
                      className="shrink-0 transition-colors"
                      style={{ color: copiedIndex === i ? studio.brandColor : "#9CA3AF" }}
                      aria-label="Copy"
                    >
                      {copiedIndex === i ? <CheckIcon /> : <CopyIcon />}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-grey-400">
                No contact details have been set up yet.
              </p>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────

function ContactIcon({ type }: { type: string }) {
  switch (type) {
    case "email":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      );
    case "phone":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.4 2 2 0 0 1 3.6 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.8a16 16 0 0 0 6 6l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case "instagram":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case "website":
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    default:
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      );
  }
}

function CopyIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
