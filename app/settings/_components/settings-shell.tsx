"use client";

import TopBar from "@/app/dashboard/_components/top-bar";
import SettingsSidebar from "./settings-sidebar";

interface SettingsShellProps {
  studioName: string;
  hasNotifications?: boolean;
  children: React.ReactNode;
}

export default function SettingsShell({ studioName, hasNotifications = false, children }: SettingsShellProps) {
  return (
    <div className="min-h-screen bg-surface">
      <TopBar studioName={studioName} hasNotifications={hasNotifications} />

      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex items-start gap-10">
          <SettingsSidebar />
          <div className="min-w-0 flex-1 pb-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
