import type { ProjectStatus } from "@/lib/types/dashboard";
import { tabHex } from "@/lib/types/dashboard";

interface FolioIconProps {
  status: ProjectStatus;
  hasPendingChanges?: boolean;
  latestRoundApproved?: boolean;
  isOverdue?: boolean;
  size?: number;
}

const BODY_ALPHA: Record<ProjectStatus, string> = {
  active:            "#EEF5F1", // sage-50
  awaiting_feedback: "#F3F4F6", // grey-light
  frozen:            "#FDF0EC",
  complete:          "#F0F2F4", // grey-light
};

export default function FolioIcon({ status, hasPendingChanges = false, latestRoundApproved = false, isOverdue = false, size = 24 }: FolioIconProps) {
  const tab  = tabHex(status, hasPendingChanges, latestRoundApproved, isOverdue);
  const body = (isOverdue || hasPendingChanges) && status !== "frozen" && status !== "complete" ? "#FDF0EC" : BODY_ALPHA[status];

  // Scale the viewBox proportionally: base viewBox is 28×22
  const w = size;
  const h = Math.round(size * (22 / 28));

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 28 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {/* Tab — top-left, rounded top corners only */}
      <rect x="0" y="0" width="12" height="8" rx="2" fill={tab} />
      {/* Body — full-width, covers bottom of tab, rounded bottom + right */}
      <rect x="0" y="6" width="28" height="16" rx="2" fill={body} />
      {/* Tab-color accent re-drawn on top-left of body to merge visually */}
      <rect x="0" y="6" width="12" height="4" fill={tab} />
    </svg>
  );
}
