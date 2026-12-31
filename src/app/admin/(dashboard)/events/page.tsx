import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteEvent, moveEvent } from "@/actions/admin-events";
import { getAdminEvents } from "@/lib/data";
import { formatCategory, formatEventDate } from "@/lib/format";
import { getShippingLocations } from "@/lib/shipping";
import { eventNeedsSetup } from "@/lib/alerts";
import { getRegions } from "@/lib/regions";
import { formatEuros, PRICING_TRACK_LABELS } from "@/lib/pricing";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { getPendingEventProposalCount } from "@/lib/event-proposals";
import EventFilterBar from "@/components/events/EventFilterBar";
import EventCalendar, { type CalendarEventItem } from "@/components/events/EventCalendar";
import ScheduleViewToggle from "@/components/events/ScheduleViewToggle";
import {
  buildCountryOptions,
  buildScheduleHref,
  EVENT_STATUS_BADGE_STYLES,
  EVENT_STATUS_LABELS,
  filterEvents,
  getEventDisplayStatus,
  getTodayIso,
  normalizeEventFilters,
  parseScheduleView,
  readEventFilters,
  toUrlSearchParams,
} from "@/lib/event-schedule";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Events",
  robots: { index: false, follow: false },
};

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    deleted?: string;
    error?: string;
    view?: string;
    month?: string;
    category?: string;
    status?: string;
    region?: string;
    country?: string;
    needs_setup?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [allEvents, regions, payments, shippingLocations, pendingProposals] = await Promise.all([
    getAdminEvents(),
    getRegions(),
    getEventBrandPayments(),
    getShippingLocations(true),
    getPendingEventProposalCount(),
  ]);
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const search = toUrlSearchParams(params);
  const todayIso = getTodayIso();
  const view = parseScheduleView(search);
  const countryOptions = buildCountryOptions(allEvents);
  const filters = normalizeEventFilters(
    readEventFilters(search),
    regions.map((region) => region.code),
    countryOptions,
  );
  const needsSetupOnly = params.needs_setup === "1";
  const events = filterEvents(allEvents, filters, todayIso).filter(
    (event) =>
      !needsSetupOnly ||
      (event.status === "upcoming" && eventNeedsSetup(event, shippingLocations)),
  );
  const currentUrl = `/admin/events${search.toString() ? `?${search.toString()}` : ""}`;
  const calendarItems: CalendarEventItem[] = events.map((event) => ({
    id: event.id,
    title: event.title,
    start_date: event.start_date,
    end_date: event.end_date,
    category: event.category,
    displayStatus: getEventDisplayStatus(event, todayIso),
    href: `/admin/events/${event.id}?returnTo=${encodeURIComponent(currentUrl)}`,
    city: event.city,
    country: event.country,
  }));
  const clearFiltersHref = buildScheduleHref("/admin/events", search, {
    category: null,
    status: null,
    region: null,
    country: null,
    needs_setup: null,
  });
  const clearNeedsSetupHref = buildScheduleHref("/admin/events", search, {
    needs_setup: null,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">
            Schedule
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Events
          </h1>
          <p className="mt-2 text-sm text-muted">
            Add, edit and reorder tour stops. Changes appear on the public site
            immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/event-proposals" className="btn btn-secondary btn-sm">
            Event proposals{pendingProposals > 0 ? ` (${pendingProposals})` : ""}
          </Link>
          <ScheduleViewToggle />
          <Link href="/admin/events/new" className="btn btn-primary btn-sm">
            <Plus size={16} />
            Add event
          </Link>
        </div>
      </div>

      <AdminTabs
        ariaLabel="Events workspace"
        tabs={[
          { href: "/admin/events", label: "Events", active: true },
          { href: "/admin/event-proposals", label: "Proposals", badge: pendingProposals },
          { href: "/admin/event-quality", label: "Quality" },
        ]}
      />

      {pendingProposals > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 needs-action">
          <span><strong>{pendingProposals}</strong> staff event proposal(s) waiting for admin review.</span>
          <Link href="/admin/event-proposals" className="btn btn-primary btn-sm">Review proposals</Link>
        </div>
      )}

      {params.saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Event saved. The public schedule is up to date.
        </div>
      )}
      {params.deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Event deleted.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error === "in_use"
            ? "This event has linked invoices, refunds, expenses, selections or proposals. Remove those dependencies before deleting."
            : "Could not delete this event. Please try again."}
        </div>
      )}

      {needsSetupOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Showing upcoming events that need a participation price or country receiving hub.</span>
          <Link href={clearNeedsSetupHref} className="font-700 underline">Show all events</Link>
        </div>
      )}

      <EventFilterBar regions={regions} countries={countryOptions} />

      {view === "calendar" ? (
        <>
          <EventCalendar events={calendarItems} todayIso={todayIso} />
          {allEvents.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-8 text-center">
              <h2 className="font-display text-2xl font-800 uppercase text-navy">No events yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                Add your first event when a date and location are confirmed. It will appear on the public website.
              </p>
              <Link href="/admin/events/new" className="btn btn-primary btn-sm mt-4">
                <Plus size={16} />
                Add event
              </Link>
            </div>
          )}
        </>
      ) : allEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
            <Plus size={22} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No events yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            The public website currently shows “New dates coming soon. Stay
            tuned.” Add your first event when a date and location are
            confirmed.
          </p>
          <Link href="/admin/events/new" className="btn btn-primary btn-sm mt-5">
            <Plus size={16} />
            Add event
          </Link>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            {needsSetupOnly ? "No events need setup" : "No events match these filters"}
          </h2>
          <Link href={clearFiltersHref} className="btn btn-secondary btn-sm mt-4">
            {needsSetupOnly ? "Show all events" : "Reset filters"}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event, index) => {
            const needsSetup = event.status === "upcoming" && eventNeedsSetup(event, shippingLocations);
            const displayStatus = getEventDisplayStatus(event, todayIso);
            return (
            <article
              key={event.id}
              className={`rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5 ${needsSetup ? "needs-action" : ""}`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-mist sm:h-24 sm:w-40">
                  <Image
                    src={event.image_url || "/images/pickleball-event-placeholder.svg"}
                    alt={event.title}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">
                      {formatCategory(event.category)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${EVENT_STATUS_BADGE_STYLES[displayStatus]}`}
                    >
                      {EVENT_STATUS_LABELS[displayStatus]}
                    </span>
                    {needsSetup && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-amber-800">
                        Setup needed
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 truncate font-display text-2xl font-800 uppercase text-navy">
                    {event.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {formatEventDate(event.start_date, event.end_date)} ·{" "}
                    {event.city}, {event.country}
                    {event.region ? ` · ${regionNames[event.region] ?? event.region}` : ""}
                    {event.venue ? ` · ${event.venue}` : ""}
                  </p>
                  {event.estimated_players ? (
                    <p className="mt-1 text-xs font-600 text-navy">Estimated players: {event.estimated_players.toLocaleString("en-GB")}</p>
                  ) : null}
                  {typeof event.price_cents === "number" && event.price_cents > 0 && (
                    <p className="mt-1.5 text-xs font-600 text-navy">
                      Automatic price: {formatEuros(event.price_cents, event.currency ?? "EUR")}
                      {event.pricing_track ? ` · ${PRICING_TRACK_LABELS[event.pricing_track]}` : ""}
                    </p>
                  )}
                  {event.brands.length > 0 && (
                    <p className="mt-1.5 truncate text-xs text-muted">
                      Paid brands:{" "}
                      <span className="font-600 text-navy">
                        {event.brands.map((brand) => brand.name).join(", ")}
                      </span>
                    </p>
                  )}
                  {(payments.get(event.id) ?? []).length > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[0.68rem] font-700 uppercase tracking-[0.08em] text-muted">Payments:</span>
                      {(payments.get(event.id) ?? []).map((payment) => (
                        <span key={payment.brandId} className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${brandPaymentStyle(payment.status)}`}>
                          {payment.brandName}: {brandPaymentLabel(payment.status)}
                          {payment.invoiceNumber ? ` · ${payment.invoiceNumber}` : ""}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-muted">No brand participation payments yet.</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <form action={moveEvent}>
                    <input type="hidden" name="id" value={event.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={index === 0}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy transition-colors hover:bg-ice disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label={`Move ${event.title} up`}
                      title="Move up"
                    >
                      <ArrowUp size={17} />
                    </button>
                  </form>
                  <form action={moveEvent}>
                    <input type="hidden" name="id" value={event.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === events.length - 1}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy transition-colors hover:bg-ice disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label={`Move ${event.title} down`}
                      title="Move down"
                    >
                      <ArrowDown size={17} />
                    </button>
                  </form>
                  {event.external_url && (
                    <a
                      href={event.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy transition-colors hover:bg-ice"
                      aria-label={`Open event link for ${event.title}`}
                      title="Event link"
                    >
                      <ExternalLink size={17} />
                    </a>
                  )}
                  <Link
                    href={`/admin/events/${event.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy"
                  >
                    <Pencil size={15} />
                    Edit
                  </Link>
                  <form action={deleteEvent}>
                    <input type="hidden" name="id" value={event.id} />
                    <ConfirmSubmitButton
                      message={`Delete “${event.title}”? This cannot be undone.`}
                      ariaLabel={`Delete ${event.title}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 size={17} />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>
            </article>
          );
          })}
        </div>
      )}
    </div>
  );
}
