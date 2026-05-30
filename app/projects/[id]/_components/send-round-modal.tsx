"use client";

import { useRef, useState, useTransition } from "react";
import { attachProofFile, sendRoundToClient } from "../actions";

interface SendRoundModalProps {
  projectId: string;
  projectName: string;
  clientName: string;
  roundNumber: number;
  roundId: string;
  maxRounds: number | null;
  onClose: () => void;
  onSuccess: () => void;
}

const MAX_NOTE = 300;

export default function SendRoundModal({
  projectId, projectName, clientName, roundNumber, roundId, maxRounds, onClose, onSuccess,
}: SendRoundModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile]     = useState<File | null>(null);
  const [note, setNote]     = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleFile(f: File) {
    setError(null);
    if (!["application/pdf","image/png","image/jpeg"].includes(f.type)) { setError("Only PDF, PNG, or JPG files are supported."); return; }
    if (f.size > 50 * 1024 * 1024) { setError("File must be under 50 MB."); return; }
    setFile(f);
  }

  function handleSend() {
    if (!file) { setError("Please upload a proof file before sending."); return; }
    setError(null);
    startTransition(async () => {
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Upload failed");
        await attachProofFile({ projectId, roundId, fileUrl: json.url, fileName: json.fileName, fileSize: json.fileSize, mimeType: json.mimeType, pageCount: json.pageCount ?? 1 });
        await sendRoundToClient({ projectId, roundId });
        onSuccess();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="relative w-full max-w-lg rounded-card bg-white shadow-modal flex flex-col">
        <div className="flex items-center justify-between border-b border-grey-divider px-6 py-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Update Client Portal</h2>
            <p className="mt-0.5 text-[12px] text-grey-400">{clientName} · {projectName}{maxRounds ? ` · Round ${roundNumber} of ${maxRounds}` : ""}</p>
          </div>
          <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-btn text-grey-400 hover:bg-grey-light hover:text-ink transition-colors">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-6 py-6">
          <div>
            <p className="mb-2 text-sm font-medium text-ink">File</p>
            {file ? (
              <div className="flex items-center justify-between rounded-[8px] border border-sage-400 bg-sage-50 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#FDF0EC] text-[10px] font-bold text-[#9A3412]">{file.type === "application/pdf" ? "PDF" : "IMG"}</div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                    <p className="text-[11px] text-grey-400">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                  </div>
                </div>
                <button onClick={() => setFile(null)} className="ml-4 shrink-0 text-[11px] text-grey-400 hover:text-terracotta-600 transition-colors">Replace</button>
              </div>
            ) : (
              <button type="button" onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
                className={`flex w-full flex-col items-center gap-2 rounded-[8px] border-2 border-dashed px-6 py-8 text-center transition-colors ${dragOver ? "border-sage-600 bg-sage-50" : "border-sage-400 bg-white hover:border-sage-600 hover:bg-sage-50"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6B9080" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <p className="text-sm font-medium text-sage-700">Drop file here or click to browse</p>
                <p className="text-[11px] text-grey-400">PDF, PNG, JPG — up to 50 MB</p>
              </button>
            )}
            <input ref={inputRef} type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
          </div>

          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label className="text-sm font-medium text-ink">Note to Client <span className="font-normal text-grey-400">(optional)</span></label>
              <span className={`text-[11px] tabular-nums ${note.length > MAX_NOTE ? "text-terracotta-600" : "text-grey-400"}`}>{note.length}/{MAX_NOTE}</span>
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_NOTE} rows={3}
              placeholder="Add context, what to focus on, or any instructions for your client…"
              className="field-input resize-none" />
          </div>

          <div className="rounded-[8px] border border-grey-border divide-y divide-grey-divider">
            {[["Client", clientName, false], ["Project", projectName, false], ["Round", maxRounds ? `${roundNumber} of ${maxRounds}` : `${roundNumber}`, false], ["File", file ? file.name : "No file selected", !file]].map(([label, value, dim]) => (
              <div key={label as string} className="flex items-center justify-between px-4 py-2.5">
                <p className="text-[10px] font-medium uppercase tracking-wide text-grey-400">{label as string}</p>
                <p className={`text-sm ${dim ? "text-grey-400" : "text-ink font-medium"}`}>{value as string}</p>
              </div>
            ))}
          </div>

          {error && <p className="text-[11px] text-terracotta-600">{error}</p>}
        </div>

        <div className="flex items-center justify-between border-t border-grey-divider px-6 py-4">
          <button onClick={onClose} className="text-sm font-medium text-grey-400 hover:text-ink transition-colors">Cancel</button>
          <button onClick={handleSend} disabled={isPending || !file}
            className="rounded-btn bg-ink px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40 transition-opacity">
            {isPending ? "Updating…" : `Update Client Portal →`}
          </button>
        </div>
      </div>
    </div>
  );
}
