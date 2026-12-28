"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatMonthKey, formatEventDate } from "@/lib/format";
import {
  buildScheduleHref,
  parseScheduleMonth,
  type EventDisplayStatus,
} from "@/lib/event-schedule";
import type { EventCategory } from "@/lib/types";

export interface CalendarEventItem {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  category: EventCategory;
  displayStatus: EventDisplayStatus;
  href: string;
  city?: string | null;
  country?: string | null;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS_DOT: Record<EventDisplayStatus, string> = {
  upcoming: "bg-emerald-500",
  past: "bg-slate-400",
  completed: "bg-blue-500",
  cancelled: "bg-red-500",
};
const STATUS_NAMES: Record<EventDisplayStatus, string> = {
  upcoming: "Upcoming",
  past: "Past event",
  completed: "Completed",
  cancelled: "Canceled",
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export default function EventCalendar({
  events,
  todayIso,
  locale = "en-GB",
}: {
  events: CalendarEventItem[];
  todayIso: string;
  locale?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  const currentMonth = todayIso.slice(0, 7);
  const month = parseScheduleMonth(searchParams) ?? currentMonth;
  const [year, monthNumber] = month.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(year, monthNumber - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const leadingBlank = (firstOfMonth.getUTCDay() + 6) % 7;

  const cells: ({ day: number; date: string } | null)[] = [];
  for (let index = 0; index < leadingBlank; index += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ day, date: `${month}-${pad(day)}` });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const eventsByDate = new Map<string, CalendarEventItem[]>();
  for (const event of events) {
    if (!event.start_date.startsWith(month)) continue;
    const list = eventsByDate.get(event.start_date) ?? [];
    list.push(event);
    eventsByDate.set(event.start_date, list);
  }
  for (const list of eventsByDate.values()) {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }
  const monthEvents = Array.from(eventsByDate.values()).flat();

  const goToMonth = (nextMonth: string) => {
    setExpandedDate(null);
    const href = buildScheduleHref(pathname, searchParams, {
      view: "calendar",
      month: nextMonth,
    });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  const expandedEvents = expandedDate ? eventsByDate.get(expandedDate) ?? [] : [];

  return (
    <section className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToMonth(shiftMonth(month, -1))}
            aria-label="Previous month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-navy transition-colors hover:bg-ice"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => goToMonth(shiftMonth(month, 1))}
            aria-label="Next month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-navy transition-colors hover:bg-ice"
          >
            <ChevronRight size={18} />
          </button>
          <h2 className="ml-1 font-display text-2xl font-800 uppercase text-navy" aria-live="polite">
            {formatMonthKey(month, locale)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => goToMonth(currentMonth)}
          className="rounded-lg border border-line px-3 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] text-navy transition-colors hover:bg-ice"
        >
          Today
        </button>
      </div>

      <div className="mt-4 overflow-x-auto pb-2">
        <div className="min-w-[680px] md:min-w-0">
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-1 pb-1 text-center font-display text-xs font-700 uppercase tracking-[0.1em] text-muted"
              >
                {day}
              </div>
            ))}
            {cells.map((cell, index) => {
              if (!cell) {
                return <div key={`blank-${index}`} className="min-h-[112px] rounded-xl bg-ice/40" />;
              }
              const dayEvents = eventsByDate.get(cell.date) ?? [];
              const visibleEvents = dayEvents.slice(0, 2);
              const moreCount = dayEvents.length - visibleEvents.length;
              const isToday = cell.date === todayIso;
              return (
                <div
                  key={cell.date}
                  className={`min-h-[112px] rounded-xl border p-1.5 ${
                    isToday ? "border-brand bg-brand/5" : "border-line bg-white"
                  }`}
                >
                  <div
                    className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full font-display text-xs font-700 ${
                      isToday ? "bg-brand-ink text-white" : "text-muted"
                    }`}
                  >
                    {cell.day}
                  </div>
                  <div className="space-y-1">
                    {visibleEvents.map((event) => (
                      <Link
                        key={event.id}
                        href={event.href}
                        title={`${event.title} · ${STATUS_NAMES[event.displayStatus]}`}
                        className={`block rounded-md px-1.5 py-1 text-[11px] font-600 leading-tight transition-transform hover:-translate-y-px ${
                          event.category === "TOURNAMENT"
                            ? "bg-navy text-white"
                            : "bg-ball text-navy"
                        }`}
                      >
                        <span className="flex items-start gap-1">
                          <span
                            className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[event.displayStatus]}`}
                            aria-hidden="true"
                          />
                          <span className="line-clamp-2">{event.title}</span>
                        </span>
                        <span className="sr-only">, {STATUS_NAMES[event.displayStatus]}</span>
                      </Link>
                    ))}
                    {moreCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedDate(cell.date)}
                        className="w-full rounded-md px-1 py-0.5 text-left text-[10px] font-700 uppercase tracking-[0.04em] text-brand-ink hover:bg-ice"
                      >
                        +{moreCount} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {expandedDate && expandedEvents.length > 0 && (
        <div className="mt-3 rounded-xl border border-line bg-ice/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-700 uppercase tracking-[0.08em] text-navy">
              Events on {formatEventDate(expandedDate)}
            </p>
            <button
              type="button"
              onClick={() => setExpandedDate(null)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-navy hover:bg-white"
              aria-label="Close day events"
            >
              <X size={15} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {expandedEvents.map((event) => (
              <Link
                key={event.id}
                href={event.href}
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-600 text-navy hover:border-brand"
              >
                <span
                  className={`h-2 w-2 rounded-full ${STATUS_DOT[event.displayStatus]}`}
                  aria-hidden="true"
                />
                {event.title}
              </Link>
            ))}
          </div>
        </div>
      )}

      {monthEvents.length === 0 && (
        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
          No events in this month.
        </p>
      )}
    </section>
  );
}
