import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Inbox, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getEnquiriesInbox,
  getEnquiryTypeCounts,
  getStaffCountryOptions,
  getStaffList,
  type EnquiryInboxFilters,
} from "@/lib/admin-crm";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { getRegions } from "@/lib/regions";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { formatNextAction } from "@/lib/next-action";
import { archiveEnquiry, deleteEnquiry, restoreEnquiry } from "@/actions/admin-enquiries";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Website enquiries", robots: { index: false, follow: false } };

const TYPES: EnquiryType[] = ["brand", "club", "player", "other"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done", "archived"];
const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};
const STATUS_STYLES: Record<EnquiryStatus, string> = {
  new: "bg-brand/10 text-brand",
  in_progress: "bg-amber-100 text-amber-800",
  done: "bg-emerald-100 text-emerald-700",
  archived: "bg-slate-100 text-slate-600",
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
  const period = ["today", "7d", "30d", "month"].includes(pick("period"))
    ? pick("period")
    : "all";
  let from = "";
  let to = "";
  const now = new Date();
  if (period !== "all") {
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (period === "7d") startDate.setUTCDate(startDate.getUTCDate() - 6);
    if (period === "30d") startDate.setUTCDate(startDate.getUTCDate() - 29);
    if (period === "month") startDate.setUTCDate(1);
    from = startDate.toISOString().slice(0, 10);
    to = now.toISOString().slice(0, 10);
  }
  const q = pick("q");
  const page = Math.max(1, Number(pick("page")) || 1);
  const today = new Date().toISOString().slice(0, 10);
  const filters: EnquiryInboxFilters = {
    type: activeType,
    status,
    region: pick("region"),
    country: pick("country"),
    from,
    to,
    q,
    page,
  };
  const [result, counts, regions, countryOptions, staffList] = await Promise.all([
    getEnquiriesInbox(context, filters),
    getEnquiryTypeCounts(context),
    getRegions(),
    getStaffCountryOptions(),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const activeFilterCount = [
    Boolean(q),
    activeType !== "all",
    status !== "all",
    Boolean(filters.region),
    Boolean(filters.country),
    period !== "all",
  ].filter(Boolean).length;

  const tabHref = (value: "all" | EnquiryType) => {
    const search = new URLSearchParams();
    if (value !== "all") search.set("type", value);
    if (q) search.set("q", q);
    if (status !== "all") search.set("status", status);
    if (filters.region) search.set("region", filters.region);
    if (filters.country) search.set("country", filters.country);
    if (period !== "all") search.set("period", period);
    const text = search.toString();
    return `/admin/enquiries${text ? `?${text}` : ""}`;
  };
  const pageHref = (target: number) => {
    const search = new URLSearchParams();
    if (activeType !== "all") search.set("type", activeType);
    if (q) search.set("q", q);
    if (status !== "all") search.set("status", status);
    if (filters.region) search.set("region", filters.region);
    if (filters.country) search.set("country", filters.country);
    if (period !== "all") search.set("period", period);
    if (target > 1) search.set("page", String(target));
    const text = search.toString();
    return `/admin/enquiries${text ? `?${text}` : ""}`;
  };
  const tabs: { value: "all" | EnquiryType; label: string; count: number }[] = [
    { value: "all", label: "All", count: counts.all },
    { value: "brand", label: "Brand enquiries", count: counts.brand },
    { value: "club", label: "Club & organizers", count: counts.club },
    { value: "player", label: "Players", count: counts.player },
    { value: "other", label: "Other", count: counts.other },
  ];
  const filterFields: AdminFilterField[] = [
    { name: "q", label: "Search", type: "search", value: q, placeholder: "Name, email, phone, WhatsApp, WeChat, Zalo, organisation, role, message...", wide: true },
    { name: "status", label: "Status", type: "select", value: status, options: [
      { value: "all", label: "All statuses" },
      ...STATUSES.map((item) => ({ value: item, label: STATUS_LABELS[item] })),
    ] },
    { name: "region", label: "Region", type: "select", value: filters.region ?? "", options: [
      { value: "", label: "All regions" },
      ...regions.map((region) => ({ value: region.code, label: region.name })),
    ] },
    { name: "country", label: "Country", type: "select", value: filters.country ?? "", options: [
      { value: "", label: "All countries" },
      ...countryOptions.map((country) => ({ value: country, label: country })),
    ] },
    { name: "period", label: "Created", type: "select", value: period, options: [
      { value: "all", label: "All time" },
      { value: "today", label: "Today" },
      { value: "7d", label: "Last 7 days" },
      { value: "30d", label: "Last 30 days" },
      { value: "month", label: "This month" },
    ] },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">CRM</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Website enquiries</h1>
          <p className="mt-2 text-sm text-muted">Every website and manually added enquiry. Open a record to edit contact fields, assignment, status and notes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm">Add contact</Link>
          <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">Open pipeline</Link>
        </div>
      </div>

      {pick("assigned") && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Assignment saved.</p>
      )}
      {pick("archived") && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Enquiry archived.</p>}
      {pick("restored") && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Enquiry restored to Done.</p>}

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link key={tab.value} href={tabHref(tab.value)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${activeType === tab.value ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"}`}>
            {tab.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${activeType === tab.value ? "bg-white/15 text-white" : "bg-ice text-brand"}`}>{tab.count}</span>
          </Link>
        ))}
      </div>

      <details open={activeFilterCount > 0} className="rounded-2xl border border-line bg-white shadow-soft">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2 font-display text-base font-800 uppercase tracking-[0.06em] text-navy">
            Filters {activeFilterCount > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>}
          </span>
          <span className="text-xs font-600 uppercase tracking-[0.08em] text-muted">Show / hide filters</span>
        </summary>
        <div className="border-t border-line p-5">
          <AdminFilters fields={filterFields} />
          <p className="mt-3 text-xs text-muted">{result.total} result(s)</p>
        </div>
      </details>

      {result.rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand"><Inbox size={22} /></span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No enquiries found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">New messages from public forms appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {result.rows.map((enquiry) => (
            <article key={enquiry.id} className={`rounded-2xl border bg-white p-5 shadow-soft ${enquiry.status === "new" ? "border-brand/30" : "border-line"} ${isEnquiryActionNeeded(enquiry, today) ? "needs-action" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-brand">{ENQUIRY_TYPE_LABELS[enquiry.type]}</span>
                    <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${STATUS_STYLES[enquiry.status]}`}>{STATUS_LABELS[enquiry.status]}</span>
                    <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${enquiry.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
                      {enquiry.assigned_staff_id
                        ? context.role === "admin"
                          ? `Admin + ${staffEmails.get(enquiry.assigned_staff_id) ?? "Staff"}`
                          : "Assigned to you"
                        : "Admin only"}
                    </span>
                    <span className="text-xs text-muted">{formatDateTime(enquiry.created_at)}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
                    {enquiry.contact_name}
                    {enquiry.organization && <span className="text-navy/55"> · {enquiry.organization}</span>}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {enquiry.email}
                    {enquiry.role_title ? ` · ${enquiry.role_title}` : ""}
                    {enquiry.next_action_date ? ` · Due ${formatNextAction(enquiry.next_action_date, enquiry.next_action_time)}` : ""}
                  </p>
                  {(enquiry.phone || enquiry.whatsapp || enquiry.wechat || enquiry.zalo) && (
                    <p className="mt-0.5 break-all text-xs text-muted">
                      {[
                        enquiry.phone ? `Phone: ${enquiry.phone}` : "",
                        enquiry.whatsapp ? `WhatsApp: ${enquiry.whatsapp}` : "",
                        enquiry.wechat ? `WeChat: ${enquiry.wechat}` : "",
                        enquiry.zalo ? `Zalo: ${enquiry.zalo}` : "",
                      ].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/enquiries/${enquiry.id}`} className="btn btn-secondary btn-sm"><ExternalLink size={14} /> Open enquiry</Link>
                  {enquiry.status === "done" && (
                    <form action={archiveEnquiry}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <input type="hidden" name="return" value="enquiries" />
                      <button type="submit" className="btn btn-secondary btn-sm">Archive</button>
                    </form>
                  )}
                  {enquiry.status === "archived" && (
                    <form action={restoreEnquiry}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <input type="hidden" name="return" value="enquiries" />
                      <button type="submit" className="btn btn-secondary btn-sm">Restore to Done</button>
                    </form>
                  )}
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
              <p className="mt-3 line-clamp-2 whitespace-pre-wrap rounded-xl bg-ice px-4 py-3 text-sm leading-relaxed text-navy">{enquiry.message}</p>
            </article>
          ))}
        </div>
      )}

      {result.pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: result.pages }, (_, index) => index + 1).map((number) => (
            <Link key={number} href={pageHref(number)} className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${number === result.page ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>
              {number}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
