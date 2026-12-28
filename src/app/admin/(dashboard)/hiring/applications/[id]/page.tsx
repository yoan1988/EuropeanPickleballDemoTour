import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Mail, MapPin, Phone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import {
  APPLICATION_STATUS_LABELS,
  applicationOffer,
  getApplicationCvSignedUrl,
  getJobApplication,
} from "@/lib/hiring";
import { updateJobApplication } from "@/actions/hiring";
import AdminAlert from "@/components/admin/AdminAlert";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Job application", robots: { index: false, follow: false } };

const STATUSES = ["new", "reviewing", "shortlisted", "rejected", "hired"] as const;

export default async function AdminJobApplicationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const application = await getJobApplication(id);
  if (!application) notFound();
  const offer = applicationOffer(application);
  const cvUrl = await getApplicationCvSignedUrl(application.cv_path);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/hiring?tab=applications" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to applications
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">{application.full_name}</h1>
        <p className="mt-2 text-sm text-muted">
          Application for <strong className="text-navy">{offer?.title ?? "Job offer"}</strong> · received {formatDateTime(application.created_at)}
        </p>
      </div>

      {query.saved && <AdminAlert tone="success">Application updated.</AdminAlert>}
      {query.error && <AdminAlert tone="error">Could not update the application. Please try again.</AdminAlert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 lg:col-span-8">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Candidate details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Email</dt>
                <dd className="mt-1 break-all text-navy">
                  <a href={`mailto:${application.email}`} className="inline-flex items-center gap-1.5 font-600 text-brand-ink underline underline-offset-2">
                    <Mail size={14} /> {application.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">WhatsApp number</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-navy">{application.phone ? <><Phone size={14} /> {application.phone}</> : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Country</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-navy">{application.country || (!application.city && application.location) ? <><MapPin size={14} /> {application.country || application.location}</> : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">City</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-navy">{application.city ? <><MapPin size={14} /> {application.city}</> : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Instagram account</dt>
                <dd className="mt-1 text-navy">{application.instagram_account || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">TikTok account</dt>
                <dd className="mt-1 text-navy">{application.tiktok_account || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Plays pickleball</dt>
                <dd className="mt-1 text-navy">{application.plays_pickleball === true ? "Yes" : application.plays_pickleball === false ? "No" : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">DUPR (doubles or singles)</dt>
                <dd className="mt-1 text-navy">{application.plays_pickleball === false ? "Not applicable" : application.dupr_rating !== null && application.dupr_rating !== undefined && application.dupr_rating !== "" ? String(application.dupr_rating) : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Offer</dt>
                <dd className="mt-1 text-navy">{offer?.title ?? "—"}</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-line pt-5">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Cover note</h2>
            {application.cover_note ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy">{application.cover_note}</p>
            ) : (
              <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-muted">No cover note provided.</p>
            )}
          </div>

          <div className="border-t border-line pt-5">
            <h2 className="font-display text-xl font-800 uppercase text-navy">CV / résumé</h2>
            {cvUrl ? (
              <a href={cvUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm mt-3">
                <Download size={15} /> Download {application.cv_filename ?? "CV"}
              </a>
            ) : application.cv_filename ? (
              <p className="mt-3 text-sm text-muted">CV file could not be signed for download. Filename: {application.cv_filename}</p>
            ) : (
              <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-muted">No CV uploaded.</p>
            )}
            <p className="mt-2 text-xs text-muted">Download link is private and expires after 10 minutes.</p>
          </div>
        </section>

        <aside className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 lg:col-span-4">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Review</h2>
          <form action={updateJobApplication} className="space-y-4">
            <input type="hidden" name="application_id" value={application.id} />
            <div>
              <label className="admin-label" htmlFor="app-status">Status</label>
              <select id="app-status" name="status" defaultValue={application.status} className="admin-input">
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{APPLICATION_STATUS_LABELS[status]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="app-note">Internal note</label>
              <textarea id="app-note" name="admin_note" rows={8} defaultValue={application.admin_note ?? ""} className="admin-input" placeholder="Interview notes, follow-up..." />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Save review</button>
          </form>
          <p className="text-xs text-muted">Visible only to main admins. The candidate is not notified of status changes.</p>
        </aside>
      </div>
    </div>
  );
}
