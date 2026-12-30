import { randomBytes, randomUUID } from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getIntegrationSecret } from "@/lib/integration-secrets";
import { SITE_URL } from "@/lib/site";

export const VIDEO_STORAGE_CAP_BYTES = 9_000_000_000;
export const MAX_VIDEO_BYTES = 60_000_000;
export const UPLOAD_URL_TTL_SECONDS = 600;
export const PLAYBACK_URL_TTL_SECONDS = 900;

export const VIDEO_ACCEPT =
  "video/*,.mp4,.mov,.m4v,.webm,.3gp,.mkv,.avi,.mts,.m2ts,.hevc";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string;
}

let cachedConfig: { at: number; value: Promise<R2Config> } | null = null;

async function loadR2Config(): Promise<R2Config> {
  const env = process.env;
  const [accountId, accessKeyId, secretAccessKey, bucket, endpoint] = await Promise.all([
    env.R2_ACCOUNT_ID?.trim() || getIntegrationSecret("r2_account_id"),
    env.R2_ACCESS_KEY_ID?.trim() || getIntegrationSecret("r2_access_key_id"),
    env.R2_SECRET_ACCESS_KEY?.trim() || getIntegrationSecret("r2_secret_access_key"),
    env.R2_BUCKET_NAME?.trim() || getIntegrationSecret("r2_bucket_name"),
    env.R2_ENDPOINT?.trim() || getIntegrationSecret("r2_endpoint"),
  ]);
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("R2 storage is not configured.");
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket: bucket || "email-videos",
    endpoint: endpoint || `https://${accountId}.r2.cloudflarestorage.com`,
  };
}

export async function getR2Config(): Promise<R2Config> {
  if (cachedConfig && Date.now() - cachedConfig.at < 60_000) {
    return cachedConfig.value;
  }
  const value = loadR2Config();
  cachedConfig = { at: Date.now(), value };
  value.catch(() => {
    if (cachedConfig?.value === value) cachedConfig = null;
  });
  return value;
}

async function getR2Client(): Promise<{ client: S3Client; config: R2Config }> {
  const config = await getR2Config();
  const client = new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return { client, config };
}

export function videoPublicUrl(token: string): string {
  return `${SITE_URL}/v/${token}`;
}

export function newVideoToken(): string {
  return randomBytes(32).toString("base64url");
}

export function newVideoObjectKey(): string {
  return `videos/${randomUUID()}`;
}

export function sanitizeVideoFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "video";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "video").slice(0, 160);
}

const VIDEO_MIME_BY_EXTENSION: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  qt: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  "3gp": "video/3gpp",
  "3g2": "video/3gpp2",
  mts: "video/mp2t",
  m2ts: "video/mp2t",
  hevc: "video/hevc",
  mpg: "video/mpeg",
  mpeg: "video/mpeg",
  ogv: "video/ogg",
  wmv: "video/x-ms-wmv",
};

export function normalizeVideoContentType(filename: string, rawType: string): string | null {
  const type = (rawType || "").trim().toLowerCase();
  if (type.startsWith("video/")) return type;
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return VIDEO_MIME_BY_EXTENSION[extension] ?? null;
}

export async function createVideoUploadUrl(
  objectKey: string,
  contentType: string,
): Promise<string> {
  const { client, config } = await getR2Client();
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      ContentType: contentType,
    }),
    { expiresIn: UPLOAD_URL_TTL_SECONDS },
  );
}

export async function createVideoPlaybackUrl(objectKey: string): Promise<string> {
  const { client, config } = await getR2Client();
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      ResponseContentDisposition: "inline",
    }),
    { expiresIn: PLAYBACK_URL_TTL_SECONDS },
  );
}

export async function headVideoObject(
  objectKey: string,
): Promise<{ size: number; contentType: string | null } | null> {
  const { client, config } = await getR2Client();
  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: objectKey }),
    );
    return {
      size: Number(head.ContentLength ?? 0),
      contentType: head.ContentType ?? null,
    };
  } catch (error) {
    const name = error && typeof error === "object" ? (error as { name?: string }).name : "";
    if (name === "NotFound" || name === "NoSuchKey" || name === "404") return null;
    throw error;
  }
}

export async function deleteVideoObject(objectKey: string): Promise<void> {
  const { client, config } = await getR2Client();
  await client.send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: objectKey }),
  );
}

export async function listVideoObjects(): Promise<
  Array<{ key: string; size: number }>
> {
  const { client, config } = await getR2Client();
  const objects: Array<{ key: string; size: number }> = [];
  let token: string | undefined;
  for (;;) {
    const page = await client.send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        ContinuationToken: token,
      }),
    );
    for (const item of page.Contents ?? []) {
      if (!item.Key) continue;
      objects.push({ key: item.Key, size: Number(item.Size ?? 0) });
    }
    if (!page.IsTruncated || !page.NextContinuationToken) break;
    token = page.NextContinuationToken;
  }
  return objects;
}
