import { format } from "date-fns";
import type { ActivityEntry } from "@/lib/types/project";

interface ActivityTabProps {
  activity: ActivityEntry[];
}

export default function ActivityTab({ activity }: ActivityTabProps) {
  return (
    <div className="flex flex-col">
      {activity.map((entry, i) => (
        <div key={entry.id} className="flex gap-4 pb-6 relative">
          {/* Connecting line between dots */}
          {i < activity.length - 1 && (
            <div className="absolute left-[6px] top-[18px] h-full w-px bg-grey-divider" />
          )}

          {/* Timeline dot */}
          <div className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-sage-400 bg-white" />

          {/* Entry */}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-ink">{entry.text}</p>
            <p className="mt-0.5 text-[11px] text-grey-400">
              {format(new Date(entry.timestamp), "d MMM yyyy")}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
