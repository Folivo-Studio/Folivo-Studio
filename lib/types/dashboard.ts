export type ProjectStatus = "active" | "awaiting_feedback" | "frozen" | "complete";

export type SerializedProject = {
  id: string;
  name: string;
  clientName: string;
  clientAvatarUrl: string | null;
  status: ProjectStatus;
  currentRound: number;
  maxRounds: number | null;
  deadline: string | null; // ISO string
  lastActivity: string;    // ISO string
  portalToken: string;
  hasPendingChanges: boolean;
  latestRoundApproved: boolean;
  isOverdue: boolean; // deadline passed but cron hasn't frozen it yet
};

export type DashboardStats = {
  activeProjects: number;
  awaitingFeedback: number;
  deadlinesThisWeek: number;
};

export type CalendarEvent = {
  date: string; // ISO string
  label: string;
  color: "sage" | "terracotta" | "grey";
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function tabHex(status: ProjectStatus, hasPendingChanges = false, latestRoundApproved = false, isOverdue = false): string {
  if (isOverdue && status !== "frozen" && status !== "complete") return "#C05C35"; // terracotta — deadline passed
  if (status === "active" && hasPendingChanges)                  return "#C05C35"; // terracotta — changes needed
  if (status === "active" && latestRoundApproved)                return "#7C9E8A"; // sage — approved
  switch (status) {
    case "active":            return "#7C9E8A"; // sage-600
    case "awaiting_feedback": return "#9CA3AF"; // grey — sent to client, waiting
    case "frozen":            return "#C05C35"; // terracotta-600
    case "complete":          return "#D1D5DB"; // grey
  }
}

export function badgeClass(status: ProjectStatus, hasPendingChanges = false, latestRoundApproved = false, isOverdue = false): string {
  if (isOverdue && status !== "frozen" && status !== "complete") return "badge-terracotta";
  if (status === "active" && hasPendingChanges)                  return "badge-terracotta";
  if (status === "active" && latestRoundApproved)                return "badge-sage";
  switch (status) {
    case "active":            return "badge-sage";
    case "awaiting_feedback": return "badge-grey";
    case "frozen":            return "badge-terracotta";
    case "complete":          return "badge-grey";
  }
}

export function badgeLabel(status: ProjectStatus, hasPendingChanges = false, latestRoundApproved = false, isOverdue = false): string {
  if (isOverdue && status !== "frozen" && status !== "complete") return "Overdue";
  if (status === "active" && hasPendingChanges)                  return "Updates Needed";
  if (status === "active" && latestRoundApproved)                return "Client Approved ✓";
  switch (status) {
    case "active":            return "Active";
    case "awaiting_feedback": return "Sent to client";
    case "frozen":            return "Frozen";
    case "complete":          return "Complete";
  }
}

export function eventColor(status: ProjectStatus, hasPendingChanges = false, latestRoundApproved = false, isOverdue = false): "sage" | "terracotta" | "grey" {
  if (isOverdue && status !== "frozen" && status !== "complete") return "terracotta";
  if (status === "active" && hasPendingChanges)                  return "terracotta";
  if (status === "active" && latestRoundApproved)                return "sage";
  switch (status) {
    case "active":            return "sage";
    case "awaiting_feedback": return "grey";
    case "frozen":            return "terracotta";
    case "complete":          return "grey";
  }
}
