"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Clock3,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import BentoEventCard from "@/components/BentoEventCard";
import type { EventWithBrands } from "@/lib/types";
import { formatMonthKey } from "@/lib/format";
import { useI18n } from "@/components/I18nProvider";

type CategoryFilter = "all" | "tournaments" | "club";

export default function ScheduleSection({
  events,
}: {
  events: EventWithBrands[];
}) {
  const { locale, languages, regions, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [region, setRegion] = useState("all");
  const [country, setCountry] = useState("all");
  const [month, setMonth] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);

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

  const filtered = useMemo(() => {
    return events.filter((event) => {
      const categoryMatch =
        category === "all" ||
        (category === "tournaments" && event.category !== "CLUB_DEMO") ||
        (category === "club" && event.category === "CLUB_DEMO");
      const regionMatch = region === "all" || event.region === region;
      const countryMatch = country === "all" || event.country === country;
      const monthMatch = month === "all" || event.start_date.startsWith(month);
      return categoryMatch && regionMatch && countryMatch && monthMatch;
    });
  }, [events, category, region, country, month]);

  const upcomingAll = events.filter((event) => event.status === "upcoming");
  const upcoming = filtered
    .filter((event) => event.status === "upcoming")
    .sort((a, b) =>
      a.sort_order === b.sort_order
        ? a.start_date.localeCompare(b.start_date)
        : a.sort_order - b.sort_order,
    );
  const completed = filtered
    .filter((event) => event.status === "completed")
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
  const completedTotal = events.filter(
    (event) => event.status === "completed",
  ).length;

  const hasFilters =
    category !== "all" || region !== "all" || country !== "all" || month !== "all";
  const resetFilters = () => {
    setCategory("all");
    setRegion("all");
    setCountry("all");
    setMonth("all");
  };

  return (
    <div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setFiltersOpen((value) => !value)}
          aria-expanded={filtersOpen}
          aria-controls="schedule-filters"
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-navy transition-colors hover:border-brand/40"
        >
          {t("schedule.filters")}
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
          id="schedule-filters"
          className="mt-3 rounded-xl border border-line bg-white p-4"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t("schedule.filterAria")}
            >
              {(
                [
                  ["all", t("schedule.allEvents")],
                  ["tournaments", t("schedule.tournaments")],
                  ["club", t("schedule.clubDemos")],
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
                  htmlFor="month-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  {t("schedule.month")}
                </label>
                <div className="relative">
                  <select
                    id="month-filter"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                    className="h-10 appearance-none rounded-lg border border-line bg-white pl-3 pr-10 text-sm font-500 text-navy"
                  >
                    <option value="all">{t("schedule.allMonths")}</option>
                    {months.map((item) => (
                      <option key={item} value={item}>
                        {formatMonthKey(item, intlLocale)}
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
                    htmlFor="region-filter"
                    className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                  >
                    {t("region.label")}
                  </label>
                  <div className="relative">
                    <select
                      id="region-filter"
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
                  htmlFor="country-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  {t("schedule.country")}
                </label>
                <div className="relative">
                  <select
                    id="country-filter"
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    className="h-10 appearance-none rounded-lg border border-line bg-white pl-3 pr-10 text-sm font-500 text-navy"
                  >
                    <option value="all">{t("schedule.allCountries")}</option>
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
                  {t("schedule.reset")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {upcoming.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((event) => (
            <BentoEventCard key={event.id} event={event} />
          ))}
        </div>
      ) : upcomingAll.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-12 text-center sm:py-14">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CalendarDays size={28} />
          </span>
          <h3 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-800 uppercase leading-tight text-navy">
            {t("schedule.emptyTitle")}
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            {t("schedule.emptyText")}
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <p className="font-display text-2xl font-700 uppercase text-navy">
            {t("schedule.noMatch")}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn btn-secondary btn-sm mt-5"
          >
            {t("schedule.resetFilters")}
          </button>
        </div>
      )}

      {completedTotal > 0 && (
        <div className="mt-10">
          <button
            type="button"
            onClick={() => setShowCompleted((value) => !value)}
            aria-expanded={showCompleted}
            className="inline-flex items-center gap-2 font-display text-base font-700 uppercase tracking-[0.1em] text-navy transition-colors hover:text-brand"
          >
            <Clock3 size={18} />
            {showCompleted ? t("schedule.hidePast") : t("schedule.showPast")}
            <span className="rounded-full bg-mist px-2.5 py-0.5 text-sm">
              {completed.length}
            </span>
          </button>
          {showCompleted && (
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {completed.length > 0 ? (
                completed.map((event) => (
                  <BentoEventCard key={event.id} event={event} />
                ))
              ) : (
                <p className="text-sm text-muted">
                  {t("schedule.noPast")}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
