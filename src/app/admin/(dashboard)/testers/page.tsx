import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Download, Trash2, Users } from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteTester } from "@/actions/testers";
import { requireStaffContext } from "@/lib/auth";
import { filterScopedRows } from "@/lib/admin-scope";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters, getEventOptions } from "@/lib/brand-portal";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { getRegions } from "@/lib/regions";
import { getLanguages } from "@/lib/i18n";
import { formatDateTime, formatShortDate } from "@/lib/format";
import {
  filterTesters,
  parseTesterFilters,
  testerFiltersToQuery,
} from "@/lib/tester-filters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Testers",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 50;

function dateDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export default async function AdminTestersPage({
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
  const filters = parseTesterFilters(params);
  const page = Math.max(1, Number(typeof rawParams.page === "string" ? rawParams.page : "1") || 1);
  const [rawTesters, brands, events, regions, languages] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
    getEventOptions(),
    getRegions(),
    getLanguages(),
  ]);
  const allTesters = filterScopedRows(context, rawTesters);
  const filtered = filterTesters(allTesters, brands, filters);
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const baseQuery = testerFiltersToQuery(filters);
  const exportHref = `/admin/testers/export${baseQuery ? `?${baseQuery}` : ""}`;

  const hrefFor = (nextFilters: typeof filters, nextPage = 1) => {
    const query = new URLSearchParams(testerFiltersToQuery(nextFilters));
    if (nextPage > 1) query.set("page", String(nextPage));
    const text = query.toString();
    return `/admin/testers${text ? `?${text}` : ""}`;
  };
  const withDate = (from: string, to: string) => {
    const query = new URLSearchParams(testerFiltersToQuery({ ...filters, from, to }));
    const text = query.toString();
    return `/admin/testers${text ? `?${text}` : ""}`;
  };

  const testerRegions = Array.from(
    new Set(allTesters.map((tester) => tester.region || "__none__")),
  ).sort((a, b) => {
    if (a === "__none__") return 1;
    if (b === "__none__") return -1;
    return (
      (regions.find((region) => region.code === a)?.sort_order ?? 99) -
      (regions.find((region) => region.code === b)?.sort_order ?? 99)
    );
  });
  const testerCountries = Array.from(new Set(allTesters.map((tester) => tester.country).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const testerLocales = Array.from(new Set(allTesters.map((tester) => tester.locale || "en"))).sort();

  const filterFields: AdminFilterField[] = [
    { name: "q", label: "Search", type: "search", value: filters.q, placeholder: "Name, email, phone, city, country, event, brand...", wide: true },
    { name: "from", label: "Submitted from", type: "date", value: filters.from },
    { name: "to", label: "Submitted to", type: "date", value: filters.to },
    { name: "event", label: "Event", type: "select", value: filters.event, options: [
      { value: "", label: "All events" },
      { value: "__upcoming__", label: "Upcoming events" },
      { value: "__completed__", label: "Completed events" },
      { value: "__none__", label: "No event specified" },
      ...events.map((event) => ({ value: event.id, label: `${event.title} - ${formatShortDate(event.start_date)} - ${event.city}` })),
    ] },
    { name: "region", label: "Region", type: "select", value: filters.region, options: [
      { value: "", label: "All regions" },
      ...testerRegions.map((code) => ({ value: code, label: code === "__none__" ? "Not specified" : regionNames[code] ?? code })),
    ] },
    { name: "country", label: "Country", type: "select", value: filters.country, options: [
      { value: "", label: "All countries" },
      ...testerCountries.map((country) => ({ value: country, label: country })),
    ] },
    { name: "locale", label: "Language", type: "select", value: filters.locale, options: [
      { value: "", label: "All languages" },
      ...testerLocales.map((code) => ({ value: code, label: languages.find((language) => language.code === code)?.native_name ?? code })),
    ] },
    { name: "has_phone", label: "Phone", type: "select", value: filters.hasPhone, options: [
      { value: "", label: "Any" },
      { value: "yes", label: "Has phone" },
      { value: "no", label: "No phone" },
    ] },
    { name: "consent", label: "Marketing consent", type: "select", value: filters.consent, options: [
      { value: "", label: "Any" },
      { value: "yes", label: "Consent given" },
      { value: "no", label: "No consent" },
    ] },
    { name: "sort", label: "Sort", type: "select", value: filters.sort, options: [
      { value: "newest", label: "Newest first" },
      { value: "oldest", label: "Oldest first" },
      { value: "name", label: "Name A–Z" },
      { value: "event_date", label: "Event date" },
    ] },
    { name: "brand", label: "Brands tested", type: "chips", multiple: true, values: filters.brandIds, options: [
      { value: "", label: "All brands" },
      ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
    ] },
  ];

  const activeChips: string[] = [];
  if (filters.q) activeChips.push(`Search: ${filters.q}`);
  if (filters.from) activeChips.push(`From ${filters.from}`);
  if (filters.to) activeChips.push(`To ${filters.to}`);
  if (filters.event) {
    const eventLabel =
      filters.event === "__upcoming__"
        ? "Upcoming events"
        : filters.event === "__completed__"
          ? "Completed events"
          : filters.event === "__none__"
            ? "No event"
            : events.find((event) => event.id === filters.event)?.title ?? filters.event;
    activeChips.push(`Event: ${eventLabel}`);
  }
  if (filters.region) activeChips.push(`Region: ${filters.region === "__none__" ? "Not specified" : regionNames[filters.region] ?? filters.region}`);
  if (filters.country) activeChips.push(`Country: ${filters.country}`);
  if (filters.locale) activeChips.push(`Language: ${languages.find((language) => language.code === filters.locale)?.native_name ?? filters.locale}`);
  if (filters.hasPhone) activeChips.push(`Phone: ${filters.hasPhone === "yes" ? "Has phone" : "No phone"}`);
  if (filters.consent) activeChips.push(`Consent: ${filters.consent === "yes" ? "Given" : "No"}`);
  if (filters.brandIds.length > 0) activeChips.push(`Brands: ${filters.brandIds.map((id) => brandNames.get(id) ?? id).join(", ")}`);
  if (filters.sort !== "newest") activeChips.push(`Sort: ${filters.sort.replace("_", " ")}`);

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">Player feedback</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Testers</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            People who tested demo gear and agreed to be contacted by brand partners. Filter, search and export the matching tester data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={exportHref} className="btn btn-navy btn-sm" download>
            <Download size={15} /> Export CSV ({total})
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-muted">Quick date range</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ["Today", today, today],
                ["7 days", dateDaysAgo(6), today],
                ["30 days", dateDaysAgo(29), today],
                ["This month", monthStart, today],
              ].map(([label, from, to]) => (
                <Link key={label} href={withDate(from, to)} className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-600 text-navy hover:bg-ice">
                  {label}
                </Link>
              ))}
              <Link href={withDate("", "")} className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-600 text-muted hover:bg-ice">
                All time
              </Link>
            </div>
          </div>
          <div className="text-right text-sm text-muted">
            <p className="font-600 text-navy">
              {total === 0
                ? "0 testers"
                : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} of ${total}`}
            </p>
            <p className="mt-0.5 text-xs">{allTesters.length} total in your scope</p>
          </div>
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <AdminFilters fields={filterFields} resetHref="/admin/testers" />
        </div>
        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">Active filters:</span>
            {activeChips.map((chip) => (
              <span key={chip} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-600 text-amber-900">{chip}</span>
            ))}
            <Link href="/admin/testers" className="text-xs font-700 text-brand underline">Reset all</Link>
          </div>
        )}
      </section>

      {allTesters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Users size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No testers yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">Submissions from the brands page will appear here.</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">No testers match these filters</h2>
          <Link href="/admin/testers" className="btn btn-secondary btn-sm mt-4">Reset filters</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((tester) => (
            <article key={tester.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-800 uppercase text-navy">{tester.full_name}</h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-emerald-700">
                      Marketing consent
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">Submitted {formatDateTime(tester.created_at)}{tester.locale ? ` · ${tester.locale}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/admin/testers/${tester.id}`} className="btn btn-secondary btn-sm">Open / Edit</Link>
                  {context.role === "admin" && (
                    <form action={deleteTester}>
                      <input type="hidden" name="id" value={tester.id} />
                      <ConfirmSubmitButton
                        message={`Delete tester ${tester.full_name}? This cannot be undone.`}
                        ariaLabel={`Delete tester ${tester.full_name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              </div>
              <div className="mt-4 grid gap-2 rounded-xl bg-ice p-4 text-sm text-navy sm:grid-cols-2">
                <p><span className="font-700 text-muted">Email:</span>{" "}<a href={`mailto:${tester.email}`} className="font-600 underline">{tester.email}</a></p>
                <p><span className="font-700 text-muted">Phone:</span>{" "}{tester.phone || "-"}</p>
                <p><span className="font-700 text-muted">Location:</span>{" "}{tester.city}, {tester.country}{tester.region ? ` · ${regionNames[tester.region] ?? tester.region}` : ""}</p>
                <p><span className="font-700 text-muted">Event:</span>{" "}{tester.events ? `${tester.events.title} - ${formatShortDate(tester.events.start_date)}` : "Not specified"}</p>
                <p className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <span className="font-700 text-muted">Brands:</span>{" "}
                  {(tester.brand_ids ?? []).map((id) => brandNames.get(id) ?? "Brand").join(", ")}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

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
