/**
 * Storage abstraction — swap providers via STORAGE_PROVIDER env var.
 *
 * Supported values:
 *   local        — writes to public/uploads (dev only, ephemeral)
 *   r2           — Cloudflare R2 via S3-compatible API
 *   vercel-blob  — Vercel Blob Storage
 *
 * Defaults to "local" when STORAGE_PROVIDER is unset.
 */

import { uploadLocal, deleteLocal } from "./providers/local";
import { uploadR2, deleteR2 } from "./providers/r2";
import { uploadVercelBlob, deleteVercelBlob } from "./providers/vercel-blob";

export type StorageProvider = "local" | "r2" | "vercel-blob";

export interface UploadResult {
  /** Public URL used to serve the file (stored in DB, shown to users) */
  url: string;
  /**
   * Provider-specific key used to delete the file later.
   * For local: the filename (e.g. "abc123.pdf")
   * For R2 / Vercel Blob: same as url (provider handles lookup by URL)
   */
  key: string;
}

function getProvider(): StorageProvider {
  const p = process.env.STORAGE_PROVIDER as StorageProvider | undefined;
  if (!p) return "local";
  if (p !== "local" && p !== "r2" && p !== "vercel-blob") {
    throw new Error(`Unknown STORAGE_PROVIDER: "${p}". Must be local | r2 | vercel-blob`);
  }
  return p;
}

export async function uploadFile(
  buffer: Buffer,
  filename: string,
  mimeType: string,
): Promise<UploadResult> {
  const provider = getProvider();
  switch (provider) {
    case "local":       return uploadLocal(buffer, filename, mimeType);
    case "r2":          return uploadR2(buffer, filename, mimeType);
    case "vercel-blob": return uploadVercelBlob(buffer, filename, mimeType);
  }
}

export async function deleteFile(key: string): Promise<void> {
  const provider = getProvider();
  switch (provider) {
    case "local":       return deleteLocal(key);
    case "r2":          return deleteR2(key);
    case "vercel-blob": return deleteVercelBlob(key);
  }
}
