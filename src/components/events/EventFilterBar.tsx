"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  buildScheduleHref,
  EVENT_CATEGORY_OPTIONS,
  EVENT_STATUS_OPTIONS,
  normalizeEventFilters,
  readEventFilters,
  type CountryOption,
  type EventCategoryFilter,
  type EventFilterState,
  type EventStatusFilter,
} from "@/lib/event-schedule";

type FilterField = "category" | "status" | "region" | "country";

export default function EventFilterBar({
  fields = ["category", "status", "region", "country"],
  regions = [],
  countries = [],
  defaultFilters,
  persistFiltersAction,
}: {
  fields?: FilterField[];
  regions?: { code: string; name: string }[];
  countries?: CountryOption[];
  defaultFilters?: Partial<EventFilterState>;
  persistFiltersAction?: (filters: {
    category: EventCategoryFilter;
    region: string;
    country: string;
  }) => Promise<{ ok: boolean }>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const current = normalizeEventFilters(
    readEventFilters(searchParams, defaultFilters),
    regions.map((region) => region.code),
    countries,
  );
  const hasActiveFilters =
    current.category !== "all" ||
    current.status !== "all" ||
    current.region !== "all" ||
    current.country !== "all";

  const persist = async (next: EventFilterState) => {
    if (!persistFiltersAction) return;
    setSaving(true);
    try {
      const result = await persistFiltersAction({
        category: next.category,
        region: next.region,
        country: next.country,
      });
      if (result?.ok) {
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 2200);
      }
    } catch {
      // The filter URL still updates even if saving the preference fails.
    } finally {
      setSaving(false);
    }
  };

  const update = async (key: FilterField, value: string) => {
    let next: EventFilterState = { ...current };
    if (key === "category") next.category = value as EventCategoryFilter;
    if (key === "status") next.status = value as EventStatusFilter;
    if (key === "region") next.region = value;
    if (key === "country") next.country = value;

    if (next.region !== "all" && next.country !== "all") {
      const country = countries.find(
        (item) => item.name.toLowerCase() === next.country.toLowerCase(),
      );
      if (!country || country.region !== next.region) next.country = "all";
    }
    next = normalizeEventFilters(next, regions.map((region) => region.code), countries);

    if (persistFiltersAction && key !== "status") await persist(next);

    const updates: Record<string, string | null> = {
      [key]: key === "category" ? next.category : key === "status" ? next.status : key === "region" ? next.region : next.country,
    };
    if (key === "region" && next.country !== current.country) updates.country = next.country;
    const href = buildScheduleHref(pathname, searchParams, updates);
    startTransition(() => router.replace(href, { scroll: false }));
  };

  const reset = async () => {
    const cleared: EventFilterState = {
      category: "all",
      status: "all",
      region: "all",
      country: "all",
    };
    if (persistFiltersAction) await persist(cleared);
    const href = buildScheduleHref(pathname, searchParams, {
      category: null,
      status: null,
      region: null,
      country: null,
    });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  const visibleCountries = countries
    .filter((country) => current.region === "all" || country.region === current.region)
    .sort((a, b) => a.name.localeCompare(b.name));

  const busy = pending || saving;

  return (
    <section className="rounded-2xl border border-line bg-white p-4 shadow-soft">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {fields.includes("category") && (
          <div>
            <label className="admin-label" htmlFor="schedule-filter-category">
              Category
            </label>
            <select
              id="schedule-filter-category"
              value={current.category}
              onChange={(event) => void update("category", event.target.value)}
              disabled={busy}
              className="admin-input h-10"
            >
              {EVENT_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}
        {fields.includes("status") && (
          <div>
            <label className="admin-label" htmlFor="schedule-filter-status">
              Status
            </label>
            <select
              id="schedule-filter-status"
              value={current.status}
              onChange={(event) => void update("status", event.target.value)}
              disabled={busy}
              className="admin-input h-10"
            >
              {EVENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}
        {fields.includes("region") && (
          <div>
            <label className="admin-label" htmlFor="schedule-filter-region">
              Region
            </label>
            <select
              id="schedule-filter-region"
              value={current.region}
              onChange={(event) => void update("region", event.target.value)}
              disabled={busy}
              className="admin-input h-10"
            >
              <option value="all">All regions</option>
              {regions.map((region) => (
                <option key={region.code} value={region.code}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {fields.includes("country") && (
          <div>
            <label className="admin-label" htmlFor="schedule-filter-country">
              Country
            </label>
            <select
              id="schedule-filter-country"
              value={current.country}
              onChange={(event) => void update("country", event.target.value)}
              disabled={busy || visibleCountries.length === 0}
              className="admin-input h-10"
            >
              <option value="all">All countries</option>
              {visibleCountries.map((country) => (
                <option key={`${country.region}:${country.name}`} value={country.name}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => void reset()}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-600 text-brand-ink transition-colors hover:bg-ice disabled:opacity-50"
          >
            <RotateCcw size={14} />
            Reset filters
          </button>
        )}
        {savedNotice && <span className="text-xs font-600 text-brand-ink">Filters saved</span>}
      </div>
    </section>
  );
}
