export type NotificationPriority = "urgent" | "feedback" | "activity";

export type NotificationItem = {
  id: string;
  priority: NotificationPriority;
  title: string;
  subtitle: string;
  timestamp: string; // ISO
  detail?: string;
};

export type ProjectNotifications = {
  id: string;
  name: string;
  clientName: string;
  deadline: string | null; // ISO
  tabColor: "terracotta" | "sage" | "grey";
  bubbleCount: number;
  notifications: NotificationItem[];
};

export type SortOption = "newest" | "deadline" | "feedback" | "inactive";

export type FilterTab = "all" | "urgent" | "feedback" | "activity";
