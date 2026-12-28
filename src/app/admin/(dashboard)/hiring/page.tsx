import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Briefcase, ExternalLink, MapPin, Plus, Trash2, Users } from "lucide-react";
import AdminAlert from "@/components/admin/AdminAlert";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import JobOfferForm from "@/components/admin/JobOfferForm";
import { createJobOffer, deleteJobOffer, setJobOfferStatus } from "@/actions/hiring";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_STYLES,
  EMPLOYMENT_TYPE_LABELS,
  JOB_OFFER_STATUS_LABELS,
  WORK_MODE_LABELS,
  applicationOffer,
  getAllJobOffers,
  jobOfferLocationLabel,
  getJobApplicationCountsByOffer,
  getJobApplications,
  isOfferPubliclyOpen,
  type ApplicationStatus,
} from "@/lib/hiring";
import { formatDateTime } from "@/lib/format";
import { getRegions } from "@/lib/regions";
import { getMarketCountries } from "@/lib/event-pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Hiring", robots: { index: false, follow: false } };

const PAGE_SIZE = 30;
const APPLICATION_STATUSES: ApplicationStatus[] = ["new", "reviewing", "shortlisted", "rejected", "hired"];

const STATUS_META = {
  draft: "bg-slate-100 text-slate-600",
  open: "bg-emerald-100 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
} as const;

export default async function AdminHiringPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    status?: string;
    offer?: string;
    q?: string;
    page?: string;
    created?: string;
    updated?: string;
    deleted?: string;
    error?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = params.tab === "applications" ? "applications" : "offers";
  const q = (params.q ?? "").trim();
  const offerFilter = params.offer ?? "";
  const statusFilter = APPLICATION_STATUSES.includes(params.status as ApplicationStatus) ? (params.status as ApplicationStatus) : "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const [offers, counts, applications, regions, countries] = await Promise.all([
    getAllJobOffers(),
    getJobApplicationCountsByOffer(),
    tab === "applications"
      ? getJobApplications({ offerId: offerFilter || undefined, status: statusFilter, q })
      : Promise.resolve([]),
    getRegions(),
    getMarketCountries(),
  ]);
  const locationOptions = Array.from(
    new Set([...regions.map((region) => region.name), ...countries.map((country) => country.name)]),
  ).sort((a, b) => a.localeCompare(b));
  const totalApplications = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const pages = Math.max(1, Math.ceil(applications.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageApplications = applications.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const buildHref = (next: { tab?: string; status?: string; offer?: string; q?: string; page?: number }) => {
    const search = new URLSearchParams();
    const nextTab = next.tab ?? tab;
    if (nextTab === "applications") search.set("tab", "applications");
    const nextStatus = next.status ?? statusFilter;
    if (nextStatus) search.set("status", nextStatus);
    const nextOffer = next.offer ?? offerFilter;
    if (nextOffer) search.set("offer", nextOffer);
    const nextQ = next.q ?? q;
    if (nextQ) search.set("q", nextQ);
    const nextPage = next.page ?? 1;
    if (nextPage > 1) search.set("page", String(nextPage));
    const text = search.toString();
    return `/admin/hiring${text ? `?${text}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Main admin only</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Hiring</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Publish job offers on the public Career page and review applications from candidates.
          </p>
        </div>
        <Link href="/career" target="_blank" className="btn btn-secondary btn-sm">
          <ExternalLink size={15} /> View public Career page
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildHref({ tab: "offers", status: "", offer: "", q: "", page: 1 })}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
            tab === "offers" ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
          }`}
        >
          Offers ({offers.length})
        </Link>
        <Link
          href={buildHref({ tab: "applications", status: "", offer: "", q: "", page: 1 })}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
            tab === "applications" ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
          }`}
        >
          Applications ({totalApplications})
        </Link>
      </div>

      {params.created && <AdminAlert tone="success">Job offer created.</AdminAlert>}
      {params.updated && <AdminAlert tone="success">Job offer updated.</AdminAlert>}
      {params.deleted && <AdminAlert tone="success">Job offer deleted.</AdminAlert>}
      {params.error === "offer_has_applications" && (
        <AdminAlert tone="error">This offer already has applications. Close it instead of deleting it so applicant records are preserved.</AdminAlert>
      )}
      {(params.error === "offer" || params.error === "application") && (
        <AdminAlert tone="error">Could not update the hiring record. Please try again.</AdminAlert>
      )}

      {tab === "offers" ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center gap-2">
              <Plus size={18} className="text-brand-ink" />
              <h2 className="font-display text-xl font-800 uppercase text-navy">Create a job offer</h2>
            </div>
            <p className="mt-1 text-sm text-muted">Open offers are listed on the public Career page until closed or past their deadline.</p>
            <div className="mt-5">
              <JobOfferForm action={createJobOffer} locationOptions={locationOptions} />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Job offers ({offers.length})</h2>
            {offers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink"><Briefcase size={22} /></span>
                <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No job offers yet</h3>
                <p className="mt-2 text-sm text-muted">Create your first offer above. It can be published or kept as a draft.</p>
              </div>
            ) : (
              offers.map((offer) => {
                const appCount = counts[offer.id] ?? 0;
                const expired = Boolean(offer.expires_at && offer.expires_at < new Date().toISOString().slice(0, 10));
                const live = isOfferPubliclyOpen(offer);
                return (
                  <article key={offer.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-2xl font-800 uppercase text-navy">{offer.title}</h3>
                          <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${STATUS_META[offer.status]}`}>
                            {JOB_OFFER_STATUS_LABELS[offer.status]}
                          </span>
                          {offer.status === "open" && expired && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-amber-800">Deadline passed</span>
                          )}
                          {live && <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand-ink">Live on Career page</span>}
                        </div>
                        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                          <span>{EMPLOYMENT_TYPE_LABELS[offer.employment_type]}</span>
                          <span>{WORK_MODE_LABELS[offer.work_mode]}</span>
                          <span className="inline-flex items-center gap-1"><MapPin size={13} /> {jobOfferLocationLabel(offer)}</span>
                        </p>
                        {offer.short_description && <p className="mt-2 text-sm text-muted">{offer.short_description}</p>}
                        <p className="mt-2 text-xs text-muted">
                          Created {formatDateTime(offer.created_at)}
                          {offer.expires_at ? ` · deadline ${offer.expires_at}` : ""}
                          {` · ${appCount} application(s)`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/hiring?tab=applications&offer=${offer.id}`} className="btn btn-secondary btn-sm">
                          <Users size={14} /> Applications ({appCount})
                        </Link>
                        <Link href={`/admin/hiring/offers/${offer.id}`} className="btn btn-secondary btn-sm">Edit</Link>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                      {offer.status !== "open" && (
                        <form action={setJobOfferStatus}>
                          <input type="hidden" name="offer_id" value={offer.id} />
                          <input type="hidden" name="status" value="open" />
                          <button type="submit" className="btn btn-primary btn-sm">Publish offer</button>
                        </form>
                      )}
                      {offer.status !== "closed" && (
                        <form action={setJobOfferStatus}>
                          <input type="hidden" name="offer_id" value={offer.id} />
                          <input type="hidden" name="status" value="closed" />
                          <button type="submit" className="btn btn-secondary btn-sm">Close offer</button>
                        </form>
                      )}
                      {offer.status === "open" && (
                        <form action={setJobOfferStatus}>
                          <input type="hidden" name="offer_id" value={offer.id} />
                          <input type="hidden" name="status" value="draft" />
                          <button type="submit" className="btn btn-secondary btn-sm">Move to draft</button>
                        </form>
                      )}
                      {appCount === 0 && (
                        <form action={deleteJobOffer}>
                          <input type="hidden" name="offer_id" value={offer.id} />
                          <ConfirmSubmitButton
                            message={`Delete "${offer.title}" permanently?`}
                            ariaLabel={`Delete ${offer.title}`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm font-600 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={14} /> Delete
                          </ConfirmSubmitButton>
                        </form>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft">
            <input type="hidden" name="tab" value="applications" />
            <div>
              <label className="admin-label" htmlFor="hiring-app-q">Search</label>
              <input id="hiring-app-q" name="q" defaultValue={q} placeholder="Name, email, offer..." className="admin-input h-9" />
            </div>
            <div>
              <label className="admin-label" htmlFor="hiring-app-offer">Offer</label>
              <select id="hiring-app-offer" name="offer" defaultValue={offerFilter} className="admin-input h-9">
                <option value="">All offers</option>
                {offers.map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="hiring-app-status">Status</label>
              <select id="hiring-app-status" name="status" defaultValue={statusFilter} className="admin-input h-9">
                <option value="">All statuses</option>
                {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{APPLICATION_STATUS_LABELS[status]}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">Filter</button>
            {(q || offerFilter || statusFilter) && <Link href="/admin/hiring?tab=applications" className="btn btn-secondary btn-sm">Reset</Link>}
          </form>

          {applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink"><Users size={22} /></span>
              <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No applications found</h2>
              <p className="mt-2 text-sm text-muted">Applications submitted from the public Career page will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pageApplications.map((application) => {
                const offer = applicationOffer(application);
                return (
                  <article key={application.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-line bg-white p-4 shadow-soft">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-800 uppercase text-navy">{application.full_name}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${APPLICATION_STATUS_STYLES[application.status]}`}>
                          {APPLICATION_STATUS_LABELS[application.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-navy">{offer?.title ?? "Job offer"}</p>
                      <p className="mt-1 text-xs text-muted">{application.email}{application.phone ? ` · ${application.phone}` : ""}{application.location ? ` · ${application.location}` : ""}</p>
                      <p className="mt-1 text-xs text-muted">Applied {formatDateTime(application.created_at)}</p>
                    </div>
                    <Link href={`/admin/hiring/applications/${application.id}`} className="btn btn-secondary btn-sm">Open application</Link>
                  </article>
                );
              })}
            </div>
          )}

          {pages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
                <Link
                  key={number}
                  href={buildHref({ page: number })}
                  className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${
                    number === currentPage ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"
                  }`}
                >
                  {number}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
