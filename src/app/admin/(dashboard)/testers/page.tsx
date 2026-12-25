import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  Filter,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteTester } from "@/actions/testers";
import { requireStaffContext } from "@/lib/auth";
import { filterScopedRows } from "@/lib/admin-scope";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters, getEventOptions } from "@/lib/brand-portal";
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
  const params = await searchParams;
  const filters = parseTesterFilters(params);
  const [rawTesters, brands, events, regions] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
    getEventOptions(),
    getRegions(),
  ]);
  const allTesters = filterScopedRows(context, rawTesters);
  const filtered = filterTesters(allTesters, brands, filters);
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const countries = Array.from(
    new Set(allTesters.map((tester) => tester.country).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const testerRegions = Array.from(
    new Set(allTesters.map((tester) => tester.region).filter((value): value is string => Boolean(value))),
  ).sort(
    (a, b) =>
      (regions.find((region) => region.code === a)?.sort_order ?? 99) -
      (regions.find((region) => region.code === b)?.sort_order ?? 99),
  );
  const exportQuery = testerFiltersToQuery(filters);
  const hasFilters =
    Boolean(filters.q) ||
    Boolean(filters.event) ||
    Boolean(filters.region) ||
    Boolean(filters.country) ||
    Boolean(filters.from) ||
    Boolean(filters.to) ||
    filters.brandIds.length > 0;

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

      <form
        method="get"
        action="/admin/testers"
        className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
      >
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Filter testers
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="admin-label" htmlFor="tester-search">
              Search
            </label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                id="tester-search"
                type="search"
                name="q"
                defaultValue={filters.q}
                className="admin-input pl-9"
                placeholder="Name, email, phone, city, brand, event..."
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="admin-label" htmlFor="tester-event-filter">
              Event
            </label>
            <select
              id="tester-event-filter"
              name="event"
              defaultValue={filters.event}
              className="admin-input"
            >
              <option value="">All events</option>
              <option value="__none__">No event specified</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} - {formatShortDate(event.start_date)} -{" "}
                  {event.city}
                </option>
              ))}
            </select>
          </div>
          {testerRegions.length > 0 && (
            <div className="md:col-span-3">
              <label className="admin-label" htmlFor="tester-region-filter">
                Region
              </label>
              <select
                id="tester-region-filter"
                name="region"
                defaultValue={filters.region}
                className="admin-input"
              >
                <option value="">All regions</option>
                {testerRegions.map((code) => (
                  <option key={code} value={code}>
                    {regionNames[code] ?? code}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="md:col-span-3">
            <label className="admin-label" htmlFor="tester-country-filter">
              Country
            </label>
            <select
              id="tester-country-filter"
              name="country"
              defaultValue={filters.country}
              className="admin-input"
            >
              <option value="">All countries</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="admin-label" htmlFor="tester-from-filter">
              Submitted from
            </label>
            <input
              id="tester-from-filter"
              type="date"
              name="from"
              defaultValue={filters.from}
              className="admin-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="admin-label" htmlFor="tester-to-filter">
              Submitted to
            </label>
            <input
              id="tester-to-filter"
              type="date"
              name="to"
              defaultValue={filters.to}
              className="admin-input"
            />
          </div>
        </div>

        <div className="mt-4">
          <span className="admin-label">Brands (match any selected)</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {brands.map((brand) => (
              <label
                key={brand.id}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-500 text-navy transition-colors hover:bg-ice"
              >
                <input
                  type="checkbox"
                  name="brand"
                  value={brand.id}
                  defaultChecked={filters.brandIds.includes(brand.id)}
                  className="h-4 w-4 accent-[#285fbf]"
                />
                {brand.name}
              </label>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <button type="submit" className="btn btn-primary btn-sm">
            <Filter size={15} />
            Apply filters
          </button>
          {hasFilters && (
            <Link href="/admin/testers" className="btn btn-secondary btn-sm">
              <RotateCcw size={15} />
              Reset
            </Link>
          )}
          {context.role === "admin" && (
            <Link
              href={`/admin/testers/export${exportQuery ? `?${exportQuery}` : ""}`}
              className="btn btn-navy btn-sm"
              download
            >
              <Download size={15} />
              Export CSV ({filtered.length})
            </Link>
          )}
          <span className="ml-auto text-sm text-muted">
            Showing {filtered.length} of {allTesters.length} testers
          </span>
        </div>
      </form>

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
