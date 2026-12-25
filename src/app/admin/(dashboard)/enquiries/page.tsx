import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, Trash2, ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getPipelineEnquiries,
  type PipelineFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { deleteEnquiry, quickUpdateEnquiryStatus } from "@/actions/admin-enquiries";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Enquiries", robots: { index: false, follow: false } };

const TYPES: EnquiryType[] = ["brand", "club", "player"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];
const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
};
const STATUS_STYLES: Record<EnquiryStatus, string> = {
  new: "bg-brand/10 text-brand",
  in_progress: "bg-amber-100 text-amber-800",
  done: "bg-emerald-100 text-emerald-700",
};

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const activeType = TYPES.includes(pick("type") as EnquiryType)
    ? (pick("type") as EnquiryType)
    : "all";
  const status = STATUSES.includes(pick("status") as EnquiryStatus)
    ? (pick("status") as EnquiryStatus)
    : "all";
  const filters: PipelineFilters = {
    type: activeType,
    status,
    region: pick("region"),
    country: pick("country"),
    from: pick("from"),
    to: pick("to"),
  };
  const q = pick("q").toLowerCase();
  const [all, response, regions] = await Promise.all([
    getPipelineEnquiries(context, {}),
    getPipelineEnquiries(context, filters),
    getRegions(),
  ]);
  const filtered = q
    ? response.filter((item) =>
        [item.contact_name, item.email, item.organization ?? "", item.city ?? "", item.country ?? "", item.message, ...(item.tags ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
    : response;
  const counts = {
    all: all.length,
    brand: all.filter((item) => item.type === "brand").length,
    club: all.filter((item) => item.type === "club").length,
    player: all.filter((item) => item.type === "player").length,
  };
  const tabs: { value: "all" | EnquiryType; label: string }[] = [
    { value: "all", label: "All" },
    { value: "brand", label: "Brand enquiries" },
    { value: "club", label: "Club & organizers" },
    { value: "player", label: "Players" },
  ];
  const tabHref = (value: "all" | EnquiryType) => {
    const search = new URLSearchParams();
    if (value !== "all") search.set("type", value);
    if (status !== "all") search.set("status", status);
    const text = search.toString();
    return `/admin/enquiries${text ? `?${text}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Inbox</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Enquiries</h1>
          <p className="mt-2 text-sm text-muted">Every brand, club and player form submission arrives here with status Not done.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm">Add contact</Link>
          <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">Open pipeline</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link key={tab.value} href={tabHref(tab.value)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${activeType === tab.value ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"}`}>
            {tab.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${activeType === tab.value ? "bg-white/15 text-white" : "bg-ice text-brand"}`}>{counts[tab.value]}</span>
          </Link>
        ))}
      </div>

      <form method="get" action="/admin/enquiries" className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        {activeType !== "all" && <input type="hidden" name="type" value={activeType} />}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="admin-label" htmlFor="eq">Search</label>
            <input id="eq" name="q" defaultValue={pick("q")} className="admin-input" placeholder="Name, email, organisation, message..." />
          </div>
          <div>
            <label className="admin-label" htmlFor="estatus">Status</label>
            <select id="estatus" name="status" defaultValue={status} className="admin-input">
              <option value="all">All statuses</option>
              {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="eregion">Region</label>
            <select id="eregion" name="region" defaultValue={filters.region} className="admin-input">
              <option value="">All regions</option>
              {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="ecountry">Country</label>
            <input id="ecountry" name="country" defaultValue={filters.country} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="efrom">From</label>
            <input id="efrom" name="from" type="date" defaultValue={filters.from} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="eto">To</label>
            <input id="eto" name="to" type="date" defaultValue={filters.to} className="admin-input" />
          </div>
          <div className="flex flex-wrap items-end gap-2 md:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">Reset</Link>
            <span className="text-xs text-muted">{filtered.length} result(s)</span>
          </div>
        </div>
      </form>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand"><Inbox size={22} /></span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No enquiries found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">New messages from public forms appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((enquiry) => (
            <article key={enquiry.id} className={`rounded-2xl border bg-white p-5 shadow-soft sm:p-6 ${enquiry.status === "new" ? "border-brand/30" : "border-line"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-brand">{ENQUIRY_TYPE_LABELS[enquiry.type]}</span>
                    <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${STATUS_STYLES[enquiry.status]}`}>{STATUS_LABELS[enquiry.status]}</span>
                    <span className="text-xs text-muted">{formatDateTime(enquiry.created_at)}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
                    {enquiry.contact_name}
                    {enquiry.organization && <span className="text-navy/55"> · {enquiry.organization}</span>}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/enquiries/${enquiry.id}`} className="btn btn-secondary btn-sm"><ExternalLink size={14} /> Open / Edit</Link>
                  {context.role === "admin" && (
                    <form action={deleteEnquiry}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <ConfirmSubmitButton message={`Delete enquiry from ${enquiry.contact_name}? This cannot be undone.`} ariaLabel={`Delete enquiry from ${enquiry.contact_name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50">
                        <Trash2 size={15} />
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>Email: <a href={`mailto:${enquiry.email}`} className="font-600 text-navy underline">{enquiry.email}</a></span>
                {enquiry.region && <span>Region: {enquiry.region}</span>}
                {(enquiry.city || enquiry.country) && <span>Location: {[enquiry.city, enquiry.country].filter(Boolean).join(", ")}</span>}
                {enquiry.type === "club" && enquiry.estimated_participants && <span>Participants: <strong className="text-navy">{enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants}</strong></span>}
                {enquiry.preferred_dates && <span>Preferred dates: {enquiry.preferred_dates}</span>}
                {enquiry.website && <span>Website: {enquiry.website}</span>}
                {enquiry.instagram && <span>Instagram: {enquiry.instagram}</span>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {(enquiry.tags ?? []).map((tag) => <span key={tag} className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-navy">{tag}</span>)}
              </div>
              <div className="mt-4 rounded-xl bg-ice p-4">
                <p className="text-[0.68rem] font-700 uppercase tracking-[0.14em] text-muted">Message</p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy">{enquiry.message}</p>
              </div>
              <form action={quickUpdateEnquiryStatus} className="mt-3 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={enquiry.id} />
                <label htmlFor={`status-${enquiry.id}`} className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Pipeline status</label>
                <select id={`status-${enquiry.id}`} name="status" defaultValue={enquiry.status} className="h-9 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                  {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
                </select>
                <button type="submit" className="btn btn-secondary btn-sm">Update</button>
              </form>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
