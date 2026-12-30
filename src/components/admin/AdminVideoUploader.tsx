"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import {
  cancelVideoUpload,
  confirmVideoUpload,
  reserveVideoUpload,
} from "@/actions/admin-videos";
import CopyVideoLinkButton from "@/components/admin/CopyVideoLinkButton";
import { MAX_VIDEO_BYTES, VIDEO_ACCEPT } from "@/lib/video-storage";

interface UploadedVideo {
  id: string;
  token: string;
  link: string;
  filename: string;
  size: number;
  contentType: string;
}

function formatBytes(bytes: number) {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function putToR2(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`R2 upload failed (HTTP ${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading to R2."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.send(file);
  });
}

export default function AdminVideoUploader({
  compact = false,
}: {
  compact?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [uploaded, setUploaded] = useState<UploadedVideo | null>(null);

  const upload = async () => {
    if (!selected || uploading) return;
    setError("");
    setUploaded(null);
    if (selected.size <= 0) {
      setError("Select a valid video file.");
      return;
    }
    if (selected.size > MAX_VIDEO_BYTES) {
      setError("Video exceeds the 60 MB maximum.");
      return;
    }
    setUploading(true);
    setProgress(0);
    let reservedId = "";
    try {
      const reserved = await reserveVideoUpload({
        filename: selected.name,
        size: selected.size,
        contentType: selected.type,
      });
      if (reserved.error || !reserved.id || !reserved.uploadUrl) {
        throw new Error(reserved.error || "Could not reserve video storage.");
      }
      reservedId = reserved.id;
      await putToR2(
        reserved.uploadUrl,
        selected,
        reserved.contentType || selected.type || "video/mp4",
        setProgress,
      );
      const confirmed = await confirmVideoUpload({ id: reserved.id });
      if (confirmed.error || !confirmed.video) {
        throw new Error(confirmed.error || "Could not verify the uploaded video.");
      }
      setUploaded(confirmed.video);
      setSelected(null);
      setProgress(100);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    } catch (uploadError) {
      if (reservedId) await cancelVideoUpload({ id: reservedId }).catch(() => undefined);
      setError(uploadError instanceof Error ? uploadError.message : "Video upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={compact ? "" : "rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"}>
      {!compact && (
        <div>
          <h2 className="font-display text-xl font-800 uppercase text-navy">Upload video</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Main admin only. One video per upload, up to 60 MB. No expiry; anyone with the link can play it.
          </p>
        </div>
      )}
      <div className="rounded-xl border border-line bg-ice/40 p-4">
        <p className="text-xs leading-relaxed text-muted">
          Standard phone video formats are accepted. MP4 H.264/AAC plays in all browsers; MOV/HEVC may not play in every browser.
          Upload, then copy the generated link and paste it into your email message.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={VIDEO_ACCEPT}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setSelected(file);
              setError("");
              setUploaded(null);
            }}
            disabled={uploading}
            className="block min-w-0 flex-1 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy"
          />
          <button
            type="button"
            onClick={upload}
            disabled={!selected || uploading}
            className="btn btn-primary btn-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            {uploading ? "Uploading…" : "Upload video"}
          </button>
        </div>
        {selected && !uploading && (
          <p className="mt-2 text-xs text-muted">
            {selected.name} · {formatBytes(selected.size)}
          </p>
        )}
        {uploading && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-white">
              <span className="block h-full rounded-full bg-brand-ink transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1 text-xs font-600 text-navy">Uploading… {progress}%</p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-600 text-red-700">
            {error}
          </p>
        )}
        {uploaded && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="flex items-center gap-1.5 text-xs font-700 uppercase tracking-[0.06em] text-emerald-800">
              <CheckCircle2 size={15} /> Video ready
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                readOnly
                value={uploaded.link}
                aria-label="Video link"
                className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-navy"
              />
              <CopyVideoLinkButton link={uploaded.link} />
            </div>
            <p className="mt-1.5 text-xs text-emerald-900/80">
              {uploaded.filename} · {formatBytes(uploaded.size)} — copy this link and paste it into the email body.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
