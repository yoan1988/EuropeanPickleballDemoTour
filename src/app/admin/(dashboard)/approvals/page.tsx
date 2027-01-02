import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import { requireAdmin } from "@/lib/auth";
import Image from "next/image";
import { CheckCircle2, ClipboardCheck, XCircle } from "lucide-react";
import { reviewSubmission } from "@/actions/admin-approvals";
import { getAllPendingSubmissions, getAllSubmissionHistory, payloadString, payloadStringArray } from "@/lib/brand-portal";
import { normalizeSpecs } from "@/lib/specs";
import { normalizePlayStyle } from "@/lib/paddles";
import { normalizeAthletes, instagramUrl } from "@/lib/athletes";
import { richTextForDisplay } from "@/lib/rich-text";
import { formatDateTime } from "@/lib/format";
import type { BrandSubmission, SubmissionType } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Approvals",
  robots: { index: false, follow: false },
};

const TYPE_LABELS: Record<SubmissionType, string> = {
  profile: "Brand page update",
  product_create: "New paddle",
  product_update: "Paddle update",
  product_delete: "Revoke paddle from demo",
  offer_create: "New offer",
  offer_update: "Offer update",
  offer_delete: "Offer deletion",
  athletes: "Brand athletes update",
};

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[0.65rem] font-700 uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-0.5 whitespace-pre-line text-sm text-navy">{value}</p>
    </div>
  );
}

function RichDetail({
  label,
  html,
}: {
  label: string;
  html: string | null | undefined;
}) {
  if (!html) return null;
  return (
    <div>
      <p className="text-[0.65rem] font-700 uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <div
        className="rich-text mt-0.5 text-sm text-navy"
        dangerouslySetInnerHTML={{ __html: richTextForDisplay(html) }}
      />
    </div>
  );
}

function ImagePreviewList({ label, urls }: { label: string; urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <div>
      <p className="text-[0.65rem] font-700 uppercase tracking-[0.12em] text-muted">
        {label} ({urls.length})
      </p>
      <div className="mt-1 flex flex-wrap gap-2">
        {urls.map((url, index) => (
          <Image
            key={`${url}-${index}`}
            src={url}
            alt={`${label} ${index + 1}`}
            width={180}
            height={120}
            className="h-24 w-auto max-w-[200px] rounded-lg border border-line bg-ice object-contain p-1"
          />
        ))}
      </div>
    </div>
  );
}

function ImagePreview({ url, label }: { url: string; label: string }) {
  if (!url) return null;
  return (
    <div>
      <p className="text-[0.65rem] font-700 uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <Image
        src={url}
        alt={label}
        width={240}
        height={150}
        className="mt-1 h-28 w-auto max-w-[240px] rounded-lg border border-line bg-ice object-contain p-1"
      />
    </div>
  );
}

function SubmissionPayload({ submission }: { submission: BrandSubmission }) {
  const p = submission.payload ?? {};
  if (submission.type === "profile") {
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Detail label="Description" value={payloadString(p, "description")} />
        <Detail label="Website" value={payloadString(p, "website_url")} />
        <ImagePreview url={payloadString(p, "logo_url")} label="Logo" />
      </div>
    );
  }
  if (submission.type === "athletes") {
    const athletes = normalizeAthletes(p.athletes);
    return (
      <div className="mt-4">
        {athletes.length === 0 ? (
          <p className="text-sm text-muted">No athletes (section hidden publicly).</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {athletes.map((athlete) => (
              <div key={athlete.id} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative aspect-[16/10] bg-ice">
                  <Image
                    src={athlete.photo_url}
                    alt={athlete.name}
                    fill
                    sizes="300px"
                    className="object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="font-display text-lg font-800 uppercase leading-tight text-navy">
                    {athlete.name}
                  </p>
                  <a
                    href={instagramUrl(athlete.instagram)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-sm font-600 text-brand hover:underline"
                  >
                    @{athlete.instagram}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  if (submission.type === "product_delete") {
    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Detail label="Demo paddle" value={payloadString(p, "demo_model")} />
        <Detail label="Product name" value={payloadString(p, "product_name")} />
      </div>
    );
  }
  if (submission.type === "offer_delete") {
    return (
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Detail label="Offer to delete" value={payloadString(p, "title")} />
        <Detail label="Code" value={payloadString(p, "code")} />
      </div>
    );
  }
  if (submission.type === "offer_create" || submission.type === "offer_update") {
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Detail label="Title" value={payloadString(p, "title")} />
        <Detail label="Code type" value={payloadString(p, "code_type") || "discount"} />
        <Detail label="Code" value={payloadString(p, "code")} />
        <Detail label="Description" value={payloadString(p, "description")} />
        <Detail label="Expires" value={payloadString(p, "expires_at") || "No expiry"} />
        <Detail label="Active" value={p.active === false ? "No" : "Yes"} />
      </div>
    );
  }
  const images = payloadStringArray(p, "image_urls");
  const specs = normalizeSpecs(p.specifications);
  const specRows = Object.entries(specs);
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <Detail label="Paddle name" value={payloadString(p, "name")} />
      <Detail label="Demo paddle" value={payloadString(p, "demo_model")} />
      <Detail
        label="Playing style"
        value={
          normalizePlayStyle(p.play_style) === "all_court"
            ? "All-Court"
            : normalizePlayStyle(p.play_style) === "power"
              ? "Power"
              : normalizePlayStyle(p.play_style) === "control"
                ? "Control"
                : "Not selected"
        }
      />
      <RichDetail label="Description" html={payloadString(p, "description")} />
      <Detail label="Product URL" value={payloadString(p, "product_url")} />
      {specRows.length > 0 && (
        <div className="sm:col-span-2">
          <p className="text-[0.65rem] font-700 uppercase tracking-[0.12em] text-muted">
            Technical specifications
          </p>
          <table className="mt-1 w-full max-w-xl text-left text-sm">
            <tbody className="divide-y divide-line rounded-lg border border-line">
              {specRows.map(([key, value]) => (
                <tr key={key}>
                  <td className="px-3 py-1.5 text-muted">{key}</td>
                  <td className="px-3 py-1.5 font-600 text-navy">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <RichDetail
        label="Technologies & features"
        html={payloadString(p, "features")}
      />
      <ImagePreviewList
        label="Paddle images"
        urls={
          images.length > 0
            ? images
            : payloadString(p, "image_url")
              ? [payloadString(p, "image_url")]
              : []
        }
      />
    </div>
  );
}

export default async function AdminApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string; brand?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [submissions, history] = await Promise.all([
    getAllPendingSubmissions(),
    getAllSubmissionHistory(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Brand content control
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Approvals
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Brand portal submissions stay private until approved here. Approving
          applies the change to the public brand page; rejecting discards it.
        </p>
      </div>

      <AdminTabs
        ariaLabel="Brands workspace"
        tabs={[
          { href: "/admin/brands", label: "Brands" },
          { href: "/admin/paddles", label: "Paddles" },
          { href: "/admin/approvals", label: "Approvals", active: true, badge: submissions.length },
        ]}
      />

      {params.done === "approved" && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Submission approved{params.brand ? ` for ${params.brand}` : ""} and published.
        </div>
      )}
      {params.done === "rejected" && (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-ice px-4 py-3 text-sm font-500 text-muted">
          <XCircle size={17} />
          Submission rejected. The brand will see it was not approved.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {params.error}
        </div>
      )}

      {submissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <ClipboardCheck size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No pending approvals
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            New brand page edits, paddle submissions and offers from brand
            portals will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((submission) => {
            const brand = submission.brands;
            return (
              <article
                key={submission.id}
                className="needs-action rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand">
                        {TYPE_LABELS[submission.type]}
                      </span>
                      <span className="rounded-lg bg-[#EBED00]/20 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-navy">
                        Pending
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
                      {brand?.name ?? "Brand"}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Submitted {formatDateTime(submission.created_at)}
                    </p>
                  </div>
                </div>

                <SubmissionPayload submission={submission} />

                <form
                  action={reviewSubmission}
                  className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center"
                >
                  <input type="hidden" name="submission_id" value={submission.id} />
                  <input
                    type="text"
                    name="admin_note"
                    placeholder="Optional note for the brand (rejection reason…)"
                    className="admin-input flex-1"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      name="decision"
                      value="approve"
                      className="btn btn-primary btn-sm"
                    >
                      <CheckCircle2 size={16} />
                      Approve &amp; publish
                    </button>
                    <button
                      type="submit"
                      name="decision"
                      value="reject"
                      className="btn btn-secondary btn-sm"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </div>
                </form>
              </article>
            );
          })}
        </div>
      )}
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Submission history</h2>
        <p className="mt-1 text-sm text-muted">Latest brand submissions, including approved and rejected changes.</p>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No submissions yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-line text-sm">
            {history.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <p className="font-600 text-navy">{item.brand_name || "Brand"} — {TYPE_LABELS[item.type as SubmissionType] ?? item.type}</p>
                  {item.rejection_reason && item.status === "rejected" && (
                    <p className="mt-0.5 text-xs text-red-700">Reason: {item.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-ice px-2 py-0.5 font-700 uppercase text-navy">{item.status}</span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
