"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  cancelEmailVideo,
  cleanupStalePendingVideos,
  confirmEmailVideo,
  deleteEmailVideoById,
  reconcileVideoStorage,
  reserveEmailVideo,
} from "@/lib/email-videos";
import {
  MAX_VIDEO_BYTES,
  createVideoUploadUrl,
  normalizeVideoContentType,
  sanitizeVideoFilename,
  videoPublicUrl,
} from "@/lib/video-storage";

export interface ReserveVideoUploadResult {
  error?: string;
  id?: string;
  uploadUrl?: string;
  contentType?: string;
  token?: string;
}

export async function reserveVideoUpload(input: {
  filename: string;
  size: number;
  contentType: string;
}): Promise<ReserveVideoUploadResult> {
  const user = await requireAdmin();
  const filename = sanitizeVideoFilename(String(input.filename ?? ""));
  const size = Number(input.size);
  if (!filename) return { error: "Select a video file." };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_VIDEO_BYTES) {
    return { error: "Video must be larger than 0 bytes and no more than 60 MB." };
  }
  const contentType = normalizeVideoContentType(filename, String(input.contentType ?? ""));
  if (!contentType) {
    return { error: "Select a video file (MP4, MOV, M4V, WebM and other standard video formats are accepted)." };
  }
  try {
    await cleanupStalePendingVideos();
  } catch (error) {
    console.error("Stale video cleanup error:", error);
  }
  const reserved = await reserveEmailVideo({
    filename,
    contentType,
    size: Math.trunc(size),
    createdByEmail: user.email ?? null,
  });
  if (reserved.error || !reserved.video) {
    return { error: reserved.error ?? "Could not reserve storage for this video." };
  }
  try {
    const uploadUrl = await createVideoUploadUrl(
      reserved.video.r2_object_key,
      reserved.video.content_type,
    );
    return {
      id: reserved.video.id,
      token: reserved.video.token,
      contentType: reserved.video.content_type,
      uploadUrl,
    };
  } catch (error) {
    console.error("R2 presign error:", error);
    await cancelEmailVideo(reserved.video.id);
    return { error: "Video storage is not available right now. Please try again." };
  }
}

export async function confirmVideoUpload(input: { id: string }): Promise<{
  error?: string;
  video?: {
    id: string;
    token: string;
    link: string;
    filename: string;
    size: number;
    contentType: string;
  };
}> {
  await requireAdmin();
  const id = String(input.id ?? "").trim();
  if (!id) return { error: "Missing video upload." };
  const confirmed = await confirmEmailVideo(id);
  if (confirmed.error || !confirmed.video) {
    return { error: confirmed.error ?? "Could not confirm the uploaded video." };
  }
  revalidatePath("/admin/videos");
  return {
    video: {
      id: confirmed.video.id,
      token: confirmed.video.token,
      link: videoPublicUrl(confirmed.video.token),
      filename: confirmed.video.original_filename,
      size: Number(confirmed.video.actual_size_bytes ?? confirmed.video.reserved_size_bytes),
      contentType: confirmed.video.content_type,
    },
  };
}

export async function cancelVideoUpload(input: { id: string }): Promise<void> {
  await requireAdmin();
  const id = String(input.id ?? "").trim();
  if (id) await cancelEmailVideo(id);
}

export async function deleteEmailVideo(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) redirect("/admin/videos?error=missing");
  const result = await deleteEmailVideoById(id);
  revalidatePath("/admin/videos");
  if (result.error) redirect(`/admin/videos?error=${encodeURIComponent(result.error)}`);
  redirect("/admin/videos?deleted=1");
}

export async function reconcileVideoStorageAction(): Promise<void> {
  await requireAdmin();
  let params: URLSearchParams;
  try {
    const result = await reconcileVideoStorage();
    revalidatePath("/admin/videos");
    params = new URLSearchParams({
      reconciled: "1",
      orphan: String(result.orphanObjectsDeleted),
      missing: String(result.missingVideosMarkedFailed),
      resized: String(result.sizesUpdated),
      stale: String(result.stalePendingCleaned),
    });
  } catch (error) {
    console.error("Video reconciliation failed:", error);
    redirect("/admin/videos?error=reconcile");
  }
  redirect(`/admin/videos?${params.toString()}`);
}
