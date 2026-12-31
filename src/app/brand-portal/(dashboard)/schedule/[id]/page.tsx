import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { requestEventParticipation } from "@/actions/brand-portal";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandEventDetail } from "@/lib/brand-portal";
import { formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import {
  EVENT_STATUS_BADGE_STYLES,
  EVENT_STATUS_LABELS,
  getEventDisplayStatus,
  getTodayIso,
  safeInternalReturn,
} from "@/lib/event-schedule";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Event details",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  unavailable: "This event is no longer available for participation requests.",
  request: "Could not select this event. Please try again.",
  shipping: "The receiving hub for this country is not configured yet. Contact the tour team.",
  paddles:
    "No demo paddles are available in this event's country hub yet. Send demo paddles to this country first, or check that existing stock is not already allocated to another event.",
  prelaunch:
    "Event selection unlocks when your portal is switched to live. The tour team will let you know when you are ready.",
};

const REQUEST_STATUS_LABELS = {
  requested: "Requested — invoice pending",
  invoiced: "Invoiced — payment pending",
  paid: "Confirmed & paid",
  cancelled: "Participation cancelled",
} as const;

export default async function BrandScheduleEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    scope?: string;
    returnTo?: string;
    requested?: string;
    error?: string;
  }>;
}) {
  const { brand } = await requireBrand();
  const prelaunch = brand.portal_stage !== "live";
  const { id } = await params;
  const query = await searchParams;
  const fromMine = query.scope === "mine";

  const detail = await getBrandEventDetail(brand.id, id);
  if (!detail) notFound();
  const { event, request, paidInvoice } = detail;
  const confirmed = request?.status === "paid" && Boolean(paidInvoice);
  const requestLabel = request
    ? request.status === "paid"
      ? confirmed
        ? "Confirmed & paid"
        : "Payment pending confirmation"
      : REQUEST_STATUS_LABELS[request.status]
    : null;

  if (fromMine && !confirmed) notFound();

  const todayIso = getTodayIso();
  const displayStatus = getEventDisplayStatus(event, todayIso);
  const fallbackBack = `/brand-portal/schedule${fromMine ? "?scope=mine" : ""}`;
  const backHref = safeInternalReturn(
    query.returnTo,
    ["/brand-portal/schedule"],
    fallbackBack,
  );

  const hasPrice = typeof event.price_cents === "number" && event.price_cents > 0;
  const canRequest =
    !prelaunch &&
    !fromMine &&
    !request &&
    displayStatus === "upcoming" &&
    hasPrice &&
    Boolean(event.shipping_location) &&
    Boolean(event.stock_received);

  const actionReturnParams = new URLSearchParams();
  if (fromMine) actionReturnParams.set("scope", "mine");
  if (typeof query.returnTo === "string" && query.returnTo) {
    actionReturnParams.set("returnTo", query.returnTo);
  }
  const actionReturnTo = `/brand-portal/schedule/${event.id}${
    actionReturnParams.toString() ? `?${actionReturnParams.toString()}` : ""
  }`;

  let registrationMessage: string | null = null;
  if (!fromMine && !request) {
    if (prelaunch) {
      registrationMessage =
        "Event selection unlocks when your portal is switched to live. The tour team will let you know when you are ready.";
    } else if (displayStatus !== "upcoming") {
      registrationMessage = "Participation registration is closed for this event.";
    } else if (!hasPrice) {
      registrationMessage = "Registration is not open for this event yet.";
    } else if (!event.shipping_location) {
      registrationMessage = ERROR_MESSAGES.shipping;
    } else if (!event.stock_received) {
      registrationMessage =
        `No demo paddles received in ${event.country} yet. Send demo paddles to the ${event.country} receiving hub to unlock this event.`;
    }
  }

  const imageSrc = event.image_url || "/images/pickleball-event-placeholder.svg";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to schedule
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] ${
              event.category === "TOURNAMENT" ? "bg-navy text-white" : "bg-ball text-navy"
            }`}
          >
            {event.category === "TOURNAMENT" ? "Tournament" : "Club Demo"}
          </span>
          <span
            className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] ${EVENT_STATUS_BADGE_STYLES[displayStatus]}`}
          >
            {EVENT_STATUS_LABELS[displayStatus]}
          </span>
        </div>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase leading-none text-navy">
          {event.title}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={15} className="text-brand-ink" />
            {formatEventDate(event.start_date, event.end_date)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={15} className="text-brand-ink" />
            {event.city}, {event.country}
          </span>
        </p>
      </div>

      {query.requested && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Participation request registered and locked.
        </div>
      )}
      {query.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {ERROR_MESSAGES[query.error] ?? "This event request could not be completed."}
        </div>
      )}

      {confirmed && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={21} className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <h2 className="font-display text-xl font-800 uppercase">Confirmed participation</h2>
              <p className="mt-1 text-sm">
                Your participation in this event is confirmed and paid.
              </p>
              {paidInvoice && (
                <p className="mt-1 text-xs font-600 text-emerald-800">
                  {paidInvoice.invoice_number ? `Invoice ${paidInvoice.invoice_number}` : "Paid invoice"}
                  {paidInvoice.paid_at ? ` · Paid ${new Date(paidInvoice.paid_at).toLocaleDateString("en-GB")}` : ""}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {request && !confirmed && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-900">
          <h2 className="font-display text-xl font-800 uppercase">Your participation status</h2>
          <p className="mt-1 text-sm">
            {requestLabel}.{" "}
            {request.status === "cancelled"
              ? "This participation is cancelled and is not shown in My events."
              : "This event will appear in My events only after your participation is confirmed and paid."}
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-white">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
          {event.description && (
            <div className="mt-5 rounded-2xl border border-line bg-white p-5">
              <h2 className="font-display text-lg font-800 uppercase text-navy">About this event</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {event.description}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Event details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {event.venue && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Venue</dt>
                  <dd className="text-right font-600 text-navy">{event.venue}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Location</dt>
                <dd className="text-right font-600 text-navy">
                  {event.city}, {event.country}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Date</dt>
                <dd className="text-right font-600 text-navy">
                  {formatEventDate(event.start_date, event.end_date)}
                </dd>
              </div>
              {hasPrice && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Participation fee</dt>
                  <dd className="text-right font-600 text-navy">
                    {formatEuros(event.price_cents as number, event.currency ?? "EUR")}
                  </dd>
                </div>
              )}
              {event.estimated_players ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Estimated players</dt>
                  <dd className="text-right font-600 text-navy">
                    {event.estimated_players.toLocaleString("en-GB")}
                  </dd>
                </div>
              ) : null}
            </dl>

            {event.external_url && (
              <a
                href={event.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm mt-4"
              >
                Event information
                <ArrowUpRight size={15} />
              </a>
            )}
          </div>

          {event.shipping_location && (displayStatus === "upcoming" || confirmed) && (
            <div className="rounded-2xl border border-line bg-white p-5 text-xs leading-relaxed">
              <p className="font-display text-[0.68rem] font-700 uppercase tracking-[0.12em] text-brand-ink">
                Country receiving hub — {event.country}
              </p>
              <p className="mt-1.5 text-sm font-700 text-navy">{event.shipping_location.label}</p>
              <div className="mt-2 space-y-0.5 text-navy">
                {event.shipping_location.recipient_name && <p>{event.shipping_location.recipient_name}</p>}
                <p>
                  {[event.shipping_location.address_line1, event.shipping_location.address_line2]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p>
                  {[
                    event.shipping_location.postal_code,
                    event.shipping_location.city,
                    event.shipping_location.address_country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <p className={`mt-2 font-700 ${event.stock_received ? "text-emerald-700" : "text-navy"}`}>
                {event.stock_received
                  ? `Demo paddles received in ${event.country}.`
                  : `No demo paddles received in ${event.country} yet. Send demo paddles here before selecting this event.`}
              </p>
              <p className="mt-2 rounded-lg bg-ice px-3 py-2 text-xs leading-relaxed text-navy">
                Each country has its own receiving hub. Demo paddles sent to another country cannot be used for events in {event.country}.
              </p>
            </div>
          )}

          {canRequest && (
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Participate</h2>
              <p className="mt-1 text-sm text-muted">
                Select this event to request participation. Your choice is locked once submitted, and invoices and payment follow-up are handled in Billing.
              </p>
              <form action={requestEventParticipation} className="mt-4">
                <input type="hidden" name="event_id" value={event.id} />
                <input type="hidden" name="return_to" value={actionReturnTo} />
                <button type="submit" className="btn btn-primary w-full">
                  Select this event
                </button>
              </form>
            </div>
          )}

          {registrationMessage && (
            <div className="rounded-2xl border border-line bg-ice/60 p-4 text-sm leading-relaxed text-muted">
              {registrationMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
