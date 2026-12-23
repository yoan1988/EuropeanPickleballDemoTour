"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  ArrowUpRight,
  ChevronDown,
  MapPin,
  Clock3,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import type { Brand, EventCategory, EventWithBrands } from "@/lib/types";
import { formatCategory, formatEventDate, formatMonthKey } from "@/lib/format";

type CategoryFilter = "all" | "tournaments" | "club";

const categoryStyles: Record<EventCategory, string> = {
  PPA: "bg-navy text-white",
  APP: "bg-brand text-white",
  OPEN: "bg-sky text-navy",
  CLUB_DEMO: "bg-ball text-navy",
};

function BrandBadge({ brand }: { brand: Brand }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ice px-2.5 py-1"
      title={brand.name}
    >
      {brand.logo_url ? (
        <Image
          src={brand.logo_url}
          alt={brand.name}
          width={64}
          height={22}
          className="h-4 w-auto max-w-[64px] object-contain"
        />
      ) : (
        <span className="font-display text-xs font-700 uppercase tracking-[0.08em] text-navy">
          {brand.name}
        </span>
      )}
    </span>
  );
}

function EventCard({ event }: { event: EventWithBrands }) {
  const [open, setOpen] = useState(false);
  const imageSrc = event.image_url || "/images/event-placeholder.svg";

  if (!open) {
    return (
      <article className="overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full flex-col text-left"
          aria-label={`View event details for ${event.title}`}
        >
          <span className="relative block aspect-[16/10] w-full overflow-hidden bg-white">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
            />
          </span>
          <span className="flex w-full items-center justify-between gap-3 p-5">
            <span className="min-w-0">
              <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                {formatCategory(event.category)}
              </span>
              <span className="mt-1 block font-display text-2xl font-800 uppercase leading-tight text-navy">
                {event.title}
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                <CalendarDays size={14} />
                {formatEventDate(event.start_date, event.end_date)} -{" "}
                {event.city}, {event.country}
              </span>
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Plus size={17} />
            </span>
          </span>
        </button>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] ${categoryStyles[event.category]}`}
            >
              {formatCategory(event.category)}
            </span>
            <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-navy">
              {event.status === "completed" ? "Completed" : "Upcoming"}
            </span>
            <span className="flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.1em] text-navy">
              <CalendarDays size={15} />
              {formatEventDate(event.start_date, event.end_date)}
            </span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy sm:text-3xl">
            {event.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
        >
          <X size={15} />
          Close
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-5">
          <div className="space-y-2 text-sm text-muted">
            <p className="flex items-center gap-2">
              <MapPin size={15} className="shrink-0 text-brand" />
              <span className="font-600 text-navy">
                {event.city}, {event.country}
              </span>
            </p>
            {event.venue && (
              <p className="flex items-center gap-2">
                <Clock3 size={15} className="shrink-0 text-brand" />
                {event.venue}
              </p>
            )}
          </div>

          {event.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted">
              {event.description}
            </p>
          )}

          {event.brands.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-[0.68rem] font-700 uppercase tracking-[0.14em] text-muted">
                Confirmed participating brands
              </p>
              <div className="flex flex-wrap gap-1.5">
                {event.brands.map((brand) => (
                  <BrandBadge key={brand.id} brand={brand} />
                ))}
              </div>
            </div>
          )}

          {event.demoProducts.length > 0 && (
            <p className="mt-4 text-xs leading-relaxed text-muted">
              <span className="font-700 uppercase tracking-[0.1em] text-navy">
                Demo paddles:
              </span>{" "}
              {event.demoProducts.map((product) => product.name).join(", ")}
            </p>
          )}

          {event.external_url && (
            <div className="mt-5">
              <a
                href={event.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Event information
                <ArrowUpRight size={15} />
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ScheduleSection({
  events,
}: {
  events: EventWithBrands[];
}) {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [country, setCountry] = useState("all");
  const [month, setMonth] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);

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
      const countryMatch = country === "all" || event.country === country;
      const monthMatch = month === "all" || event.start_date.startsWith(month);
      return categoryMatch && countryMatch && monthMatch;
    });
  }, [events, category, country, month]);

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

  const hasFilters = category !== "all" || country !== "all" || month !== "all";
  const resetFilters = () => {
    setCategory("all");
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
          id="schedule-filters"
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
                  htmlFor="month-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  Month
                </label>
                <div className="relative">
                  <select
                    id="month-filter"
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
              <div className="flex items-center gap-2">
                <label
                  htmlFor="country-filter"
                  className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
                >
                  Country
                </label>
                <div className="relative">
                  <select
                    id="country-filter"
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

      {upcoming.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : upcomingAll.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-12 text-center sm:py-14">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CalendarDays size={28} />
          </span>
          <h3 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-800 uppercase leading-tight text-navy">
            New dates coming soon. Stay tuned.
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            Follow us on Instagram for announcements.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <p className="font-display text-2xl font-700 uppercase text-navy">
            No events match these filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn btn-secondary btn-sm mt-5"
          >
            Reset filters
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
            {showCompleted ? "Hide" : "Show"} past events
            <span className="rounded-full bg-mist px-2.5 py-0.5 text-sm">
              {completed.length}
            </span>
          </button>
          {showCompleted && (
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {completed.length > 0 ? (
                completed.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))
              ) : (
                <p className="text-sm text-muted">
                  No past events match these filters.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
