/**
 * Local filesystem provider — dev only.
 * Writes files to public/uploads, serves them at /uploads/<filename>.
 * NOT suitable for production (ephemeral container filesystem).
 */

import { writeFile, unlink, mkdir } from "fs/promises";
import { join } from "path";
import type { UploadResult } from "../index";

const UPLOAD_DIR = join(process.cwd(), "public", "uploads");

async function ensureDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

export async function uploadLocal(
  buffer: Buffer,
  filename: string,
  _mimeType: string,
): Promise<UploadResult> {
  await ensureDir();
  const filePath = join(UPLOAD_DIR, filename);
  await writeFile(filePath, buffer);
  return {
    url: `/uploads/${filename}`,
    key: filename,
  };
}

export async function deleteLocal(key: string): Promise<void> {
  try {
    await unlink(join(UPLOAD_DIR, key));
  } catch {
    // File may already be gone — ignore
  }
}
