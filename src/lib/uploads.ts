import { createAdminClient } from "./supabase/admin";

const MAX_SIZE = 5 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export async function uploadImage(
  file: File,
  folder: "events" | "brands",
): Promise<{ url?: string; error?: string }> {
  if (!file || file.size === 0) return {};
  if (file.size > MAX_SIZE) {
    return { error: "Image is too large. Maximum size is 5 MB." };
  }
  const extension = MIME_EXTENSIONS[file.type];
  if (!extension) {
    return {
      error: "Unsupported image format. Use JPG, PNG, WebP, GIF or SVG.",
    };
  }

  const supabase = createAdminClient();
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const arrayBuffer = await file.arrayBuffer();

  const { error } = await supabase.storage.from("media").upload(path, arrayBuffer, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    console.error("Image upload failed:", error.message);
    return { error: "Image upload failed. Please try again." };
  }

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return { url: data.publicUrl };
}
