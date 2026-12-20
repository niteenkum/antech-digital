import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type R2UploadCategory = "logo" | "document" | "chat";

let cachedClient: S3Client | null = null;
let cachedEndpoint = "";

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim()
  );
}

export function getR2BucketName(): string {
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  if (!bucket) {
    throw new Error("R2_BUCKET_NAME is not configured.");
  }
  return bucket;
}

export function getR2PublicBaseUrl(): string | null {
  const raw = process.env.R2_PUBLIC_URL?.trim();
  if (!raw) return null;
  // Ignore private S3 API endpoints if accidentally placed in R2_PUBLIC_URL
  if (raw.includes("r2.cloudflarestorage.com")) return null;
  return raw.replace(/\/+$/, "");
}

export function getR2PublicUrl(key: string): string | null {
  const base = getR2PublicBaseUrl();
  if (!base) return null;
  return `${base}/${key.replace(/^\/+/, "")}`;
}

function getS3Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 credentials are not configured.");
  }

  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  if (!cachedClient || cachedEndpoint !== endpoint) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      // Avoid extra SDK checksum headers that fail browser presigned PUT CORS checks
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    cachedEndpoint = endpoint;
  }

  return cachedClient;
}

export function sanitizeFileName(fileName: string): string {
  const base = fileName.trim().split(/[/\\]/).pop() || "file";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return (cleaned || "file").slice(0, 120);
}

export function buildR2ObjectKey(params: {
  clientUid: string;
  category: R2UploadCategory;
  projectId?: string;
  fileName: string;
}): string {
  const safeClient = params.clientUid.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeName = sanitizeFileName(params.fileName);
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (params.category === "logo") {
    return `clients/${safeClient}/logo/${stamp}-${safeName}`;
  }

  const safeProject = (params.projectId || "general").replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );
  const folder = params.category === "chat" ? "chat" : "documents";
  return `clients/${safeClient}/projects/${safeProject}/${folder}/${stamp}-${safeName}`;
}

export async function createSignedUploadUrl(params: {
  key: string;
  contentType: string;
  expiresIn?: number;
}): Promise<string> {
  const client = getS3Client();
  const cmd = new PutObjectCommand({
    Bucket: getR2BucketName(),
    Key: params.key,
    ContentType: params.contentType || "application/octet-stream",
  });
  return getSignedUrl(client, cmd, { expiresIn: params.expiresIn ?? 300 });
}

export async function createSignedDownloadUrl(params: {
  key: string;
  fileName?: string;
  download?: boolean;
  expiresIn?: number;
}): Promise<string> {
  const client = getS3Client();
  const disposition = params.download
    ? `attachment; filename="${sanitizeFileName(params.fileName || "file")}"`
    : undefined;

  const cmd = new GetObjectCommand({
    Bucket: getR2BucketName(),
    Key: params.key,
    ResponseContentDisposition: disposition,
  });
  return getSignedUrl(client, cmd, { expiresIn: params.expiresIn ?? 900 });
}

export async function deleteR2Object(key: string): Promise<void> {
  const client = getS3Client();
  const cmd = new DeleteObjectCommand({
    Bucket: getR2BucketName(),
    Key: key,
  });
  await client.send(cmd);
}

export async function uploadBufferToR2(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<void> {
  const client = getS3Client();
  const cmd = new PutObjectCommand({
    Bucket: getR2BucketName(),
    Key: params.key,
    Body: params.body,
    ContentType: params.contentType || "application/octet-stream",
  });
  await client.send(cmd);
}
