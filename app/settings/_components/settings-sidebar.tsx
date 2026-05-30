"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Brand & Portal", href: "/settings/brand" },
  { label: "Team",           href: "/settings/team"  },
  null, // divider
  { label: "Billing & Plan", href: "/settings/billing" },
  { label: "Account",        href: "/settings/account" },
] as const;

export default function SettingsSidebar() {
  const pathname = usePathname();

  return (
    <nav className="w-[180px] shrink-0">
      <p className="mb-3 text-[10px] font-medium uppercase tracking-wide text-grey-400">
        Settings
      </p>
      <div className="flex flex-col gap-0.5">
        {NAV.map((item, i) => {
          if (!item) {
            return <div key={i} className="my-2 border-t border-grey-divider" />;
          }
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-btn px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sage-50 text-sage-900"
                  : "text-grey-500 hover:bg-grey-light hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
