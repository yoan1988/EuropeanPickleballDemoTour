import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getPipelineEnquiries, getKnownTags, type PipelineFilters } from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { quickUpdateEnquiryStatus } from "@/actions/admin-enquiries";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Pipeline", robots: { index: false, follow: false } };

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
const TYPES: EnquiryType[] = ["brand", "club", "player"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];

export default async function AdminPipelinePage({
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
  const preset = pick("preset");
  let from = pick("from");
  let to = pick("to");
  const now = new Date();
  if (preset === "today" || preset === "7d" || preset === "30d") {
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (preset === "7d") startDate.setUTCDate(startDate.getUTCDate() - 6);
    if (preset === "30d") startDate.setUTCDate(startDate.getUTCDate() - 29);
    from = startDate.toISOString().slice(0, 10);
    to = now.toISOString().slice(0, 10);
  }
  const type = TYPES.includes(pick("type") as EnquiryType) ? (pick("type") as EnquiryType) : "all";
  const status = STATUSES.includes(pick("status") as EnquiryStatus)
    ? (pick("status") as EnquiryStatus)
    : "all";
  const filters: PipelineFilters = {
    type,
    status,
    region: pick("region"),
    country: pick("country"),
    tag: pick("tag"),
    from,
    to,
  };
  const [enquiries, regions, tags] = await Promise.all([
    getPipelineEnquiries(context, filters),
    getRegions(),
    getKnownTags(context),
  ]);

  const query = (extra: Record<string, string>) => {
    const search = new URLSearchParams();
    const base: Record<string, string> = {
      type: type === "all" ? "" : type,
      status: status === "all" ? "" : status,
      region: filters.region ?? "",
      country: filters.country ?? "",
      tag: filters.tag ?? "",
      from: from ?? "",
      to: to ?? "",
      ...extra,
    };
    for (const [key, value] of Object.entries(base)) if (value) search.set(key, value);
    const text = search.toString();
    return `/admin/pipeline${text ? `?${text}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Lead follow-up</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Pipeline</h1>
          <p className="mt-2 text-sm text-muted">Every new enquiry arrives as Not done. Update status, open the record to edit data, notes and tags.</p>
        </div>
        <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">Enquiries inbox</Link>
      </div>

      <form method="get" action="/admin/pipeline" className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="admin-label" htmlFor="pipeline-type">Type</label>
            <select id="pipeline-type" name="type" defaultValue={type} className="admin-input">
              <option value="all">All types</option>
              {TYPES.map((item) => <option key={item} value={item}>{ENQUIRY_TYPE_LABELS[item]}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-status">Status</label>
            <select id="pipeline-status" name="status" defaultValue={status} className="admin-input">
              <option value="all">All statuses</option>
              {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-region">Region</label>
            <select id="pipeline-region" name="region" defaultValue={filters.region} className="admin-input">
              <option value="">All regions</option>
              {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-country">Country</label>
            <input id="pipeline-country" name="country" defaultValue={filters.country} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-tag">Tag</label>
            <input id="pipeline-tag" name="tag" list="pipeline-tags" defaultValue={filters.tag} className="admin-input" />
            <datalist id="pipeline-tags">{tags.map((tag) => <option key={tag} value={tag} />)}</datalist>
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-from">Created from</label>
            <input id="pipeline-from" name="from" type="date" defaultValue={from} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="pipeline-to">Created to</label>
            <input id="pipeline-to" name="to" type="date" defaultValue={to} className="admin-input" />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply filters</button>
            <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">Reset</Link>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-700 uppercase tracking-[0.1em] text-muted">Quick dates:</span>
          {[
            ["today", "Today"],
            ["7d", "7 days"],
            ["30d", "30 days"],
          ].map(([value, label]) => (
            <Link key={value} href={query({ preset: value, from: "", to: "" })} className={`rounded-full border px-3 py-1.5 font-600 ${preset === value ? "border-brand bg-brand text-white" : "border-line bg-white text-navy hover:bg-ice"}`}>
              {label}
            </Link>
          ))}
          <span className="ml-2 text-muted normal-case">{enquiries.length} enquiry(ies)</span>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {enquiries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CalendarCheck className="mx-auto text-brand" size={28} />
            <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No enquiries in pipeline</p>
            <p className="mt-2 text-sm text-muted">New website enquiries appear here automatically with status Not done.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-ice font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Participants</th>
                  <th className="px-4 py-3">Tags</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {enquiries.map((enquiry) => (
                  <tr key={enquiry.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-600 text-navy">{enquiry.contact_name}</p>
                      {enquiry.organization && <p className="text-xs text-muted">{enquiry.organization}</p>}
                      <p className="mt-0.5 text-xs text-muted">{enquiry.email}</p>
                    </td>
                    <td className="px-4 py-3 text-navy">{ENQUIRY_TYPE_LABELS[enquiry.type]}</td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {[enquiry.city, enquiry.country].filter(Boolean).join(", ") || "—"}
                      {enquiry.region ? <span className="block">{enquiry.region}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-navy">
                      {enquiry.type === "club" && enquiry.estimated_participants
                        ? `${enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[200px] flex-wrap gap-1">
                        {(enquiry.tags ?? []).map((tag) => (
                          <span key={tag} className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-navy">{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(enquiry.created_at)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase ${STATUS_STYLES[enquiry.status]}`}>
                        {STATUS_LABELS[enquiry.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2">
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                          Edit record <ExternalLink size={13} />
                        </Link>
                        <form action={quickUpdateEnquiryStatus} className="flex items-center gap-1.5">
                          <input type="hidden" name="id" value={enquiry.id} />
                          <select name="status" defaultValue={enquiry.status} aria-label={`Update status for ${enquiry.contact_name}`} className="h-8 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                            {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
                          </select>
                          <button type="submit" className="h-8 rounded-lg bg-navy px-2.5 text-xs font-600 text-white hover:bg-navy-800">Save</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
