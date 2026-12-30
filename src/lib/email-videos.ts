import { createAdminClient } from "@/lib/supabase/admin";
import {
  MAX_VIDEO_BYTES,
  VIDEO_STORAGE_CAP_BYTES,
  deleteVideoObject,
  headVideoObject,
  listVideoObjects,
  newVideoObjectKey,
  newVideoToken,
  sanitizeVideoFilename,
  videoPublicUrl,
} from "@/lib/video-storage";

export interface EmailVideoRow {
  id: string;
  token: string;
  r2_object_key: string;
  original_filename: string;
  content_type: string;
  reserved_size_bytes: number;
  actual_size_bytes: number | null;
  status: "pending" | "ready" | "failed" | "deleted";
  created_by_email: string | null;
  created_at: string;
  uploaded_at: string | null;
  deleted_at: string | null;
}

export interface AdminVideoItem extends EmailVideoRow {
  link: string | null;
}

export interface VideoUsage {
  usedBytes: number;
  readyBytes: number;
  pendingBytes: number;
  readyCount: number;
  pendingCount: number;
  capBytes: number;
  remainingBytes: number;
}

export const STALE_PENDING_MINUTES = 120;

function storageCapMessage(): string {
  return "Video storage limit reached: the 9 GB R2 cap would be exceeded. Delete old videos before uploading another.";
}

function mapReserveError(message: string): string {
  if (/VIDEO_STORAGE_CAP/i.test(message)) return storageCapMessage();
  if (/INVALID_VIDEO_SIZE/i.test(message)) return "Video must be between 1 byte and 60 MB.";
  return "Could not reserve storage for this video. Please try again.";
}

export async function reserveEmailVideo({
  filename,
  contentType,
  size,
  createdByEmail,
}: {
  filename: string;
  contentType: string;
  size: number;
  createdByEmail: string | null;
}): Promise<{ video?: EmailVideoRow; error?: string }> {
  if (!Number.isFinite(size) || size <= 0 || size > MAX_VIDEO_BYTES) {
    return { error: "Video must be larger than 0 bytes and no more than 60 MB." };
  }
  const admin = createAdminClient();
  const token = newVideoToken();
  const objectKey = newVideoObjectKey();
  const { data, error } = await admin.rpc("reserve_email_video", {
    p_token: token,
    p_object_key: objectKey,
    p_filename: sanitizeVideoFilename(filename),
    p_content_type: contentType,
    p_size: Math.trunc(size),
    p_cap: VIDEO_STORAGE_CAP_BYTES,
    p_created_by: createdByEmail,
  });
  if (error) {
    console.error("Video reservation failed:", error.message);
    return { error: mapReserveError(error.message) };
  }
  const row = (Array.isArray(data) ? data[0] : data) as EmailVideoRow | null;
  if (!row) return { error: "Could not reserve storage for this video. Please try again." };
  return { video: row };
}

export async function confirmEmailVideo(
  id: string,
): Promise<{ video?: EmailVideoRow; error?: string }> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();
  const row = data as EmailVideoRow | null;
  if (!row) return { error: "Pending video upload not found." };

  let head: { size: number; contentType: string | null } | null = null;
  try {
    head = await headVideoObject(row.r2_object_key);
  } catch (error) {
    console.error("Video head failed:", error);
    return { error: "Could not verify the uploaded video. Please try again." };
  }
  if (!head || head.size <= 0) {
    await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
    return { error: "Uploaded video was not found in R2." };
  }
  if (head.size > MAX_VIDEO_BYTES) {
    await deleteVideoObject(row.r2_object_key).catch(() => undefined);
    await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
    return { error: "Video exceeds the 60 MB maximum and was rejected." };
  }

  const { data: confirmed, error } = await admin.rpc("confirm_email_video", {
    p_id: row.id,
    p_actual_size: head.size,
    p_cap: VIDEO_STORAGE_CAP_BYTES,
  });
  if (error) {
    console.error("Video confirmation failed:", error.message);
    await deleteVideoObject(row.r2_object_key).catch(() => undefined);
    await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
    return { error: mapReserveError(error.message) };
  }
  const result = (Array.isArray(confirmed) ? confirmed[0] : confirmed) as EmailVideoRow | null;
  if (!result) {
    await deleteVideoObject(row.r2_object_key).catch(() => undefined);
    await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
    return { error: "Could not confirm the uploaded video." };
  }
  return { video: result };
}

export async function cancelEmailVideo(id: string): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();
  const row = data as EmailVideoRow | null;
  if (!row) return;
  await deleteVideoObject(row.r2_object_key).catch(() => undefined);
  await admin
    .from("email_videos")
    .update({ status: "failed" })
    .eq("id", row.id)
    .eq("status", "pending");
}

export async function deleteEmailVideoById(
  id: string,
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  const row = data as EmailVideoRow | null;
  if (!row) return { error: "Video not found." };
  if (row.status === "deleted") return {};
  try {
    await deleteVideoObject(row.r2_object_key);
  } catch (error) {
    console.error("Video delete storage error:", error);
    return { error: "Could not delete the video from R2. Please try again." };
  }
  const { error } = await admin
    .from("email_videos")
    .update({ status: "deleted", deleted_at: new Date().toISOString() })
    .eq("id", row.id);
  if (error) {
    console.error("Video delete DB error:", error.message);
    return { error: "Could not update the video record." };
  }
  return {};
}

export async function cleanupStalePendingVideos(): Promise<number> {
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - STALE_PENDING_MINUTES * 60_000).toISOString();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .eq("status", "pending")
    .lt("created_at", cutoff);
  const rows = (data ?? []) as EmailVideoRow[];
  let cleaned = 0;
  for (const row of rows) {
    await deleteVideoObject(row.r2_object_key).catch(() => undefined);
    const { error } = await admin
      .from("email_videos")
      .update({ status: "failed" })
      .eq("id", row.id)
      .eq("status", "pending");
    if (!error) cleaned += 1;
  }
  return cleaned;
}

export async function getVideoByToken(token: string): Promise<EmailVideoRow | null> {
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(token)) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .eq("token", token)
    .eq("status", "ready")
    .maybeSingle();
  return (data as EmailVideoRow | null) ?? null;
}

export async function listAdminVideos(): Promise<{
  videos: AdminVideoItem[];
  usage: VideoUsage;
}> {
  await cleanupStalePendingVideos();
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_videos")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);
  const rows = (data ?? []) as EmailVideoRow[];
  const videos = rows.map((row) => ({
    ...row,
    link: row.status === "ready" ? videoPublicUrl(row.token) : null,
  }));
  return { videos, usage: usageFromRows(rows) };
}

export function usageFromRows(rows: EmailVideoRow[]): VideoUsage {
  let readyBytes = 0;
  let pendingBytes = 0;
  let readyCount = 0;
  let pendingCount = 0;
  for (const row of rows) {
    if (row.status === "ready") {
      readyBytes += Number(row.actual_size_bytes ?? row.reserved_size_bytes ?? 0);
      readyCount += 1;
    } else if (row.status === "pending") {
      pendingBytes += Number(row.reserved_size_bytes ?? 0);
      pendingCount += 1;
    }
  }
  const usedBytes = readyBytes + pendingBytes;
  return {
    usedBytes,
    readyBytes,
    pendingBytes,
    readyCount,
    pendingCount,
    capBytes: VIDEO_STORAGE_CAP_BYTES,
    remainingBytes: Math.max(0, VIDEO_STORAGE_CAP_BYTES - usedBytes),
  };
}

export interface ReconcileResult {
  orphanObjectsDeleted: number;
  missingVideosMarkedFailed: number;
  sizesUpdated: number;
  stalePendingCleaned: number;
}

export async function reconcileVideoStorage(): Promise<ReconcileResult> {
  const admin = createAdminClient();
  const stalePendingCleaned = await cleanupStalePendingVideos();
  const [objects, dbResult] = await Promise.all([
    listVideoObjects(),
    admin.from("email_videos").select("*"),
  ]);
  if (dbResult.error) throw new Error(dbResult.error.message);
  const rows = (dbResult.data ?? []) as EmailVideoRow[];
  const rowByKey = new Map(rows.map((row) => [row.r2_object_key, row]));
  const objectByKey = new Map(objects.map((item) => [item.key, item]));
  let orphanObjectsDeleted = 0;
  let missingVideosMarkedFailed = 0;
  let sizesUpdated = 0;

  for (const object of objects) {
    const row = rowByKey.get(object.key);
    if (!row || row.status === "failed" || row.status === "deleted") {
      await deleteVideoObject(object.key).catch(() => undefined);
      orphanObjectsDeleted += 1;
      continue;
    }
    if (row.status === "ready") {
      if (object.size > MAX_VIDEO_BYTES) {
        await deleteVideoObject(object.key).catch(() => undefined);
        await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
        sizesUpdated += 1;
      } else if (row.actual_size_bytes !== object.size) {
        await admin
          .from("email_videos")
          .update({ actual_size_bytes: object.size })
          .eq("id", row.id);
        sizesUpdated += 1;
      }
    }
  }

  for (const row of rows) {
    if (row.status === "ready" && !objectByKey.has(row.r2_object_key)) {
      await admin.from("email_videos").update({ status: "failed" }).eq("id", row.id);
      missingVideosMarkedFailed += 1;
    }
  }

  return {
    orphanObjectsDeleted,
    missingVideosMarkedFailed,
    sizesUpdated,
    stalePendingCleaned,
  };
}
