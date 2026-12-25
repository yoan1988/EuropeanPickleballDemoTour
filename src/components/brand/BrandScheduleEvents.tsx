"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import BentoEventCard from "@/components/BentoEventCard";
import { requestEventParticipation, saveBrandScheduleFilters } from "@/actions/brand-portal";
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
  savedFilters,
}: {
  events: EventWithBrands[];
  requests: BrandEventRequest[];
  savedFilters?: { category: string; region: string; country: string };
}) {
  const { regions, t } = useI18n();
  const savedCategory = ["all", "tournaments", "club"].includes(savedFilters?.category ?? "")
    ? (savedFilters?.category as CategoryFilter)
    : "all";
  const savedRegion =
    savedFilters?.region && events.some((event) => event.region === savedFilters.region)
      ? savedFilters.region
      : "all";
  const savedCountry =
    savedFilters?.country && events.some((event) => event.country === savedFilters.country)
      ? savedFilters.country
      : "all";
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>(savedCategory);
  const [month, setMonth] = useState("all");
  const [region, setRegion] = useState(savedRegion);
  const [country, setCountry] = useState(savedCountry);
  const [savedNotice, setSavedNotice] = useState(false);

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
  const hasSavedFilters = category !== "all" || region !== "all" || country !== "all";

  const persistFilters = (
    nextCategory: CategoryFilter,
    nextRegion: string,
    nextCountry: string,
  ) => {
    void saveBrandScheduleFilters({
      category: nextCategory,
      region: nextRegion,
      country: nextCountry,
    })
      .then((result) => {
        if (result?.ok) {
          setSavedNotice(true);
          window.setTimeout(() => setSavedNotice(false), 1800);
        }
      })
      .catch(() => undefined);
  };

  const applyCategory = (value: CategoryFilter) => {
    setCategory(value);
    persistFilters(value, region, country);
  };

  const applyRegion = (value: string) => {
    let nextCountry = country;
    if (
      value !== "all" &&
      nextCountry !== "all" &&
      !events.some((event) => event.region === value && event.country === nextCountry)
    ) {
      nextCountry = "all";
    }
    setRegion(value);
    setCountry(nextCountry);
    persistFilters(category, value, nextCountry);
  };

  const applyCountry = (value: string) => {
    setCountry(value);
    persistFilters(category, region, value);
  };

  const resetFilters = () => {
    setCategory("all");
    setMonth("all");
    setRegion("all");
    setCountry("all");
    persistFilters("all", "all", "all");
  };

  return (
    <div>
      <div className="flex items-center justify-end gap-3">
        {savedNotice && (
          <span className="text-xs font-600 text-brand">{t("brandPortal.filtersSaved")}</span>
        )}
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
                  onClick={() => applyCategory(value)}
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
                      onChange={(event) => applyRegion(event.target.value)}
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
                    onChange={(event) => applyCountry(event.target.value)}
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

      {hasSavedFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
            {t("brandPortal.savedFilters")}:
          </span>
          {category !== "all" && (
            <button type="button" onClick={() => applyCategory("all")} className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-600 text-white">
              {category === "tournaments" ? "Tournaments" : "Club demos"} <X size={13} />
            </button>
          )}
          {region !== "all" && (
            <button type="button" onClick={() => applyRegion("all")} className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-xs font-600 text-white">
              {t(`region.${region}`)} <X size={13} />
            </button>
          )}
          {country !== "all" && (
            <button type="button" onClick={() => applyCountry("all")} className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-1 text-xs font-600 text-navy">
              {country} <X size={13} />
            </button>
          )}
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
            ) : !event.shipping_location ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                Shipping destination is not configured for this event yet. Contact the tour team before sending paddles.
              </div>
            ) : !event.stock_received ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-700 text-amber-900">Send demo paddles first</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  Ship your demo paddles to <strong>{event.shipping_location.label}</strong> using the shipping address shown above. Event selection unlocks automatically when admin records their receipt.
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
                      Paddles received at destination · locked once clicked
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
                showEstimatedPlayers
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
