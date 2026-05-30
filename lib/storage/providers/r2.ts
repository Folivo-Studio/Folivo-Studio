/**
 * Cloudflare R2 provider via S3-compatible API.
 *
 * Required env vars:
 *   R2_ACCOUNT_ID        — Cloudflare account ID
 *   R2_ACCESS_KEY_ID     — R2 API token (access key)
 *   R2_SECRET_ACCESS_KEY — R2 API token (secret)
 *   R2_BUCKET_NAME       — bucket name (e.g. "folivo-files")
 *   R2_PUBLIC_URL        — public base URL (e.g. "https://files.folivo.studio")
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import type { UploadResult } from "../index";

function getClient() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("R2 credentials missing. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function getBucket() {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) throw new Error("R2_BUCKET_NAME is not set.");
  return bucket;
}

function getPublicUrl(key: string) {
  const base = process.env.R2_PUBLIC_URL;
  if (!base) throw new Error("R2_PUBLIC_URL is not set.");
  return `${base.replace(/\/$/, "")}/${key}`;
}

export async function uploadR2(
  buffer: Buffer,
  filename: string,
  mimeType: string,
): Promise<UploadResult> {
  const client = getClient();
  const bucket = getBucket();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: filename,
      Body: buffer,
      ContentType: mimeType,
    }),
  );

  const url = getPublicUrl(filename);
  return { url, key: filename };
}

export async function deleteR2(key: string): Promise<void> {
  const client = getClient();
  const bucket = getBucket();

  await client.send(
    new DeleteObjectCommand({ Bucket: bucket, Key: key }),
  );
}
