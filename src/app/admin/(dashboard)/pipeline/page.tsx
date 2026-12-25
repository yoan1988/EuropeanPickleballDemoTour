import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ChevronDown, ExternalLink, Plus } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getPipelineEnquiries,
  getKnownTags,
  type PipelineFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime, formatShortDate } from "@/lib/format";
import {
  quickUpdateEnquiryStatus,
  updateEnquiryNextAction,
} from "@/actions/admin-enquiries";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Pipeline", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
};
const STATUS_HEADS: Record<EnquiryStatus, string> = {
  new: "bg-brand text-white",
  in_progress: "bg-amber-500 text-white",
  done: "bg-emerald-600 text-white",
};
const TYPES: EnquiryType[] = ["brand", "club", "player"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];
const NEXT_ACTIONS = [
  ["", "Any due date"],
  ["overdue", "Overdue"],
  ["today", "Due today"],
  ["upcoming", "Upcoming"],
  ["none", "No due date"],
] as const;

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
  const rawNextAction = pick("next_action");
  const nextAction = ["overdue", "today", "upcoming", "none"].includes(rawNextAction)
    ? (rawNextAction as PipelineFilters["nextAction"])
    : undefined;
  const filters: PipelineFilters = {
    type,
    status,
    region: pick("region"),
    country: pick("country"),
    tag: pick("tag"),
    from,
    to,
    nextAction,
  };
  const [enquiries, regions, tags] = await Promise.all([
    getPipelineEnquiries(context, filters),
    getRegions(),
    getKnownTags(context),
  ]);
  const today = now.toISOString().slice(0, 10);
  const activeFilterCount = [
    type !== "all",
    status !== "all",
    Boolean(filters.region),
    Boolean(filters.country),
    Boolean(filters.tag),
    Boolean(from),
    Boolean(to),
    Boolean(nextAction),
  ].filter(Boolean).length;
  const detailsOpen = activeFilterCount > 0 || Boolean(preset);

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
      next_action: nextAction ?? "",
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
          <p className="mt-2 text-sm text-muted">Every new enquiry arrives as Not done. Update status, set next action dates, open records for notes and tags.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">Enquiries inbox</Link>
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm"><Plus size={15} /> Add contact</Link>
        </div>
      </div>

      {pick("created") && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Contact created and added to the pipeline as Not done.
        </p>
      )}

      <details open={detailsOpen} className="group rounded-2xl border border-line bg-white shadow-soft">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2 font-display text-base font-800 uppercase tracking-[0.06em] text-navy">
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>
            )}
          </span>
          <span className="inline-flex items-center gap-2 text-xs font-600 uppercase tracking-[0.08em] text-muted">
            {detailsOpen ? "Hide filters" : "Show filters"}
            <ChevronDown size={18} className="transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <form method="get" action="/admin/pipeline" className="border-t border-line p-5">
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
              <label className="admin-label" htmlFor="pipeline-next-action">Next action due</label>
              <select id="pipeline-next-action" name="next_action" defaultValue={nextAction ?? ""} className="admin-input">
                {NEXT_ACTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="pipeline-from">Created from</label>
              <input id="pipeline-from" name="from" type="date" defaultValue={from} className="admin-input" />
            </div>
            <div>
              <label className="admin-label" htmlFor="pipeline-to">Created to</label>
              <input id="pipeline-to" name="to" type="date" defaultValue={to} className="admin-input" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply filters</button>
            <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">Reset</Link>
            <span className="ml-2 text-xs text-muted">Quick dates:</span>
            {[
              ["today", "Today"],
              ["7d", "7 days"],
              ["30d", "30 days"],
            ].map(([value, label]) => (
              <Link key={value} href={query({ preset: value, from: "", to: "" })} className={`rounded-full border px-3 py-1.5 text-xs font-600 ${preset === value ? "border-brand bg-brand text-white" : "border-line bg-white text-navy hover:bg-ice"}`}>
                {label}
              </Link>
            ))}
            <span className="ml-auto text-xs text-muted">{enquiries.length} enquiry(ies)</span>
          </div>
        </form>
      </details>

      {enquiries.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-soft">
          <CalendarCheck className="mx-auto text-brand" size={28} />
          <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No enquiries in pipeline</p>
          <p className="mt-2 text-sm text-muted">New website enquiries and manually added contacts appear here automatically.</p>
          {activeFilterCount > 0 && (
            <Link href="/admin/pipeline" className="btn btn-secondary btn-sm mt-4">Reset filters</Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {STATUSES.map((columnStatus) => {
            const items = enquiries.filter((item) => item.status === columnStatus);
            return (
              <section key={columnStatus} className="rounded-2xl border border-line bg-ice/60 p-3">
                <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${STATUS_HEADS[columnStatus]}`}>
                  <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">{STATUS_LABELS[columnStatus]}</h2>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-display text-xs font-700">{items.length}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {items.length === 0 && (
                    <p className="rounded-xl border border-dashed border-line bg-white px-4 py-6 text-center text-xs text-muted">No enquiries in this stage.</p>
                  )}
                  {items.map((enquiry) => {
                    const overdue =
                      Boolean(enquiry.next_action_date) &&
                      enquiry.next_action_date! < today &&
                      enquiry.status !== "done";
                    const dueToday = enquiry.next_action_date === today && enquiry.status !== "done";
                    return (
                      <article key={enquiry.id} className={`rounded-xl border bg-white p-4 shadow-soft ${overdue ? "border-red-300" : "border-line"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand">
                            {ENQUIRY_TYPE_LABELS[enquiry.type]}
                          </span>
                          <span className="text-[0.65rem] text-muted">{formatDateTime(enquiry.created_at)}</span>
                        </div>
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="mt-2 block font-display text-xl font-800 uppercase leading-tight text-navy hover:text-brand">
                          {enquiry.contact_name}
                        </Link>
                        {enquiry.organization && <p className="mt-0.5 text-xs text-muted">{enquiry.organization}</p>}
                        <p className="mt-1 truncate text-xs text-muted">{enquiry.email}</p>
                        <p className="mt-1 text-xs text-muted">
                          {[enquiry.city, enquiry.country].filter(Boolean).join(", ") || "No location"}
                          {enquiry.region ? ` · ${enquiry.region}` : ""}
                        </p>
                        {enquiry.type === "club" && enquiry.estimated_participants && (
                          <p className="mt-1 text-xs font-600 text-navy">
                            Participants: {enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants}
                          </p>
                        )}
                        {(enquiry.tags ?? []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {(enquiry.tags ?? []).map((tag) => (
                              <span key={tag} className="rounded-full bg-ice px-2 py-0.5 text-[0.62rem] font-600 text-navy">{tag}</span>
                            ))}
                          </div>
                        )}

                        <form action={updateEnquiryNextAction} className="mt-3 rounded-lg border border-line bg-ice/60 p-2.5">
                          <input type="hidden" name="id" value={enquiry.id} />
                          <label htmlFor={`next-${enquiry.id}`} className="block text-[0.62rem] font-700 uppercase tracking-[0.1em] text-muted">
                            Next action due
                          </label>
                          <div className="mt-1 flex items-center gap-1.5">
                            <input
                              id={`next-${enquiry.id}`}
                              name="next_action_date"
                              type="date"
                              defaultValue={enquiry.next_action_date ?? ""}
                              className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy"
                            />
                            <button type="submit" className="h-8 shrink-0 rounded-lg bg-navy px-2.5 text-xs font-600 text-white hover:bg-navy-800">Save</button>
                          </div>
                          {(overdue || dueToday) && (
                            <p className={`mt-1 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${overdue ? "text-red-600" : "text-amber-700"}`}>
                              {overdue ? "Overdue" : "Due today"}
                              {enquiry.next_action_date ? ` · ${formatShortDate(enquiry.next_action_date)}` : ""}
                            </p>
                          )}
                        </form>

                        <div className="mt-3 flex flex-col gap-2">
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                            Edit record, notes & tags <ExternalLink size={13} />
                          </Link>
                          <form action={quickUpdateEnquiryStatus} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={enquiry.id} />
                            <select name="status" defaultValue={enquiry.status} aria-label={`Move ${enquiry.contact_name}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                              {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
                            </select>
                            <button type="submit" className="h-8 rounded-lg border border-line px-2.5 text-xs font-600 text-navy hover:bg-ice">Move</button>
                          </form>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
