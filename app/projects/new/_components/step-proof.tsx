"use client";

import { useRef, useState } from "react";
import type { NewProjectData } from "./new-project-modal";

const MAX_FILE_MB = 50;
const ACCEPTED = [".pdf", ".png", ".jpg", ".jpeg"];
const ACCEPTED_MIME = ["application/pdf", "image/png", "image/jpeg"];

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface StepProofProps {
  data: NewProjectData;
  update: (partial: Partial<NewProjectData>) => void;
}

export default function StepProof({ data, update }: StepProofProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  function handleFiles(incoming: FileList | File[]) {
    setFileError(null);
    const arr = Array.from(incoming);
    const valid: File[] = [];
    for (const file of arr) {
      if (!ACCEPTED_MIME.includes(file.type)) {
        setFileError("Only PDF, PNG, and JPG files are supported.");
        continue;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setFileError(`"${file.name}" exceeds the ${MAX_FILE_MB} MB limit.`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length > 0) {
      update({ projectFiles: [...data.projectFiles, ...valid] });
    }
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) handleFiles(e.target.files);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  }

  function removeFile(index: number) {
    const next = data.projectFiles.filter((_, i) => i !== index);
    update({ projectFiles: next });
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1 text-sm font-medium text-ink">Upload Project Files</p>
        <p className="mb-4 text-[12px] text-grey-400">
          Add moodboards, pitch decks, reference imagery, or any files your client should have access to.
          These will appear in a Project Overview tab on their portal.
        </p>

        {/* Existing files */}
        {data.projectFiles.length > 0 && (
          <div className="mb-3 flex flex-col gap-2">
            {data.projectFiles.map((file, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileTypeIcon type={file.type} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                    <p className="text-[11px] text-grey-400">{formatBytes(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(i)}
                  className="ml-4 shrink-0 text-[11px] font-medium text-grey-400 hover:text-terracotta-600 transition-colors"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Drop zone — always visible so more files can be added */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex w-full flex-col items-center gap-3 rounded-[8px] border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragOver
              ? "border-sage-600 bg-sage-50"
              : data.projectFiles.length > 0
              ? "border-grey-border bg-white hover:border-sage-400 hover:bg-sage-50"
              : "border-sage-400 bg-white hover:border-sage-600 hover:bg-sage-50"
          }`}
        >
          <span className={data.projectFiles.length > 0 ? "text-grey-400" : "text-sage-600"}>
            <UploadIcon />
          </span>
          <div>
            <p className={`text-sm font-medium ${data.projectFiles.length > 0 ? "text-grey-500" : "text-sage-700"}`}>
              {data.projectFiles.length > 0 ? "Add more files" : "Drop files here or click to browse"}
            </p>
            <p className="mt-0.5 text-[11px] text-grey-400">PDF, PNG, JPG — up to {MAX_FILE_MB} MB each</p>
          </div>
        </button>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          multiple
          onChange={onInputChange}
          className="hidden"
        />

        {fileError && (
          <p className="mt-2 text-[11px] text-terracotta-600">{fileError}</p>
        )}
      </div>

      <p className="text-[11px] text-grey-400 leading-relaxed">
        This step is optional — you can skip it and add files later from the project page.
      </p>
    </div>
  );
}

function FileTypeIcon({ type }: { type: string }) {
  const isPdf = type === "application/pdf";
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] text-[10px] font-bold"
      style={{
        backgroundColor: isPdf ? "#FDF0EC" : "#EEF5F1",
        color: isPdf ? "#9A3412" : "#4A7C62",
      }}
    >
      {isPdf ? "PDF" : "IMG"}
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
