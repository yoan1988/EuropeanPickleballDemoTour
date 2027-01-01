import { getVideoByToken } from "@/lib/email-videos";
import { createVideoPlaybackUrl } from "@/lib/video-storage";

export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 120;
const buckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return (
    forwarded.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

function allowRequest(ip: string): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [key, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(key);
    }
  }
  const current = buckets.get(ip);
  if (!current || current.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (current.count >= RATE_MAX_REQUESTS) return false;
  current.count += 1;
  return true;
}

function noIndexHeaders(extra?: Record<string, string>): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    ...extra,
  });
  return headers;
}

function messagePage(status: number, title: string, message: string): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title}</title></head><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0d2650;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px"><div style="max-width:520px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;text-align:center"><h1 style="margin:0;font-size:24px">${title}</h1><p style="margin:12px 0 0;color:#5b6675;line-height:1.6">${message}</p></div></body></html>`;
  return new Response(html, {
    status,
    headers: noIndexHeaders({ "Content-Type": "text/html; charset=utf-8" }),
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const ip = clientIp(request);
  if (!allowRequest(ip)) {
    return messagePage(429, "Too many requests", "Please wait a moment and try again.");
  }
  const { token } = await params;
  try {
    const video = await getVideoByToken(token);
    if (!video) {
      return messagePage(404, "Video unavailable", "This video link is invalid or the video was deleted.");
    }
    const signedUrl = await createVideoPlaybackUrl(video.r2_object_key);
    return new Response(null, {
      status: 307,
      headers: noIndexHeaders({ Location: signedUrl }),
    });
  } catch (error) {
    console.error("Video playback route error:", error);
    return messagePage(503, "Video temporarily unavailable", "Please try again in a moment.");
  }
}
