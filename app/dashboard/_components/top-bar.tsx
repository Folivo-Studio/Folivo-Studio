"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import Logo from "@/components/logo";

interface TopBarProps {
  studioName: string;
  hasNotifications?: boolean;
}

const NAV_LINKS = [
  { label: "Projects",  href: "/dashboard"  },
  { label: "Clients",   href: "/clients"    },
  { label: "Files",     href: "/files"      },
  { label: "Completed Projects", href: "/completed"  },
] as const;

const DROPDOWN_ITEMS = [
  { label: "Settings", href: "/settings" },
  { label: "Brand & Portal", href: "/settings/brand" },
  { label: "Team Members", href: "/settings/team" },
  { label: "Billing & Plan", href: "/settings/billing" },
] as const;

export default function TopBar({ studioName, hasNotifications = false }: TopBarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center border-b border-grey-divider bg-white px-6">
      {/* Logo */}
      <Link href="/dashboard" className="mr-10 shrink-0">
        <Logo size="nav" />
      </Link>

      {/* Nav */}
      <nav className="flex flex-1 items-center gap-1">
        {NAV_LINKS.map(({ label, href }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "rounded-btn px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sage-50 text-sage-900"
                  : "text-grey-400 hover:bg-grey-light hover:text-ink",
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Right: bell + studio pill */}
      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <Link
          href="/notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-btn text-grey-400 transition-colors hover:bg-grey-light hover:text-ink"
          aria-label="Notifications"
        >
          <BellIcon />
          {hasNotifications && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-terracotta-600" />
          )}
        </Link>

        {/* Studio name dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-pill border border-grey-border bg-white px-3 py-1.5 text-xs font-medium text-grey-500 transition-colors hover:border-sage-400 hover:text-ink",
              open && "border-sage-400 text-ink",
            )}
          >
            <span
              className="inline-block h-4 w-4 shrink-0 rounded-full bg-ink text-[8px] font-semibold leading-4 text-white text-center"
              aria-hidden
            >
              {studioName.charAt(0).toUpperCase()}
            </span>
            {studioName}
            <ChevronIcon open={open} />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-card border border-grey-border bg-white py-1 shadow-modal">
              {DROPDOWN_ITEMS.map(({ label, href }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2 text-sm text-grey-500 hover:bg-grey-light hover:text-ink"
                >
                  {label}
                </Link>
              ))}
              <div className="my-1 border-t border-grey-divider" />
              <form action="/api/auth/signout" method="POST">
                <button
                  type="submit"
                  className="block w-full px-4 py-2 text-left text-sm text-terracotta-900 hover:bg-terracotta-50"
                >
                  Sign Out
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("transition-transform", open && "rotate-180")}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
