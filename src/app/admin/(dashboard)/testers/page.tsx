import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  Trash2,
  Users,
} from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteTester } from "@/actions/testers";
import { requireStaffContext } from "@/lib/auth";
import { filterScopedRows } from "@/lib/admin-scope";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters, getEventOptions } from "@/lib/brand-portal";
import { getKnownTags, getStaffCountryOptions } from "@/lib/admin-crm";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { getRegions } from "@/lib/regions";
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

export default async function AdminTestersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const rawParams = await searchParams;
  const pickParam = (key: string) => {
    const value = rawParams[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const period = ["today", "7d", "30d", "month"].includes(pickParam("period"))
    ? pickParam("period")
    : "all";
  const now = new Date();
  let from = "";
  let to = "";
  if (period !== "all") {
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (period === "7d") startDate.setUTCDate(startDate.getUTCDate() - 6);
    if (period === "30d") startDate.setUTCDate(startDate.getUTCDate() - 29);
    if (period === "month") startDate.setUTCDate(1);
    from = startDate.toISOString().slice(0, 10);
    to = now.toISOString().slice(0, 10);
  }
  const params = { ...rawParams, ...(from ? { from } : {}), ...(to ? { to } : {}) };
  const filters = parseTesterFilters(params);
  const [rawTesters, brands, events, regions, knownTags, countryOptions] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
    getEventOptions(),
    getRegions(),
    getKnownTags(),
    getStaffCountryOptions(),
  ]);
  const allTesters = filterScopedRows(context, rawTesters);
  const filtered = filterTesters(allTesters, brands, filters);
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const testerRegions = Array.from(
    new Set(allTesters.map((tester) => tester.region).filter((value): value is string => Boolean(value))),
  ).sort(
    (a, b) =>
      (regions.find((region) => region.code === a)?.sort_order ?? 99) -
      (regions.find((region) => region.code === b)?.sort_order ?? 99),
  );
  const exportQuery = testerFiltersToQuery(filters);
  const activeFilterCount = [
    Boolean(filters.q),
    Boolean(filters.event),
    Boolean(filters.region),
    Boolean(filters.country),
    period !== "all",
    filters.brandIds.length > 0,
    Boolean(filters.tag),
  ].filter(Boolean).length;
  const filterFields: AdminFilterField[] = [
    { name: "q", label: "Search", type: "search", value: filters.q, placeholder: "Name, email, phone, city, country, event, brand...", wide: true },
    { name: "event", label: "Event", type: "select", value: filters.event, options: [
      { value: "", label: "All events" },
      { value: "__none__", label: "No event specified" },
      ...events.map((event) => ({ value: event.id, label: `${event.title} - ${formatShortDate(event.start_date)} - ${event.city}` })),
    ] },
    { name: "region", label: "Region", type: "select", value: filters.region, options: [
      { value: "", label: "All regions" },
      ...(testerRegions.length > 0 ? testerRegions : []).map((code) => ({ value: code, label: regionNames[code] ?? code })),
    ] },
    { name: "country", label: "Country", type: "select", value: filters.country, options: [
      { value: "", label: "All countries" },
      ...countryOptions.map((country) => ({ value: country, label: country })),
    ] },
    { name: "period", label: "Submitted", type: "select", value: period, options: [
      { value: "all", label: "All time" },
      { value: "today", label: "Today" },
      { value: "7d", label: "Last 7 days" },
      { value: "30d", label: "Last 30 days" },
      { value: "month", label: "This month" },
    ] },
    { name: "brand", label: "Brand", type: "chips", value: filters.brandIds[0] ?? "", options: [
      { value: "", label: "All brands" },
      ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
    ] },
    { name: "tag", label: "Tag", type: "chips", value: filters.tag, options: [
      { value: "", label: "All tags" },
      ...knownTags.map((tag) => ({ value: tag, label: tag })),
    ] },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Player feedback
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Testers
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          People who tested demo gear and agreed to be contacted by brand
          partners. Filter, search and export the matching tester data.
        </p>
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
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            {context.role === "admin" && (
              <Link href={`/admin/testers/export${exportQuery ? `?${exportQuery}` : ""}`} className="btn btn-navy btn-sm" download>
                <Download size={15} /> Export CSV ({filtered.length})
              </Link>
            )}
            <span className="ml-auto text-sm text-muted">Showing {filtered.length} of {allTesters.length} testers</span>
          </div>
        </div>
      </details>

      {allTesters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Users size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No testers yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Submissions from the brands page will appear here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            No testers match these filters
          </h2>
          <Link href="/admin/testers" className="btn btn-secondary btn-sm mt-4">
            Reset filters
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((tester) => (
            <article
              key={tester.id}
              className="rounded-2xl border border-line bg-white p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-800 uppercase text-navy">
                      {tester.full_name}
                    </h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-emerald-700">
                      Marketing consent
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Submitted {formatDateTime(tester.created_at)}
                  </p>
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
                <p>
                  <span className="font-700 text-muted">Email:</span>{" "}
                  <a href={`mailto:${tester.email}`} className="font-600 underline">
                    {tester.email}
                  </a>
                </p>
                <p>
                  <span className="font-700 text-muted">Phone:</span>{" "}
                  {tester.phone || "-"}
                </p>
                <p>
                  <span className="font-700 text-muted">Location:</span>{" "}
                  {tester.city}, {tester.country}
                  {tester.region ? ` · ${regionNames[tester.region] ?? tester.region}` : ""}
                </p>
                <p>
                  <span className="font-700 text-muted">Event:</span>{" "}
                  {tester.events
                    ? `${tester.events.title} - ${formatShortDate(tester.events.start_date)}`
                    : "Not specified"}
                </p>
                <p className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <span className="font-700 text-muted">Brands:</span>{" "}
                  {tester.brand_ids
                    .map((id) => brandNames.get(id) ?? "Brand")
                    .join(", ")}
                </p>
                <p className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
                  <span className="font-700 text-muted">Tags:</span>
                  {(tester.tags ?? []).map((tag) => (
                    <span key={tag} className="rounded-full bg-white px-2 py-0.5 text-[0.65rem] font-600 text-navy">{tag}</span>
                  ))}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
