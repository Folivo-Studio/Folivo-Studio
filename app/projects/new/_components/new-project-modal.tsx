"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import StepClient from "./step-client";
import StepProject from "./step-project";
import StepProof from "./step-proof";
import StepReview from "./step-review";
import type { ClientRow } from "@/lib/queries/clients";
import type { TemplateRow } from "@/lib/queries/templates";
import { createProject, addProjectFile } from "../actions";

export type SelectedClient = {
  id: string;
  name: string;
  email: string;
  projectCount: number;
};

export type SelectedTemplate = {
  id: string;
  name: string;
  defaultRounds: number | null;
  deadlineDays: number | null;
};

export type NewProjectData = {
  client: SelectedClient | null;
  projectName: string;
  template: SelectedTemplate | null;
  rounds: number | null; // null = unlimited
  deadline: string;
  projectFiles: File[];
};

const STEPS = [
  "Your Client",
  "Your Project",
  "Project Files",
  "Review & Create",
];

export default function NewProjectModal({ clients, templates }: { clients: ClientRow[]; templates: TemplateRow[] }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [createError, setCreateError] = useState<string | null>(null);
  const [data, setData] = useState<NewProjectData>({
    client: null,
    projectName: "",
    template: null,
    rounds: null,
    deadline: "",
    projectFiles: [],
  });

  function close() {
    router.push("/dashboard");
  }

  function next() {
    setStep((s) => Math.min(s + 1, 4));
  }

  function back() {
    setStep((s) => Math.max(s - 1, 1));
  }

  function update(partial: Partial<NewProjectData>) {
    setData((d) => ({ ...d, ...partial }));
  }

  // Validation only blocks the final Create button, not step navigation
  const canCreate =
    !!data.client && data.projectName.trim().length > 0;

  return (
    // Full-page overlay — feels like a modal on top of the dashboard
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="relative flex w-full max-w-xl flex-col rounded-card bg-white shadow-modal">
        {/* Close button */}
        <button
          onClick={close}
          className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-btn text-grey-400 hover:bg-grey-light hover:text-ink transition-colors"
          aria-label="Close"
        >
          <CloseIcon />
        </button>

        {/* Progress bar */}
        <div className="border-b border-grey-divider px-6 pt-6 pb-4">
          <div className="flex items-center gap-0">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const done   = n < step;
              const active = n === step;
              return (
                <div key={n} className="flex items-center flex-1 last:flex-none">
                  {/* Step */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                      style={{
                        backgroundColor: done || active ? "#7C9E8A" : "#E8EAED",
                        color: done || active ? "#fff" : "#9CA3AF",
                      }}
                    >
                      {done ? <TickIcon /> : n}
                    </div>
                    <span
                      className="text-[11px] font-medium whitespace-nowrap"
                      style={{ color: done || active ? "#7C9E8A" : "#9CA3AF" }}
                    >
                      {label}
                    </span>
                  </div>
                  {/* Connector */}
                  {i < STEPS.length - 1 && (
                    <div
                      className="mx-3 h-px flex-1"
                      style={{ backgroundColor: done ? "#7C9E8A" : "#E8EAED" }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step content */}
        <div className="overflow-y-auto px-6 py-6" style={{ minHeight: "520px", maxHeight: "82vh" }}>
          {step === 1 && <StepClient data={data} update={update} clients={clients} />}
          {step === 2 && <StepProject data={data} update={update} templates={templates} />}
          {step === 3 && <StepProof data={data} update={update} />}
          {step === 4 && <StepReview data={data} onEdit={setStep} />}
        </div>

        {/* Footer */}
        {createError && (
          <p className="px-6 pb-2 text-[11px] text-terracotta-600">{createError}</p>
        )}
        <div className="flex items-center justify-between border-t border-grey-divider px-6 py-4">
          {step > 1 ? (
            <button
              onClick={back}
              className="text-sm font-medium text-grey-400 hover:text-ink transition-colors"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              onClick={next}
                className="rounded-btn bg-ink px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={() => {
                if (!data.client) return;
                setCreateError(null);
                startTransition(async () => {
                  try {
                    const { projectId } = await createProject({
                      clientId: data.client!.id,
                      templateId: data.template?.id ?? null,
                      name: data.projectName,
                      maxRounds: data.rounds,
                      deadline: data.deadline || null,
                    });

                    // Upload and attach project files (moodboards, pitch decks, etc.)
                    for (const file of data.projectFiles) {
                      const form = new FormData();
                      form.append("file", file);
                      const res = await fetch("/api/upload", { method: "POST", body: form });
                      const json = await res.json();
                      if (res.ok) {
                        await addProjectFile({
                          projectId,
                          fileUrl: json.url,
                          fileName: json.fileName,
                          fileSizeBytes: json.fileSize,
                          mimeType: json.mimeType,
                        });
                      }
                    }

                    router.push(`/projects/${projectId}`);
                  } catch (err: unknown) {
                    const msg = err instanceof Error ? err.message : "";
                    if (!msg.includes("NEXT_REDIRECT")) {
                      setCreateError("Something went wrong. Please try again.");
                    }
                  }
                });
              }}
              disabled={!canCreate || isPending}
              className="rounded-btn bg-sage-600 px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {isPending ? "Creating…" : "Create Project"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function TickIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
