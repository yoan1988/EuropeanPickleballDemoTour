"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  ArrowUpRight,
  MapPin,
  Clock3,
  RotateCcw,
} from "lucide-react";
import type { Brand, EventCategory, EventWithBrands } from "@/lib/types";
import { formatCategory, formatEventDate } from "@/lib/format";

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
  const imageSrc = event.image_url || "/images/event-placeholder.svg";
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
      <div className="relative h-48 overflow-hidden bg-navy">
        <Image
          src={imageSrc}
          alt={event.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
          <span
            className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] ${categoryStyles[event.category]}`}
          >
            {formatCategory(event.category)}
          </span>
          {event.status === "completed" && (
            <span className="rounded-full bg-white/90 px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-navy">
              Completed
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 font-display text-sm font-700 uppercase tracking-[0.12em] text-brand">
          <CalendarDays size={16} />
          {formatEventDate(event.start_date, event.end_date)}
        </div>
        <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
          {event.title}
        </h3>
        <div className="mt-3 space-y-1.5 text-sm text-muted">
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
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
            {event.description}
          </p>
        )}

        {event.brands.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[0.68rem] font-700 uppercase tracking-[0.14em] text-muted">
              Participating brands
            </p>
            <div className="flex flex-wrap gap-1.5">
              {event.brands.map((brand) => (
                <BrandBadge key={brand.id} brand={brand} />
              ))}
            </div>
          </div>
        )}

        {event.external_url && (
          <div className="mt-5 pt-1">
            <a
              href={event.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.1em] text-brand transition-colors hover:text-brand-dark"
            >
              Event information
              <ArrowUpRight size={16} />
            </a>
          </div>
        )}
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
  const [showCompleted, setShowCompleted] = useState(false);

  const countries = useMemo(
    () =>
      Array.from(new Set(events.map((event) => event.country)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [events],
  );

  const filtered = useMemo(() => {
    return events.filter((event) => {
      const categoryMatch =
        category === "all" ||
        (category === "tournaments" && event.category !== "CLUB_DEMO") ||
        (category === "club" && event.category === "CLUB_DEMO");
      const countryMatch = country === "all" || event.country === country;
      return categoryMatch && countryMatch;
    });
  }, [events, category, country]);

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

  const hasFilters = category !== "all" || country !== "all";
  const resetFilters = () => {
    setCategory("all");
    setCountry("all");
  };

  return (
    <div>
      <div className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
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
                className={`rounded-full px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.08em] transition-colors ${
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
            <label
              htmlFor="country-filter"
              className="font-display text-sm font-700 uppercase tracking-[0.1em] text-muted"
            >
              Country
            </label>
            <select
              id="country-filter"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="h-10 rounded-full border border-line bg-white px-4 text-sm font-500 text-navy"
            >
              <option value="all">All countries</option>
              {countries.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-600 text-brand transition-colors hover:bg-ice"
              >
                <RotateCcw size={14} />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {upcoming.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : upcomingAll.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-brand/30 bg-ice px-6 py-14 text-center sm:py-16">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CalendarDays size={28} />
          </span>
          <h3 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
            New dates coming soon. Stay tuned.
          </h3>
          <p className="mx-auto mt-3 max-w-md text-[0.98rem] leading-relaxed text-muted">
            The next European Pickleball Demo Tour stops are being confirmed.
            Follow us on Instagram for announcements.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-line bg-ice px-6 py-12 text-center">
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
