/**
 * Vercel Blob provider.
 *
 * Required env vars (auto-set by Vercel when you add Blob Storage):
 *   BLOB_READ_WRITE_TOKEN — set automatically by Vercel dashboard
 *
 * See: https://vercel.com/docs/storage/vercel-blob
 */

import { put, del } from "@vercel/blob";
import type { UploadResult } from "../index";

export async function uploadVercelBlob(
  buffer: Buffer,
  filename: string,
  mimeType: string,
): Promise<UploadResult> {
  const blob = await put(filename, buffer, {
    access: "public",
    contentType: mimeType,
  });

  return {
    url: blob.url,
    key: blob.url, // Vercel Blob uses the URL as the deletion handle
  };
}

export async function deleteVercelBlob(key: string): Promise<void> {
  await del(key);
}
