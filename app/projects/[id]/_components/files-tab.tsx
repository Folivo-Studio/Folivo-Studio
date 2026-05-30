"use client";

import { useRef, useState, useTransition } from "react";
import { format } from "date-fns";
import type { ProjectFile } from "@/lib/types/project";
import { addProjectFile } from "@/app/projects/new/actions";

interface FilesTabProps {
  projectId: string;
  projectFiles: ProjectFile[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FilesTab({ projectId, projectFiles }: FilesTabProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, startUploadTransition] = useTransition();
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type)) {
      setError("Only PDF, PNG, and JPG files are supported.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("File must be under 50 MB.");
      return;
    }

    const form = new FormData();
    form.append("file", file);

    startUploadTransition(async () => {
      try {
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Upload failed");

        await addProjectFile({
          projectId,
          fileUrl: json.url,
          fileName: json.fileName,
          fileSizeBytes: json.fileSize,
          mimeType: json.mimeType,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    });
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-1 text-sm font-medium text-ink">Project Files</p>
        <p className="text-[12px] text-grey-400">
          Moodboards, pitch decks, reference imagery — shared with your client in their Project Overview tab.
        </p>
      </div>

      {/* File list */}
      {projectFiles.length > 0 ? (
        <div className="flex flex-col gap-2">
          {projectFiles.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-3 rounded-[8px] border border-grey-border bg-white px-4 py-3 hover:border-grey-400 transition-colors"
            >
              <FileTypeLabel mimeType={file.mimeType} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{file.fileName}</p>
                <p className="text-[11px] text-grey-400">
                  {file.fileSizeBytes ? `${formatBytes(file.fileSizeBytes)} · ` : ""}
                  Added {format(new Date(file.uploadedAt), "d MMM yyyy")}
                </p>
              </div>
              <a
                href={file.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-[11px] font-medium text-sage-600 hover:text-sage-900 transition-colors"
              >
                Open ↗
              </a>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-grey-border py-12 text-center">
          <FolderIcon />
          <p className="mt-3 text-sm font-medium text-ink">No files yet</p>
          <p className="mt-1 text-[12px] text-grey-400">Upload moodboards, pitch decks, or reference files below.</p>
        </div>
      )}

      {/* Upload drop zone */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        disabled={isUploading}
        className={`flex w-full flex-col items-center gap-3 rounded-[8px] border-2 border-dashed px-6 py-8 text-center transition-colors disabled:opacity-50 ${
          dragOver
            ? "border-sage-600 bg-sage-50"
            : projectFiles.length > 0
            ? "border-grey-border bg-white hover:border-sage-400 hover:bg-sage-50"
            : "border-sage-400 bg-white hover:border-sage-600 hover:bg-sage-50"
        }`}
      >
        <span className={projectFiles.length > 0 ? "text-grey-400" : "text-sage-600"}>
          <UploadIcon />
        </span>
        <div>
          <p className={`text-sm font-medium ${projectFiles.length > 0 ? "text-grey-500" : "text-sage-700"}`}>
            {isUploading ? "Uploading…" : projectFiles.length > 0 ? "Add another file" : "Drop file here or click to browse"}
          </p>
          <p className="mt-0.5 text-[11px] text-grey-400">PDF, PNG, JPG — up to 50 MB</p>
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={onInputChange}
        className="hidden"
      />

      {error && <p className="text-[11px] text-terracotta-600">{error}</p>}
    </div>
  );
}

function FileTypeLabel({ mimeType }: { mimeType: string | null }) {
  const isPdf = mimeType === "application/pdf";
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[10px] font-bold"
      style={{
        backgroundColor: isPdf ? "#FDF0EC" : "#EEF5F1",
        color: isPdf ? "#9A3412" : "#4A7C62",
      }}
    >
      {isPdf ? "PDF" : "IMG"}
    </div>
  );
}

function FolderIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
