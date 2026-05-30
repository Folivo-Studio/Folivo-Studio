"use client";

import { format } from "date-fns";
import type { NewProjectData } from "./new-project-modal";

interface StepReviewProps {
  data: NewProjectData;
  onEdit: (step: number) => void;
}

export default function StepReview({ data, onEdit }: StepReviewProps) {

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-grey-400">
        Review your project before creating it.
      </p>

      {/* Summary card */}
      <div className="rounded-[8px] border border-grey-border bg-white divide-y divide-grey-divider">
        <ReviewRow label="Client" onEdit={() => onEdit(1)}>
          {data.client ? (
            <div>
              <p className="text-sm font-medium text-ink">{data.client.name}</p>
              <p className="text-[11px] text-grey-400">{data.client.email}</p>
            </div>
          ) : (
            <p className="text-sm text-grey-400">—</p>
          )}
        </ReviewRow>

        <ReviewRow label="Project Name" onEdit={() => onEdit(2)}>
          <p className="text-sm text-ink">
            {data.projectName || <span className="text-grey-400">—</span>}
          </p>
        </ReviewRow>

        <ReviewRow label="Template" onEdit={() => onEdit(2)}>
          <p className="text-sm text-ink">
            {data.template?.name ?? <span className="text-grey-400">None</span>}
          </p>
        </ReviewRow>

        <ReviewRow label="Rounds" onEdit={() => onEdit(2)}>
          <p className="text-sm text-ink">
            {data.rounds !== null ? data.rounds : "Unlimited"}
          </p>
        </ReviewRow>

        <ReviewRow label="Deadline" onEdit={() => onEdit(2)}>
          <p className="text-sm text-ink">
            {data.deadline
              ? format(new Date(data.deadline), "d MMM yyyy")
              : <span className="text-grey-400">None</span>}
          </p>
        </ReviewRow>

        <ReviewRow label="Project Files" onEdit={() => onEdit(3)}>
          {data.projectFiles.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              {data.projectFiles.map((f, i) => (
                <p key={i} className="text-sm text-ink truncate">{f.name}</p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-grey-400">No files uploaded</p>
          )}
        </ReviewRow>
      </div>

      {/* Portal link note */}
      <div className="flex items-center gap-3 rounded-[8px] bg-sage-50 px-4 py-3">
        <LinkIcon />
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide text-sage-600 mb-0.5">
            Client Portal Link
          </p>
          <p className="text-[12px] text-sage-700">
            Generated after you create the project — copy it from the project page.
          </p>
        </div>
      </div>
    </div>
  );
}

function ReviewRow({
  label,
  onEdit,
  children,
}: {
  label: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-grey-400">
          {label}
        </p>
        {children}
      </div>
      <button
        onClick={onEdit}
        className="shrink-0 text-[11px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
      >
        Edit
      </button>
    </div>
  );
}

function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

