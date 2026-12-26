import { formatDateTime } from "@/lib/format";
import { rejectedSubmissionLabel } from "@/lib/brand-alerts";
import type { BrandSubmission } from "@/lib/types";

export default function BrandRejectedNotice({
  items,
  actionNote,
}: {
  items: BrandSubmission[];
  actionNote: string;
}) {
  if (items.length === 0) return null;
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6">
      <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-amber-800">
        Needs correction
      </p>
      <h2 className="mt-1 font-display text-xl font-800 uppercase text-navy">
        {items.length === 1 ? "1 request was not approved" : `${items.length} requests were not approved`}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-amber-950/80">{actionNote}</p>
      <div className="mt-4 space-y-2">
        {items.map((submission) => (
          <article key={submission.id} className="needs-action rounded-xl border border-amber-300 bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-600 text-navy">{rejectedSubmissionLabel(submission)}</p>
              <p className="text-xs text-muted">
                {formatDateTime(submission.reviewed_at ?? submission.created_at)}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-line text-amber-900">
              Admin note: {submission.admin_note?.trim() || "No reason provided."}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
