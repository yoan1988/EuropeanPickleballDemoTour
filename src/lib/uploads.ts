import { createAdminClient } from "./supabase/admin";

const MAX_SIZE = 5 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") return "image/gif";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function uploadImage(
  file: File,
  folder: "events" | "brands" | "jobs" | "network",
): Promise<{ url?: string; error?: string }> {
  if (!file || file.size === 0) return {};
  if (file.size > MAX_SIZE) {
    return { error: "Image is too large. Maximum size is 5 MB." };
  }
  const requestedExtension = MIME_EXTENSIONS[file.type];
  if (!requestedExtension) {
    return {
      error: "Unsupported image format. Use JPG, PNG, WebP or GIF.",
    };
  }
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detectedMime = detectImageMime(buffer);
  if (!detectedMime || detectedMime !== file.type) {
    return {
      error: "The uploaded file is not a valid image matching its file type.",
    };
  }
  const extension = MIME_EXTENSIONS[detectedMime];

  const supabase = createAdminClient();
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from("media").upload(path, buffer, {
    contentType: detectedMime,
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

export function mediaPathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = "/storage/v1/object/public/media/";
  const index = url.indexOf(marker);
  if (index === -1) return null;
  const encoded = url.slice(index + marker.length).split("?")[0];
  if (!encoded) return null;
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

export async function deleteMediaUrls(urls: Array<string | null | undefined>): Promise<void> {
  const paths = Array.from(
    new Set(urls.map((url) => mediaPathFromUrl(url)).filter((path): path is string => Boolean(path))),
  );
  if (paths.length === 0) return;
  const supabase = createAdminClient();
  const { error } = await supabase.storage.from("media").remove(paths);
  if (error) console.error("Media cleanup failed:", error.message);
}
