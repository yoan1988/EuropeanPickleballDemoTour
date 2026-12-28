import type { Metadata } from "next";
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
import { formatCategory, formatEventDate, formatMonthKey } from "@/lib/format";
import { getShippingLocations } from "@/lib/shipping";
import { eventNeedsSetup } from "@/lib/alerts";
import { getRegions } from "@/lib/regions";
import { formatEuros, PRICING_TRACK_LABELS } from "@/lib/pricing";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { getPendingEventProposalCount } from "@/lib/event-proposals";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Events",
  robots: { index: false, follow: false },
};

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string; month?: string; category?: string; status?: string; region?: string; needs_setup?: string }>;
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
  const months = Array.from(
    new Set(allEvents.map((event) => event.start_date.slice(0, 7))),
  ).sort();
  const monthFilter =
    params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : "all";
  const categoryFilter = ["TOURNAMENT", "CLUB_DEMO"].includes(params.category ?? "")
    ? (params.category as "TOURNAMENT" | "CLUB_DEMO")
    : "all";
  const statusFilter = ["upcoming", "completed", "cancelled"].includes(params.status ?? "")
    ? (params.status as "upcoming" | "completed" | "cancelled")
    : "all";
  const regionFilter =
    params.region && regions.some((region) => region.code === params.region)
      ? params.region
      : "all";
  const needsSetupOnly = params.needs_setup === "1";
  const events = allEvents.filter(
    (event) =>
      (monthFilter === "all" || event.start_date.startsWith(monthFilter)) &&
      (categoryFilter === "all" || event.category === categoryFilter) &&
      (statusFilter === "all" || event.status === statusFilter) &&
      (regionFilter === "all" || event.region === regionFilter) &&
      (!needsSetupOnly || (event.status === "upcoming" && eventNeedsSetup(event, shippingLocations))),
  );
  const eventsHref = (nextMonth: string) => {
    const search = new URLSearchParams();
    if (nextMonth !== "all") search.set("month", nextMonth);
    if (categoryFilter !== "all") search.set("category", categoryFilter);
    if (statusFilter !== "all") search.set("status", statusFilter);
    if (regionFilter !== "all") search.set("region", regionFilter);
    if (needsSetupOnly) search.set("needs_setup", "1");
    const text = search.toString();
    return `/admin/events${text ? `?${text}` : ""}`;
  };
  const hasFilters =
    monthFilter !== "all" || categoryFilter !== "all" || statusFilter !== "all" || regionFilter !== "all";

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
          <Link href="/admin/events/new" className="btn btn-primary btn-sm">
            <Plus size={16} />
            Add event
          </Link>
        </div>
      </div>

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
          <span>Showing upcoming events that need a participation price or shipping destination.</span>
          <Link href="/admin/events" className="font-700 underline">Show all events</Link>
        </div>
      )}

      {months.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-muted">
            Month
          </span>
          <Link
            href={eventsHref("all")}
            className={`rounded-lg px-3 py-1.5 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
              monthFilter === "all"
                ? "bg-navy text-white"
                : "bg-white text-navy shadow-soft hover:bg-ice"
            }`}
          >
            All months
          </Link>
          {months.map((item) => (
            <Link
              key={item}
              href={eventsHref(item)}
              className={`rounded-lg px-3 py-1.5 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
                monthFilter === item
                  ? "bg-navy text-white"
                  : "bg-white text-navy shadow-soft hover:bg-ice"
              }`}
            >
              {formatMonthKey(item)}
            </Link>
          ))}
        </div>
      )}

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft">
        <div>
          <label className="admin-label" htmlFor="events-filter-category">Category</label>
          <select id="events-filter-category" name="category" defaultValue={categoryFilter} className="admin-input h-10">
            <option value="all">All categories</option>
            <option value="TOURNAMENT">Tournament</option>
            <option value="CLUB_DEMO">Club Demo</option>
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="events-filter-status">Status</label>
          <select id="events-filter-status" name="status" defaultValue={statusFilter} className="admin-input h-10">
            <option value="all">All statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="events-filter-region">Region</label>
          <select id="events-filter-region" name="region" defaultValue={regionFilter} className="admin-input h-10">
            <option value="all">All regions</option>
            {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
          </select>
        </div>
        {monthFilter !== "all" && <input type="hidden" name="month" value={monthFilter} />}
        {needsSetupOnly && <input type="hidden" name="needs_setup" value="1" />}
        <button type="submit" className="btn btn-secondary btn-sm">Apply filters</button>
        {(hasFilters || needsSetupOnly) && <Link href="/admin/events" className="btn btn-secondary btn-sm">Reset</Link>}
      </form>

      {allEvents.length === 0 ? (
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
            {needsSetupOnly ? "No events need setup" : "No events in this month"}
          </h2>
          <Link href={needsSetupOnly ? "/admin/events" : eventsHref("all")} className="btn btn-secondary btn-sm mt-4">
            {needsSetupOnly ? "Show all events" : "Show all months"}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event, index) => {
            const needsSetup = event.status === "upcoming" && eventNeedsSetup(event, shippingLocations);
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
                      className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${
                        event.status === "upcoming"
                          ? "bg-emerald-100 text-emerald-700"
                          : event.status === "cancelled"
                            ? "bg-red-100 text-red-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {event.status}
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
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy-700"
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
