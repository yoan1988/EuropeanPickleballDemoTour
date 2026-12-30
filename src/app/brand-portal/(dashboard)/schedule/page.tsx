import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CheckCircle2 } from "lucide-react";
import BrandScheduleCard from "@/components/brand/BrandScheduleCard";
import BrandScheduleScopeSelector from "@/components/brand/BrandScheduleScopeSelector";
import EventCalendar, { type CalendarEventItem } from "@/components/events/EventCalendar";
import EventFilterBar from "@/components/events/EventFilterBar";
import ScheduleViewToggle from "@/components/events/ScheduleViewToggle";
import BrandToolkit from "@/components/brand/BrandToolkit";
import { saveBrandScheduleFilters } from "@/actions/brand-portal";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandSchedule } from "@/lib/brand-portal";
import { getI18n } from "@/lib/i18n";
import { getRegions } from "@/lib/regions";
import {
  buildCountryOptions,
  buildScheduleHref,
  filterEvents,
  getEventDisplayStatus,
  getTodayIso,
  normalizeEventFilters,
  normalizeSavedEventCategory,
  parseBrandScope,
  parseScheduleView,
  readEventFilters,
  toUrlSearchParams,
} from "@/lib/event-schedule";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Schedule",
  robots: { index: false, follow: false },
};

export default async function BrandPortalSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{
    requested?: string;
    error?: string;
    scope?: string;
    view?: string;
    month?: string;
    category?: string;
    status?: string;
    region?: string;
    country?: string;
  }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const prelaunch = brand.portal_stage !== "live";
  const search = toUrlSearchParams(params);
  const todayIso = getTodayIso();
  const scope = parseBrandScope(search);
  const view = parseScheduleView(search);

  const [{ events: scopeEvents, requests }, regions, { t }] = await Promise.all([
    getBrandSchedule(brand.id, { scope }),
    getRegions(),
    getI18n("en"),
  ]);

  const fallbackFilters = {
    category: normalizeSavedEventCategory(brand.schedule_category),
    status: "all" as const,
    region: brand.schedule_region ?? "all",
    country: brand.schedule_country ?? "all",
  };
  const countryOptions = buildCountryOptions(scopeEvents);
  const filters = normalizeEventFilters(
    readEventFilters(search, fallbackFilters),
    regions.map((region) => region.code),
    countryOptions,
  );
  const events = filterEvents(scopeEvents, filters, todayIso);
  const eventRegions = Array.from(new Set(scopeEvents.map((event) => event.region).filter(Boolean)));
  const regionNames = eventRegions.map((code) => t(`region.${code}`)).join(", ");
  const requestByEvent = new Map(requests.map((request) => [request.event_id, request]));
  const currentUrl = `/brand-portal/schedule${search.toString() ? `?${search.toString()}` : ""}`;

  const detailQuery = new URLSearchParams();
  if (scope === "mine") detailQuery.set("scope", "mine");
  detailQuery.set("returnTo", currentUrl);
  const detailQueryString = detailQuery.toString();

  const calendarItems: CalendarEventItem[] = events.map((event) => ({
    id: event.id,
    title: event.title,
    start_date: event.start_date,
    end_date: event.end_date,
    category: event.category,
    displayStatus: getEventDisplayStatus(event, todayIso),
    href: `/brand-portal/schedule/${event.id}?${detailQueryString}`,
    city: event.city,
    country: event.country,
  }));

  const allEventsHref = buildScheduleHref("/brand-portal/schedule", search, { scope: null });

  const eventErrorMessages: Record<string, string> = {
    unavailable: "This event is no longer available for participation requests.",
    request: "Could not select this event. Please try again.",
    shipping: "Shipping destination is not configured for this event yet. Contact the tour team.",
    paddles: "No demo paddles are available at this event's shipping location yet. Send paddles there or check that existing stock is not already allocated to another event.",
    prelaunch: "Event selection unlocks when your portal is switched to live. Browse the calendar now and the tour team will let you know when you are ready.",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
            Event calendar
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Schedule
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Browse all tour events, or focus on events where your participation is confirmed and paid.
            Open an event for details and to select participation when registration is available.
          </p>
        </div>
      </div>

      <BrandToolkit page="schedule" />

      {prelaunch && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950">
          <strong className="font-700">Pre-launch preview:</strong> you can browse the calendar, but event selection opens when your portal switches to live. Your tour contact will confirm when you are ready.
        </div>
      )}

      {eventRegions.length > 0 && (
        <div className="rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm leading-relaxed text-navy">
          <strong className="font-700">{t("brandPortal.scheduleRegionsTitle")}</strong>{" "}
          {t("brandPortal.scheduleRegionsNote", { regions: regionNames })}
        </div>
      )}

      {params.requested && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Participation request registered and locked.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {eventErrorMessages[params.error] ?? "This event request could not be completed."}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <BrandScheduleScopeSelector scope={scope} />
        <ScheduleViewToggle />
      </div>

      <EventFilterBar
        regions={regions}
        countries={countryOptions}
        defaultFilters={fallbackFilters}
        persistFiltersAction={saveBrandScheduleFilters}
      />

      {view === "calendar" ? (
        <>
          <EventCalendar events={calendarItems} todayIso={todayIso} />
          {scopeEvents.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-8 text-center">
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                {scope === "mine" ? "No confirmed events yet" : "New dates coming soon"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {scope === "mine"
                  ? "Events appear here only after your participation is confirmed and paid."
                  : "Upcoming tour stops will appear here as soon as they are confirmed."}
              </p>
              {scope === "mine" && (
                <Link href={allEventsHref} className="btn btn-secondary btn-sm mt-4">
                  Browse all events
                </Link>
              )}
            </div>
          )}
        </>
      ) : scopeEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
            <CalendarDays size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            {scope === "mine" ? "No confirmed events yet" : "New dates coming soon"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {scope === "mine"
              ? "Events appear here only after your participation is confirmed and paid."
              : "Upcoming tour stops will appear here as soon as they are confirmed."}
          </p>
          {scope === "mine" && (
            <Link href={allEventsHref} className="btn btn-secondary btn-sm mt-4">
              Browse all events
            </Link>
          )}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            No events match these filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Adjust or reset the filters above to see more events.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <BrandScheduleCard
              key={event.id}
              event={event}
              request={requestByEvent.get(event.id) ?? null}
              displayStatus={getEventDisplayStatus(event, todayIso)}
              href={`/brand-portal/schedule/${event.id}?${detailQueryString}`}
            />
          ))}
        </div>
      )}

      {view === "list" && events.length > 0 && (
        <p className="text-xs text-muted">
          Showing {events.length} of {scopeEvents.length} {scope === "mine" ? "confirmed and paid" : "tour"} event
          {scopeEvents.length === 1 ? "" : "s"}.
        </p>
      )}
    </div>
  );
}
