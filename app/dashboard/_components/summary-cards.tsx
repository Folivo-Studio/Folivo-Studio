import { cn } from "@/lib/utils";
import type { DashboardStats } from "@/lib/types/dashboard";

interface SummaryCardsProps {
  stats: DashboardStats;
}

export default function SummaryCards({ stats }: SummaryCardsProps) {
  const cards = [
    {
      label: "Active Projects",
      value: stats.activeProjects,
      urgent: false,
    },
    {
      label: "Awaiting Feedback",
      value: stats.awaitingFeedback,
      urgent: false,
    },
    {
      label: "Deadlines This Week",
      value: stats.deadlinesThisWeek,
      urgent: stats.deadlinesThisWeek > 0,
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {cards.map(({ label, value, urgent }) => (
        <div key={label} className="card px-5 py-4">
          <p className="mb-1 text-xs font-medium text-grey-400">{label}</p>
          <p
            className={cn(
              "text-2xl font-light tabular-nums",
              urgent ? "text-terracotta-600" : "text-ink",
            )}
          >
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}
