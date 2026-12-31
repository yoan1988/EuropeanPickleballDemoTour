import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listAdminVideos, type AdminVideoItem } from "@/lib/email-videos";
import {
  deleteEmailVideo,
  reconcileVideoStorageAction,
} from "@/actions/admin-videos";
import AdminVideoUploader from "@/components/admin/AdminVideoUploader";
import CopyVideoLinkButton from "@/components/admin/CopyVideoLinkButton";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Videos",
  robots: { index: false, follow: false },
};

function formatBytes(bytes: number) {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function statusBadge(video: AdminVideoItem) {
  if (video.status === "ready") {
    return <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-emerald-700">Ready</span>;
  }
  if (video.status === "pending") {
    return <span className="rounded-full bg-amber-100 px-2.5 py-1 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-amber-800">Pending</span>;
  }
  if (video.status === "deleted") {
    return <span className="rounded-full bg-ice px-2.5 py-1 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-muted">Deleted</span>;
  }
  return <span className="rounded-full bg-red-100 px-2.5 py-1 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-red-700">Failed</span>;
}

export default async function AdminVideosPage({
  searchParams,
}: {
  searchParams: Promise<{
    deleted?: string;
    error?: string;
    reconciled?: string;
    orphan?: string;
    missing?: string;
    resized?: string;
    stale?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const { videos, usage } = await listAdminVideos();
  const visibleVideos = videos.filter((video) => video.status === "ready" || video.status === "pending");
  const historyVideos = videos.filter((video) => video.status === "failed" || video.status === "deleted").slice(0, 20);
  const percent = Math.min(100, (usage.usedBytes / usage.capBytes) * 100);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Mailbox</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Videos</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Main admin only. Upload a video, copy its public link, and paste the link into Compose or Reply emails. Links never expire and work for anyone who has the link. Videos remain until you delete them.
        </p>
      </div>

      <AdminTabs
        ariaLabel="Mailbox workspace"
        tabs={[
          { href: "/admin/emails", label: "Mailbox" },
          { href: "/admin/videos", label: "Video links", active: true },
        ]}
      />

      {params.deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} /> Video deleted and its link is no longer valid.
        </div>
      )}
      {params.reconciled && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          Storage reconciled: {params.orphan ?? 0} orphan objects removed, {params.missing ?? 0} missing videos marked failed, {params.resized ?? 0} sizes updated, {params.stale ?? 0} stale pending cleared.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-700 text-red-700">
          {params.error === "reconcile" ? "Could not reconcile video storage. Please try again." : decodeURIComponent(params.error)}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Storage usage</h2>
            <p className="mt-1 text-sm text-muted">Hard bucket cap: 9 GB. Pending uploads count against the cap.</p>
          </div>
          <form action={reconcileVideoStorageAction}>
            <button type="submit" className="btn btn-secondary btn-sm">
              <RefreshCw size={15} /> Reconcile storage
            </button>
          </form>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-ice">
          <span className="block h-full rounded-full bg-brand-ink transition-all" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.06em] text-muted">Used</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{formatBytes(usage.usedBytes)}</p>
            <p className="text-xs text-muted">of {formatBytes(usage.capBytes)}</p>
          </div>
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.06em] text-muted">Remaining</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{formatBytes(usage.remainingBytes)}</p>
          </div>
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.06em] text-muted">Ready videos</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{usage.readyCount}</p>
          </div>
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.06em] text-muted">Pending uploads</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{usage.pendingCount}</p>
          </div>
        </div>
      </section>

      <AdminVideoUploader />

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Video links</h2>
            <p className="mt-1 text-sm text-muted">Copy a link and paste it into the email body where you want the video link to appear.</p>
          </div>
          <p className="text-xs text-muted">{visibleVideos.length} stored</p>
        </div>
        {visibleVideos.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-ice/50 px-4 py-8 text-center text-sm text-muted">
            No videos uploaded yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {visibleVideos.map((video) => (
              <article key={video.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-all font-600 text-navy">{video.original_filename}</p>
                      {statusBadge(video)}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {formatBytes(Number(video.actual_size_bytes ?? video.reserved_size_bytes))} · uploaded {new Date(video.created_at).toLocaleString("en-GB")}
                      {video.created_by_email ? ` · by ${video.created_by_email}` : ""}
                    </p>
                    {video.link ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          readOnly
                          value={video.link}
                          aria-label={`Video link for ${video.original_filename}`}
                          className="min-w-0 flex-1 rounded-lg border border-line bg-ice px-3 py-2 font-mono text-xs text-navy"
                        />
                        <CopyVideoLinkButton link={video.link} />
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted">Waiting for upload confirmation.</p>
                    )}
                  </div>
                  {(video.status === "ready" || video.status === "pending") && (
                    <form action={deleteEmailVideo}>
                      <input type="hidden" name="id" value={video.id} />
                      <ConfirmSubmitButton
                        message={`Delete "${video.original_filename}" from R2? Its link will stop working immediately.`}
                        ariaLabel={`Delete ${video.original_filename}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {historyVideos.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Recent failed / deleted</h2>
          <ul className="mt-3 divide-y divide-line text-xs">
            {historyVideos.map((video) => (
              <li key={video.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="break-all font-600 text-navy">{video.original_filename}</span>
                <span className="flex items-center gap-2">{statusBadge(video)}<span className="text-muted">{formatBytes(Number(video.actual_size_bytes ?? video.reserved_size_bytes))}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
