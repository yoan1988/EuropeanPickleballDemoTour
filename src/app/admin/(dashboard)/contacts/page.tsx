import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getAllContactDirectoryRows,
  getStaffList,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { getLanguages } from "@/lib/i18n";
import { formatDateTime, formatShortDate } from "@/lib/format";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";
import {
  contactFiltersToQuery,
  filterContactRows,
  parseContactFilters,
  type ContactTab,
  type ContactWorkspaceFilters,
} from "@/lib/contact-filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Contacts", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<string, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};

const PAGE_SIZE = 50;

const TABS: { value: ContactTab; label: string; type?: string; source?: string }[] = [
  { value: "all", label: "All contacts" },
  { value: "player", label: "Players", type: "player", source: "enquiry" },
  { value: "brand", label: "Brands", type: "brand", source: "enquiry" },
  { value: "club", label: "Clubs & organizers", type: "club", source: "enquiry" },
  { value: "tester", label: "Testers", type: "tester", source: "tester" },
];

function dateDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export default async function AdminContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const rawParams = await searchParams;
  const params = { ...rawParams };
  if (!params.from && !params.to && !Array.isArray(params.period)) {
    const period = typeof params.period === "string" ? params.period : "";
    if (period === "today" || period === "7d" || period === "30d" || period === "month") {
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      if (period === "7d") start.setUTCDate(start.getUTCDate() - 6);
      if (period === "30d") start.setUTCDate(start.getUTCDate() - 29);
      if (period === "month") start.setUTCDate(1);
      params.from = start.toISOString().slice(0, 10);
      params.to = now.toISOString().slice(0, 10);
    }
  }
  const filters = parseContactFilters(params);
  const page = Math.max(1, Number(typeof rawParams.page === "string" ? rawParams.page : "1") || 1);

  const [allRows, regions, brands, events, languages, staffList] = await Promise.all([
    getAllContactDirectoryRows(context),
    getRegions(),
    getAdminBrands(),
    getEventOptions(),
    getLanguages(),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const filtered = filterContactRows(allRows, filters, brandNameById);
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const today = new Date().toISOString().slice(0, 10);
  const rowNeedsAction = (row: (typeof rows)[number]) =>
    row.source === "enquiry" &&
    isEnquiryActionNeeded({ status: row.status ?? "", next_action_date: row.next_action_date ?? null }, today);

  const tabCounts = new Map<string, number>();
  for (const tab of TABS) {
    tabCounts.set(
      tab.value,
      allRows.filter((row) => {
        if (tab.value === "all") return true;
        if (tab.value === "tester") return row.source === "tester";
        return row.source === "enquiry" && row.type === tab.value;
      }).length,
    );
  }

  const baseQuery = contactFiltersToQuery(filters);
  const hrefFor = (nextFilters: ContactWorkspaceFilters, nextPage = 1) => {
    const query = new URLSearchParams(contactFiltersToQuery(nextFilters));
    if (nextPage > 1) query.set("page", String(nextPage));
    const text = query.toString();
    return `/admin/contacts${text ? `?${text}` : ""}`;
  };
  const exportHref = `/admin/contacts/export${baseQuery ? `?${baseQuery}` : ""}`;
  const resetHref = `/admin/contacts${filters.tab !== "all" ? `?tab=${filters.tab}` : ""}`;

  const withDate = (from: string, to: string) => {
    const next = { ...filters, from, to };
    const query = new URLSearchParams(contactFiltersToQuery(next));
    const text = query.toString();
    return `/admin/contacts${text ? `?${text}` : ""}`;
  };
  const todayDate = new Date().toISOString().slice(0, 10);
  const monthStart = `${todayDate.slice(0, 7)}-01`;

  const regionCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const localeCounts = new Map<string, number>();
  for (const row of allRows) {
    const regionKey = row.region || "__none__";
    regionCounts.set(regionKey, (regionCounts.get(regionKey) ?? 0) + 1);
    const countryKey = row.country || "__none__";
    countryCounts.set(countryKey, (countryCounts.get(countryKey) ?? 0) + 1);
    const localeKey = row.locale || "en";
    localeCounts.set(localeKey, (localeCounts.get(localeKey) ?? 0) + 1);
  }
  const regionOptions = Array.from(regionCounts.entries())
    .sort((a, b) => {
      const orderA = regions.find((region) => region.code === a[0])?.sort_order ?? 999;
      const orderB = regions.find((region) => region.code === b[0])?.sort_order ?? 999;
      return orderA - orderB || a[0].localeCompare(b[0]);
    })
    .map(([code, count]) => ({
      value: code,
      label: code === "__none__" ? `Not specified (${count})` : `${regionNames[code] ?? code} (${count})`,
    }));
  const countryOptions = Array.from(countryCounts.entries())
    .sort((a, b) => (a[0] === "__none__" ? 1 : b[0] === "__none__" ? -1 : a[0].localeCompare(b[0])))
    .map(([country, count]) => ({
      value: country,
      label: country === "__none__" ? `Not specified (${count})` : `${country} (${count})`,
    }));
  const localeOptions = Array.from(localeCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([code, count]) => ({
      value: code,
      label: `${languages.find((language) => language.code === code)?.native_name ?? code} (${count})`,
    }));

  const filterFields: AdminFilterField[] = [
    {
      name: "q",
      label: "Search",
      type: "search",
      value: filters.q,
      placeholder: "Name, email, phone, WhatsApp, WeChat, Zalo, organisation, city, country, brand, event...",
      wide: true,
    },
    { name: "from", label: "Submitted from", type: "date", value: filters.from },
    { name: "to", label: "Submitted to", type: "date", value: filters.to },
    {
      name: "region",
      label: "Region",
      type: "select",
      value: filters.region,
      options: [{ value: "", label: "All regions" }, ...regionOptions],
    },
    {
      name: "country",
      label: "Country",
      type: "select",
      value: filters.country,
      options: [{ value: "", label: "All countries" }, ...countryOptions],
    },
    {
      name: "locale",
      label: "Language",
      type: "select",
      value: filters.locale,
      options: [{ value: "", label: "All languages" }, ...localeOptions],
    },
    {
      name: "sort",
      label: "Sort",
      type: "select",
      value: filters.sort,
      options: [
        { value: "newest", label: "Newest first" },
        { value: "oldest", label: "Oldest first" },
        { value: "name", label: "Name A–Z" },
      ],
    },
  ];

  if (filters.tab !== "tester") {
    filterFields.push({
      name: "status",
      label: filters.tab === "all" ? "Pipeline status (enquiries)" : "Pipeline status",
      type: "select",
      value: filters.status,
      options: [
        { value: "", label: "All statuses" },
        { value: "new", label: "Not done" },
        { value: "in_progress", label: "In progress" },
        { value: "done", label: "Done" },
        { value: "archived", label: "Archived" },
      ],
    });
    if (context.role === "admin") {
      filterFields.push({
        name: "assigned",
        label: "Assigned to",
        type: "select",
        value: filters.assigned,
        options: [
          { value: "", label: "All ownership" },
          { value: "admin_only", label: "Admin only" },
          ...staffList.map((member) => ({
            value: member.id,
            label: `${member.email}${member.active ? "" : " (inactive)"}`,
          })),
        ],
      });
    }
  }

  if (filters.tab === "all" || filters.tab === "brand" || filters.tab === "club") {
    filterFields.push({
      name: "channel",
      label: "Contact channel",
      type: "select",
      value: filters.channel,
      options: [
        { value: "", label: "Any channel" },
        { value: "phone", label: "Has phone" },
        { value: "whatsapp", label: "Has WhatsApp" },
        { value: "wechat", label: "Has WeChat" },
        { value: "zalo", label: "Has Zalo" },
      ],
    });
  }

  if (filters.tab === "player" || filters.tab === "brand") {
    filterFields.push(
      {
        name: "website",
        label: "Website",
        type: "select",
        value: filters.website,
        options: [
          { value: "", label: "Any" },
          { value: "yes", label: "Present" },
          { value: "no", label: "Missing" },
        ],
      },
      {
        name: "instagram",
        label: "Instagram",
        type: "select",
        value: filters.instagram,
        options: [
          { value: "", label: "Any" },
          { value: "yes", label: "Present" },
          { value: "no", label: "Missing" },
        ],
      },
      {
        name: "tiktok",
        label: "TikTok",
        type: "select",
        value: filters.tiktok,
        options: [
          { value: "", label: "Any" },
          { value: "yes", label: "Present" },
          { value: "no", label: "Missing" },
        ],
      },
    );
  }

  if (filters.tab === "brand" || filters.tab === "club") {
    filterFields.push({
      name: "organization",
      label: "Organization",
      type: "search",
      value: filters.organization,
      placeholder: "Organization or club name...",
    });
  }

  if (filters.tab === "club") {
    filterFields.push(
      {
        name: "min",
        label: "Participants min",
        type: "select",
        value: filters.participantsMin,
        options: [
          { value: "", label: "Any minimum" },
          { value: "10", label: "10+" },
          { value: "20", label: "20+" },
          { value: "50", label: "50+" },
          { value: "100", label: "100+" },
        ],
      },
      {
        name: "max",
        label: "Participants max",
        type: "select",
        value: filters.participantsMax,
        options: [
          { value: "", label: "Any maximum" },
          { value: "10", label: "Up to 10" },
          { value: "20", label: "Up to 20" },
          { value: "50", label: "Up to 50" },
          { value: "100", label: "Up to 100" },
        ],
      },
      {
        name: "preferred_dates",
        label: "Preferred dates contains",
        type: "search",
        value: filters.preferredDates,
        placeholder: "e.g. June, summer, 2027...",
      },
    );
  }

  if (filters.tab === "tester") {
    filterFields.push(
      {
        name: "event",
        label: "Event",
        type: "select",
        value: filters.testerEvent,
        options: [
          { value: "", label: "All events" },
          { value: "__upcoming__", label: "Upcoming events" },
          { value: "__completed__", label: "Completed events" },
          { value: "__none__", label: "No event specified" },
          ...events.map((event) => ({
            value: event.id,
            label: `${event.title} - ${formatShortDate(event.start_date)} - ${event.city}`,
          })),
        ],
      },
      {
        name: "has_phone",
        label: "Phone",
        type: "select",
        value: filters.testerHasPhone,
        options: [
          { value: "", label: "Any" },
          { value: "yes", label: "Has phone" },
          { value: "no", label: "No phone" },
        ],
      },
      {
        name: "consent",
        label: "Marketing consent",
        type: "select",
        value: filters.testerConsent,
        options: [
          { value: "", label: "Any" },
          { value: "yes", label: "Consent given" },
          { value: "no", label: "No consent" },
        ],
      },
      {
        name: "brand",
        label: "Brands tested",
        type: "chips",
        multiple: true,
        values: filters.testerBrandIds,
        options: [
          { value: "", label: "All brands" },
          ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
        ],
      },
    );
  }

  const activeChips: string[] = [];
  if (filters.q) activeChips.push(`Search: ${filters.q}`);
  if (filters.from) activeChips.push(`From ${filters.from}`);
  if (filters.to) activeChips.push(`To ${filters.to}`);
  if (filters.region) activeChips.push(`Region: ${filters.region === "__none__" ? "Not specified" : regionNames[filters.region] ?? filters.region}`);
  if (filters.country) activeChips.push(`Country: ${filters.country === "__none__" ? "Not specified" : filters.country}`);
  if (filters.status) activeChips.push(`Status: ${STATUS_LABELS[filters.status] ?? filters.status}`);
  if (filters.assigned) activeChips.push(`Assigned: ${filters.assigned === "admin_only" ? "Admin only" : staffEmails.get(filters.assigned) ?? "Staff"}`);
  if (filters.locale) activeChips.push(`Language: ${languages.find((language) => language.code === filters.locale)?.native_name ?? filters.locale}`);
  if (filters.channel) activeChips.push(`Channel: ${filters.channel}`);
  if (filters.website) activeChips.push(`Website: ${filters.website === "yes" ? "Present" : "Missing"}`);
  if (filters.instagram) activeChips.push(`Instagram: ${filters.instagram === "yes" ? "Present" : "Missing"}`);
  if (filters.tiktok) activeChips.push(`TikTok: ${filters.tiktok === "yes" ? "Present" : "Missing"}`);
  if (filters.organization) activeChips.push(`Organization: ${filters.organization}`);
  if (filters.participantsMin) activeChips.push(`Participants min: ${filters.participantsMin}`);
  if (filters.participantsMax) activeChips.push(`Participants max: ${filters.participantsMax}`);
  if (filters.preferredDates) activeChips.push(`Preferred dates: ${filters.preferredDates}`);
  if (filters.testerBrandIds.length > 0) {
    activeChips.push(`Brands: ${filters.testerBrandIds.map((id) => brandNameById.get(id) ?? id).join(", ")}`);
  }
  if (filters.testerEvent) {
    const eventLabel =
      filters.testerEvent === "__upcoming__"
        ? "Upcoming events"
        : filters.testerEvent === "__completed__"
          ? "Completed events"
          : filters.testerEvent === "__none__"
            ? "No event"
            : events.find((event) => event.id === filters.testerEvent)?.title ?? filters.testerEvent;
    activeChips.push(`Event: ${eventLabel}`);
  }
  if (filters.testerHasPhone) activeChips.push(`Phone: ${filters.testerHasPhone === "yes" ? "Has phone" : "No phone"}`);
  if (filters.testerConsent) activeChips.push(`Consent: ${filters.testerConsent === "yes" ? "Given" : "No"}`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Central database</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Contact directory</h1>
          <p className="mt-2 text-sm text-muted">
            Players, brands, clubs and testers in one workspace. Filter, export and open any record.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={exportHref} className="btn btn-navy btn-sm" download>
            <Download size={15} /> Export CSV ({total})
          </Link>
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm">Add contact</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value === "all" ? "/admin/contacts" : `/admin/contacts?tab=${tab.value}`}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
              filters.tab === tab.value
                ? "bg-navy text-white"
                : "bg-white text-navy shadow-soft hover:bg-ice"
            }`}
          >
            {tab.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${filters.tab === tab.value ? "bg-white/15 text-white" : "bg-ice text-brand-ink"}`}>
              {tabCounts.get(tab.value) ?? 0}
            </span>
          </Link>
        ))}
      </div>

      {typeof rawParams.assigned === "string" && rawParams.assigned === "1" && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Assignment saved.
        </p>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-muted">
              Quick date range
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ["Today", todayDate, todayDate],
                ["7 days", dateDaysAgo(6), todayDate],
                ["30 days", dateDaysAgo(29), todayDate],
                ["This month", monthStart, todayDate],
              ].map(([label, from, to]) => (
                <Link
                  key={label}
                  href={withDate(from, to)}
                  className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-600 text-navy hover:bg-ice"
                >
                  {label}
                </Link>
              ))}
              <Link
                href={withDate("", "")}
                className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-600 text-muted hover:bg-ice"
              >
                All time
              </Link>
            </div>
          </div>
          <div className="text-right text-sm text-muted">
            <p className="font-600 text-navy">
              {total === 0
                ? "0 contacts"
                : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} of ${total}`}
            </p>
            <p className="mt-0.5 text-xs">{allRows.length} total in your scope</p>
          </div>
        </div>

        <details className="mt-5 border-t border-line pt-4" open={activeChips.length > 0 || undefined}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="font-display text-sm font-700 uppercase tracking-[0.08em] text-navy">
              Search &amp; filters
            </span>
            <span className="flex items-center gap-2 text-xs text-muted">
              {activeChips.length > 0 && (
                <span className="rounded-full bg-brand px-2 py-0.5 text-white">{activeChips.length} active</span>
              )}
              <span className="text-brand-ink">Open / close</span>
            </span>
          </summary>
          <div className="mt-3">
            <AdminFilters fields={filterFields} resetHref={resetHref} />
          </div>
        </details>

        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
              Active filters:
            </span>
            {activeChips.map((chip) => (
              <span key={chip} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-600 text-amber-900">
                {chip}
              </span>
            ))}
            <Link href={resetHref} className="text-xs font-700 text-brand-ink underline">
              Reset all
            </Link>
          </div>
        )}
      </section>

      {rows.length > 0 && (
        <div className="space-y-3 md:hidden">
          {rows.map((row) => (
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
                <span className="shrink-0 rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-700 uppercase text-brand-ink">{row.source}</span>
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
              <Link href={`/admin/contacts/${row.source}/${row.id}`} className="btn btn-secondary btn-sm mt-3 inline-flex">
                Open contact <ExternalLink size={13} />
              </Link>
            </article>
          ))}
        </div>
      )}

      <div className="hidden overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:block">
        {rows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-muted">No contacts match these filters.</p>
            <Link href={resetHref} className="btn btn-secondary btn-sm mt-4">Reset filters</Link>
          </div>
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
                {rows.map((row) => (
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
                      <span className="rounded-full bg-ice px-2 py-0.5 font-700 uppercase text-brand-ink">{row.source}</span>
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
                      {row.preferred_dates && <span className="block">Dates: {row.preferred_dates}</span>}
                      {row.brand_ids && row.brand_ids.length > 0 && (
                        <span className="block">
                          Brands: {row.brand_ids.map((id) => brandNameById.get(id) ?? "Brand").join(", ")}
                        </span>
                      )}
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
                      <Link href={`/admin/contacts/${row.source}/${row.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand-ink hover:underline">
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

      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: pages }, (_, index) => index + 1).map((pageNumber) => (
            <Link
              key={pageNumber}
              href={hrefFor(filters, pageNumber)}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${pageNumber === currentPage ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}
            >
              {pageNumber}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
