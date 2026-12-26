import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getContactDirectory,
  getStaffList,
  type ContactFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { formatDateTime } from "@/lib/format";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { getStaffCountryOptions } from "@/lib/admin-crm";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Contacts", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<string, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};

export default async function AdminContactsPage({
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
  const ctype = ["brand", "club", "player", "tester", "other"].includes(pick("ctype"))
    ? pick("ctype")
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
  const view = ["all", "enquiry", "tester"].includes(pick("view"))
    ? (pick("view") as "all" | "enquiry" | "tester")
    : "all";
  const filters: ContactFilters = {
    q: pick("q"),
    source: view !== "all" ? view : ctype === "tester" ? "tester" : ctype === "all" ? "all" : "enquiry",
    type: ["brand", "club", "player", "other"].includes(ctype) ? ctype : "",
    status: pick("status"),
    region: pick("region"),
    country: pick("country"),
    from,
    to,
    brand: pick("brand"),
    event: pick("event"),
    minParticipants: pick("min"),
    page: Number(pick("page")) || 1,
  };
  const [directory, regions, brands, events, countryOptions, staffList] = await Promise.all([
    getContactDirectory(context, filters),
    getRegions(),
    getAdminBrands(),
    getEventOptions(),
    getStaffCountryOptions(),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const today = new Date().toISOString().slice(0, 10);
  const rowNeedsAction = (row: (typeof directory.rows)[number]) =>
    row.source === "enquiry" &&
    isEnquiryActionNeeded({ status: row.status ?? "", next_action_date: row.next_action_date ?? null }, today);
  const buildHref = (page: number) => {
    const search = new URLSearchParams();
    const base: Record<string, string | undefined> = {
      q: filters.q,
      ctype: ctype === "all" ? "" : ctype,
      status: filters.status,
      region: filters.region,
      country: filters.country,
      period: period === "all" ? "" : period,
      brand: filters.brand,
      event: filters.event,
      min: filters.minParticipants,
      page: page > 1 ? String(page) : "",
    };
    for (const [key, value] of Object.entries(base)) if (value) search.set(key, value);
    const text = search.toString();
    return `/admin/contacts${text ? `?${text}` : ""}`;
  };
  const activeFilterCount = [
    Boolean(filters.q),
    ctype !== "all",
    Boolean(filters.status),
    Boolean(filters.region),
    Boolean(filters.country),
    period !== "all",
    Boolean(filters.brand),
    Boolean(filters.event),
    Boolean(filters.minParticipants),
  ].filter(Boolean).length;
  const filterFields: AdminFilterField[] = [
    { name: "q", label: "Search", type: "search", value: filters.q, placeholder: "Name, email, phone, WhatsApp, WeChat, Zalo, organisation, city, country...", wide: true },
    { name: "ctype", label: "Contact type", type: "select", value: ctype, options: [
      { value: "all", label: "All contact types" },
      { value: "brand", label: "Brand" },
      { value: "club", label: "Club & organizer" },
      { value: "player", label: "Player" },
      { value: "tester", label: "Tester" },
      { value: "other", label: "Other" },
    ] },
    { name: "status", label: "Pipeline status", type: "select", value: filters.status ?? "", options: [
      { value: "", label: "All statuses" },
      { value: "new", label: "Not done" },
      { value: "in_progress", label: "In progress" },
      { value: "done", label: "Done" },
      { value: "archived", label: "Archived" },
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
    { name: "brand", label: "Brand (testers)", type: "select", value: filters.brand ?? "", options: [
      { value: "", label: "All brands" },
      ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
    ] },
    { name: "event", label: "Event (testers)", type: "select", value: filters.event ?? "", options: [
      { value: "", label: "All events" },
      ...events.map((event) => ({ value: event.id, label: event.title })),
    ] },
    { name: "min", label: "Participants", type: "select", value: filters.minParticipants ?? "", options: [
      { value: "", label: "Any participant count" },
      { value: "10", label: "10+" },
      { value: "20", label: "20+" },
      { value: "50", label: "50+" },
      { value: "100", label: "100+" },
    ] },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Central database</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Contact directory</h1>
          <p className="mt-2 text-sm text-muted">
            Website/manual enquiries and testers in one searchable directory. Open a record to edit details, notes and assignment.
          </p>
        </div>
        <Link href="/admin/contacts/new" className="btn btn-primary btn-sm">Add contact</Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ["all", "All contacts"],
          ["enquiry", "Enquiries"],
          ["tester", "Testers"],
        ] as const).map(([value, label]) => (
          <Link
            key={value}
            href={`/admin/contacts${value === "all" ? "" : `?view=${value}`}`}
            className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
              view === value ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {pick("assigned") && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Assignment saved.
        </p>
      )}

      <details open={activeFilterCount > 0} className="group rounded-2xl border border-line bg-white shadow-soft">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2 font-display text-base font-800 uppercase tracking-[0.06em] text-navy">
            Filters {activeFilterCount > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>}
          </span>
          <span className="text-xs font-600 uppercase tracking-[0.08em] text-muted">Show / hide filters</span>
        </summary>
        <div className="border-t border-line p-5">
          <AdminFilters fields={filterFields} />
          <p className="mt-3 text-xs text-muted">{directory.total} contact(s)</p>
        </div>
      </details>

      {directory.rows.length > 0 && (
        <div className="space-y-3 md:hidden">
          {directory.rows.map((row) => (
            <article key={`mobile-${row.source}-${row.id}`} className={`rounded-2xl border border-line bg-white p-4 shadow-soft ${rowNeedsAction(row) ? "needs-action" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-600 text-navy">{row.contact_name}</p>
                  {row.organization && <p className="text-xs text-muted">{row.organization}</p>}
                  {row.role_title && <p className="text-xs text-muted">{row.role_title}</p>}
                  <p className="mt-1 break-all text-xs text-navy">{row.email}</p>
                  {(row.phone || row.whatsapp || row.wechat || row.zalo) && (
                    <p className="mt-0.5 break-all text-xs text-muted">
                      {[
                        row.phone ? `Phone: ${row.phone}` : "",
                        row.whatsapp ? `WhatsApp: ${row.whatsapp}` : "",
                        row.wechat ? `WeChat: ${row.wechat}` : "",
                        row.zalo ? `Zalo: ${row.zalo}` : "",
                      ].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-700 uppercase text-brand">{row.source}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><dt className="font-700 uppercase tracking-[0.06em] text-muted">Type</dt><dd className="mt-0.5 text-navy">{row.type}</dd></div>
                <div><dt className="font-700 uppercase tracking-[0.06em] text-muted">Status</dt><dd className="mt-0.5 text-navy">{row.status ? STATUS_LABELS[row.status] ?? row.status : "—"}</dd></div>
                <div><dt className="font-700 uppercase tracking-[0.06em] text-muted">Location</dt><dd className="mt-0.5 text-navy">{[row.city, row.country].filter(Boolean).join(", ") || "Not specified"}</dd></div>
                <div><dt className="font-700 uppercase tracking-[0.06em] text-muted">Created</dt><dd className="mt-0.5 text-navy">{formatDateTime(row.created_at)}</dd></div>
                <div className="col-span-2">
                  <dt className="font-700 uppercase tracking-[0.06em] text-muted">Assignment</dt>
                  <dd className="mt-1">
                    {row.source === "enquiry" ? (
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${row.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
                        {row.assigned_staff_id
                          ? context.role === "admin"
                            ? `Admin + ${staffEmails.get(row.assigned_staff_id) ?? "Staff"}`
                            : "Assigned to you"
                          : "Admin only"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-muted">Region scoped</span>
                    )}
                  </dd>
                </div>
                {row.event_title && <div className="col-span-2"><dt className="font-700 uppercase tracking-[0.06em] text-muted">Event</dt><dd className="mt-0.5 text-navy">{row.event_title}</dd></div>}
                {row.estimated_participants ? <div><dt className="font-700 uppercase tracking-[0.06em] text-muted">Participants</dt><dd className="mt-0.5 text-navy">{row.estimated_participants >= 100 ? "100+" : row.estimated_participants}</dd></div> : null}
              </dl>
              <Link href={row.source === "enquiry" ? `/admin/enquiries/${row.id}` : `/admin/testers/${row.id}`} className="btn btn-secondary btn-sm mt-3 inline-flex">
                Open contact <ExternalLink size={13} />
              </Link>
            </article>
          ))}
        </div>
      )}

      <div className="hidden overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:block">
        {directory.rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-muted">No contacts match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-ice font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Source / Type</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Assignment</th>
                  <th className="px-4 py-3">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {directory.rows.map((row) => (
                  <tr key={`${row.source}-${row.id}`} className={`align-top ${rowNeedsAction(row) ? "needs-action" : ""}`}>
                    <td className="px-4 py-3">
                      <p className="font-600 text-navy">{row.contact_name}</p>
                      {row.organization && <p className="text-xs text-muted">{row.organization}</p>}
                      {row.role_title && <p className="text-xs text-muted">{row.role_title}</p>}
                      <p className="mt-0.5 text-xs text-muted">{row.email}</p>
                      {(row.phone || row.whatsapp || row.wechat || row.zalo) && (
                        <p className="mt-0.5 break-all text-xs text-muted">
                          {[
                            row.phone ? `Phone: ${row.phone}` : "",
                            row.whatsapp ? `WhatsApp: ${row.whatsapp}` : "",
                            row.wechat ? `WeChat: ${row.wechat}` : "",
                            row.zalo ? `Zalo: ${row.zalo}` : "",
                          ].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full bg-ice px-2 py-0.5 font-700 uppercase text-brand">{row.source}</span>
                      <span className="mt-1 block text-muted">{row.type}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {[row.city, row.country].filter(Boolean).join(", ") || "—"}
                      {row.region ? <span className="block">{row.region}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy">
                      {row.status ? STATUS_LABELS[row.status] ?? row.status : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {row.event_title && <span className="block">Event: {row.event_title}</span>}
                      {row.estimated_participants ? (
                        <span className="block">Participants: {row.estimated_participants >= 100 ? "100+" : row.estimated_participants}</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(row.created_at)}</td>
                    <td className="min-w-[150px] px-4 py-3">
                      {row.source === "enquiry" ? (
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${row.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
                          {row.assigned_staff_id
                            ? context.role === "admin"
                              ? `Admin + ${staffEmails.get(row.assigned_staff_id) ?? "Staff"}`
                              : "Assigned to you"
                            : "Admin only"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-muted">Region scoped</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={row.source === "enquiry" ? `/admin/enquiries/${row.id}` : `/admin/testers/${row.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                        Open <ExternalLink size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {directory.pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: directory.pages }, (_, index) => index + 1).map((page) => (
            <Link key={page} href={buildHref(page)} className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${page === directory.page ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>
              {page}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
