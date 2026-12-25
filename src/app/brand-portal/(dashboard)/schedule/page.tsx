import type { Metadata } from "next";
import {
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
} from "lucide-react";
import BrandScheduleEvents from "@/components/brand/BrandScheduleEvents";
import {
  requestAllEventsInvoice,
  requestEventInvoices,
} from "@/actions/invoices";
import { requireBrand } from "@/lib/brand-auth";
import {
  getBrandInvoices,
  getBrandSchedule,
} from "@/lib/brand-portal";
import { getInvoiceSignedUrl } from "@/lib/invoices";
import { getI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import {
  ALL_EVENTS_MONTHLY_CENTS,
  ALL_EVENTS_PRICE_CENTS,
  EVENT_PRICE_CENTS,
  formatEuros,
} from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Schedule",
  robots: { index: false, follow: false },
};

const INVOICE_STATUS = {
  requested: {
    label: "Invoice requested",
    className: "bg-amber-100 text-amber-800",
  },
  sent: {
    label: "Invoice available",
    className: "bg-blue-100 text-blue-800",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-700",
  },
} as const;

export default async function BrandPortalSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{
    requested?: string;
    error?: string;
    billing?: string;
  }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const { t } = await getI18n("en");
  const [{ events, requests }, invoices] = await Promise.all([
    getBrandSchedule(brand.id),
    getBrandInvoices(brand.id),
  ]);
  const signedUrls = await Promise.all(
    invoices.map((invoice) => getInvoiceSignedUrl(invoice.invoice_pdf_path)),
  );

  const invoicedEventIds = new Set(
    invoices
      .filter((invoice) => invoice.invoice_type === "event" && invoice.event_id)
      .map((invoice) => invoice.event_id as string),
  );
  const eventsWithoutInvoice = requests.filter(
    (request) => !invoicedEventIds.has(request.event_id),
  );
  const pendingAllEvents = invoices.find(
    (invoice) =>
      invoice.invoice_type === "all_events" &&
      (invoice.status === "requested" || invoice.status === "sent"),
  );
  const eventRegions = Array.from(new Set(events.map((event) => event.region).filter(Boolean)));
  const regionNames = eventRegions.map((code) => t(`region.${code}`)).join(", ");
  const hasActiveAllEvents = invoices.some(
    (invoice) =>
      invoice.invoice_type === "all_events" && invoice.status === "paid",
  );

  const billingMessages: Record<string, string> = {
    requested:
      "Your invoice request has been sent to the tour team. It will appear below with its PDF.",
    package:
      "All-Events Pass requested. Every upcoming event is now locked for your brand.",
    none: "No new selected event needs an invoice.",
    pending: "An All-Events Pass invoice is already awaiting processing.",
    error: "Could not create the billing request. Please try again.",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
            Event calendar &amp; billing
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Schedule
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Open an event to select your participation (locked once clicked),
            then request your invoice below. The tour team uploads the PDF
            invoice and confirms payment.
          </p>
        </div>
      </div>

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
      {params.billing && billingMessages[params.billing] && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-500 ${
            params.billing === "requested" || params.billing === "package"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : params.billing === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-line bg-ice text-navy"
          }`}
        >
          {billingMessages[params.billing]}
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          This event is no longer available for participation requests.
        </div>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CalendarDays size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            New dates coming soon
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Upcoming tour stops will appear here as soon as they are confirmed.
          </p>
        </div>
      ) : (
        <BrandScheduleEvents
          events={events}
          requests={requests}
          savedFilters={{
            category: brand.schedule_category ?? "all",
            region: brand.schedule_region ?? "all",
            country: brand.schedule_country ?? "all",
          }}
        />
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">
          Billing &amp; invoices
        </h2>
        <p className="mt-1 text-sm text-muted">
          Single event participation is {formatEuros(EVENT_PRICE_CENTS)} per
          event. The All-Events Pass covers all events for a 3-month commitment
          at {formatEuros(ALL_EVENTS_MONTHLY_CENTS)}/month, billed once at{" "}
          {formatEuros(ALL_EVENTS_PRICE_CENTS)}, renewable.
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="font-display text-lg font-800 uppercase text-navy">
              Selected events
            </p>
            <p className="mt-1 text-sm text-muted">
              {requests.length === 0
                ? "Select events above first."
                : eventsWithoutInvoice.length === 0
                  ? "All selected events already have an invoice requested."
                  : `${eventsWithoutInvoice.length} selected event(s) without an invoice - total ${formatEuros(eventsWithoutInvoice.length * EVENT_PRICE_CENTS)}.`}
            </p>
            {eventsWithoutInvoice.length > 0 && (
              <form action={requestEventInvoices} className="mt-3">
                <button type="submit" className="btn btn-primary btn-sm">
                  <FileText size={16} />
                  Request invoice for {eventsWithoutInvoice.length} event(s) -{" "}
                  {formatEuros(eventsWithoutInvoice.length * EVENT_PRICE_CENTS)}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-xl border border-line p-4">
            <p className="font-display text-lg font-800 uppercase text-navy">
              All-Events Pass
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              All events during a 3-month commitment for{" "}
              {formatEuros(ALL_EVENTS_PRICE_CENTS)} billed once (
              {formatEuros(ALL_EVENTS_MONTHLY_CENTS)}/month), renewable. Every
              currently upcoming event is locked when requested.
            </p>
            {pendingAllEvents ? (
              <p className="mt-3 text-sm font-600 text-brand">
                All-Events Pass invoice {pendingAllEvents.status === "sent" ? "available" : "requested"} - check
                invoices below.
              </p>
            ) : (
              <form action={requestAllEventsInvoice} className="mt-3">
                <button type="submit" className="btn btn-primary btn-sm">
                  {hasActiveAllEvents
                    ? `Renew All-Events Pass - ${formatEuros(ALL_EVENTS_PRICE_CENTS)}`
                    : `Request All-Events Pass - ${formatEuros(ALL_EVENTS_PRICE_CENTS)}`}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="font-display text-xl font-800 uppercase text-navy">
            Your invoices
          </h3>
          {invoices.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No invoice requested yet. Select events or the All-Events Pass
              above, then request your invoice.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {invoices.map((invoice, index) => {
                const meta = INVOICE_STATUS[invoice.status];
                return (
                  <article
                    key={invoice.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-600 text-navy">{invoice.title}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {formatEuros(invoice.amount_cents)} - requested{" "}
                        {formatDateTime(invoice.created_at)}
                        {invoice.paid_at
                          ? ` - paid ${formatDateTime(invoice.paid_at)}`
                          : ""}
                        {invoice.invoice_type === "all_events" &&
                        invoice.coverage_start &&
                        invoice.coverage_end
                          ? ` - active ${invoice.coverage_start} to ${invoice.coverage_end} (renewable)`
                          : ""}
                      </p>
                    </div>
                    {signedUrls[index] && (
                      <a
                        href={signedUrls[index] as string}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <Download size={15} />
                        Download PDF invoice
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
