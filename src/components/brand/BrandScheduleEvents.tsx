"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import BentoEventCard from "@/components/BentoEventCard";
import { requestEventParticipation } from "@/actions/brand-portal";
import { useI18n } from "@/components/I18nProvider";
import { formatMonthKey } from "@/lib/format";
import type { BrandEventRequest, EventWithBrands } from "@/lib/types";

const STATUS_LABELS = {
  requested: "Requested - invoice pending",
  invoiced: "Invoiced",
  paid: "Paid",
} as const;

type CategoryFilter = "all" | "tournaments" | "club";

export default function BrandScheduleEvents({
  events,
  requests,
}: {
  events: EventWithBrands[];
  requests: BrandEventRequest[];
}) {
  const { regions, t } = useI18n();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [month, setMonth] = useState("all");
  const [region, setRegion] = useState("all");
  const [country, setCountry] = useState("all");

  const requestByEvent = new Map(
    requests.map((request) => [request.event_id, request]),
  );

  const regionOrder = useMemo(
    () => new Map(regions.map((item) => [item.code, item.sort_order])),
    [regions],
  );
  const availableRegions = useMemo(
    () =>
      Array.from(new Set(events.map((event) => event.region).filter(Boolean))).sort(
        (a, b) => (regionOrder.get(a) ?? 99) - (regionOrder.get(b) ?? 99),
      ),
    [events, regionOrder],
  );
  const showRegion =
    availableRegions.length > 0 &&
    !(events.length === 1 && availableRegions.length === 1 && availableRegions[0] === "europe");
  const countries = useMemo(
    () =>
      Array.from(new Set(events.map((event) => event.country)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [events],
  );
  const months = useMemo(
    () =>
      Array.from(new Set(events.map((event) => event.start_date.slice(0, 7))))
        .filter(Boolean)
        .sort(),
    [events],
  );

  const filtered = useMemo(
    () =>
      events.filter((event) => {
        const categoryMatch =
          category === "all" ||
          (category === "tournaments" && event.category !== "CLUB_DEMO") ||
          (category === "club" && event.category === "CLUB_DEMO");
        const regionMatch = region === "all" || event.region === region;
        const countryMatch = country === "all" || event.country === country;
        const monthMatch = month === "all" || event.start_date.startsWith(month);
        return categoryMatch && regionMatch && countryMatch && monthMatch;
      }),
    [events, category, month, region, country],
  );

  const hasFilters =
    category !== "all" || month !== "all" || region !== "all" || country !== "all";
  const resetFilters = () => {
    setCategory("all");
    setMonth("all");
    setRegion("all");
    setCountry("all");
  };

  return (
    <div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setFiltersOpen((value) => !value)}
          aria-expanded={filtersOpen}
          aria-controls="brand-schedule-filters"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-navy transition-colors hover:border-brand/40"
        >
          Filters
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white ${
              filtersOpen ? "" : "pulse-plus"
            }`}
          >
            {filtersOpen ? <Minus size={14} /> : <Plus size={14} />}
          </span>
        </button>
      </div>

      {filtersOpen && (
        <div
          id="brand-schedule-filters"
          className="mt-3 rounded-xl border border-line bg-white p-4"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter events by type"
            >
              {(
                [
                  ["all", "All events"],
                  ["tournaments", "Tournaments"],
                  ["club", "Club demos"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  aria-pressed={category === value}
                  className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.08em] transition-colors ${
                    category === value
                      ? "bg-navy text-white"
                      : "bg-ice text-navy hover:bg-mist"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="brand-month-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  Month
                </label>
                <div className="relative">
                  <select
                    id="brand-month-filter"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                    className="h-10 appearance-none rounded-lg border border-line bg-white pl-3 pr-10 text-sm font-500 text-navy"
                  >
                    <option value="all">All months</option>
                    {months.map((item) => (
                      <option key={item} value={item}>
                        {formatMonthKey(item)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                </div>
              </div>
              {showRegion && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="brand-region-filter"
                    className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                  >
                    {t("region.label")}
                  </label>
                  <div className="relative">
                    <select
                      id="brand-region-filter"
                      value={region}
                      onChange={(event) => setRegion(event.target.value)}
                      className="h-10 appearance-none rounded-lg border border-line bg-white pl-3 pr-10 text-sm font-500 text-navy"
                    >
                      <option value="all">{t("region.all")}</option>
                      {availableRegions.map((item) => (
                        <option key={item} value={item}>
                          {t(`region.${item}`)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2">
                <label
                  htmlFor="brand-country-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  Country
                </label>
                <div className="relative">
                  <select
                    id="brand-country-filter"
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    className="h-10 appearance-none rounded-lg border border-line bg-white pl-3 pr-10 text-sm font-500 text-navy"
                  >
                    <option value="all">All countries</option>
                    {countries.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                </div>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-600 text-brand transition-colors hover:bg-ice"
                >
                  <RotateCcw size={14} />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <p className="font-display text-2xl font-700 uppercase text-navy">
            No events match these filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn btn-secondary btn-sm mt-4"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => {
            const request = requestByEvent.get(event.id);
            const action = request ? (
              <div className="rounded-xl border border-line bg-ice p-4">
                <label className="flex cursor-not-allowed items-center gap-2.5 text-sm font-600 text-navy">
                  <input
                    type="checkbox"
                    checked
                    readOnly
                    disabled
                    className="h-5 w-5 accent-[#285fbf]"
                  />
                  Participation selected - locked
                </label>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-700 uppercase tracking-[0.08em] text-brand">
                  <CheckCircle2 size={14} />
                  {STATUS_LABELS[request.status]}
                </p>
              </div>
            ) : (
              <form action={requestEventParticipation}>
                <input type="hidden" name="event_id" value={event.id} />
                <button
                  type="submit"
                  className="flex w-full items-center gap-2.5 rounded-lg border border-line px-4 py-3 text-left text-sm font-600 text-navy transition-colors hover:border-brand hover:bg-ice"
                  title="Once selected, this choice cannot be undone."
                >
                  <span className="pointer-events-none flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-navy" />
                  <span>
                    Select this event
                    <span className="mt-0.5 block text-xs font-400 text-muted">
                      Locked once clicked - invoice requested separately
                    </span>
                  </span>
                </button>
              </form>
            );

            const badge = request ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-700 uppercase tracking-[0.08em] text-brand">
                <CheckCircle2 size={13} />
                {STATUS_LABELS[request.status]}
              </span>
            ) : null;

            return (
              <BentoEventCard
                key={event.id}
                event={event}
                action={action}
                badge={badge}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
