import type { Metadata } from "next";
import {
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
} from "lucide-react";
import BrandScheduleEvents from "@/components/brand/BrandScheduleEvents";
import { requestEventInvoices } from "@/actions/invoices";
import { requireBrand } from "@/lib/brand-auth";
import {
  getBrandInvoices,
  getBrandSchedule,
} from "@/lib/brand-portal";
import { getInvoiceSignedUrl } from "@/lib/invoices";
import { getI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Schedule",
  robots: { index: false, follow: false },
};

const INVOICE_STATUS = {
  requested: {
    label: "Quote requested",
    className: "bg-amber-100 text-amber-800",
  },
  sent: {
    label: "Quote sent",
    className: "bg-blue-100 text-blue-800",
  },
  paid: {
    label: "Invoice paid",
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
    invoices.map((invoice) =>
      getInvoiceSignedUrl(invoice.status === "paid" ? invoice.invoice_pdf_path ?? invoice.quote_pdf_path : invoice.quote_pdf_path ?? invoice.invoice_pdf_path),
    ),
  );

  const invoicedEventIds = new Set(
    invoices
      .filter((invoice) => invoice.event_id)
      .map((invoice) => invoice.event_id as string),
  );
  const eventsWithoutInvoice = requests.filter(
    (request) => !invoicedEventIds.has(request.event_id),
  );
  const eventById = new Map(events.map((event) => [event.id, event]));
  const pendingTotalCents = eventsWithoutInvoice.reduce(
    (sum, request) => sum + (eventById.get(request.event_id)?.price_cents ?? 0),
    0,
  );
  const eventRegions = Array.from(new Set(events.map((event) => event.region).filter(Boolean)));
  const regionNames = eventRegions.map((code) => t(`region.${code}`)).join(", ");

  const billingMessages: Record<string, string> = {
    requested:
      "Your invoice request has been sent to the tour team. It will appear below with its PDF.",
    none: "No new selected event needs an invoice.",
    stock:
      "Your demo paddles must be received at the shipping location for each selected event before requesting an invoice.",
    error:
      "Could not create the billing request. Make sure each selected event has a configured price and receive paddles at the event shipping location first.",
  };
  const eventErrorMessages: Record<string, string> = {
    unavailable: "This event is no longer available for participation requests.",
    request: "Could not select this event. Please try again.",
    shipping: "Shipping destination is not configured for this event yet. Contact the tour team.",
    paddles: "Your demo paddles have not been received at this event's shipping location yet.",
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
            params.billing === "requested"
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
          {eventErrorMessages[params.error] ?? "This event request could not be completed."}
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
          Each selected event is invoiced at the participation price set for its region and event category.
        </p>

        <div className="mt-5 rounded-xl border border-line p-4">
          <p className="font-display text-lg font-800 uppercase text-navy">
            Selected events
          </p>
          <p className="mt-1 text-sm text-muted">
            {requests.length === 0
              ? "Select events above first."
              : eventsWithoutInvoice.length === 0
                ? "All selected events already have an invoice requested."
                : `${eventsWithoutInvoice.length} selected event(s) without an invoice - total ${formatEuros(pendingTotalCents)}.`}
          </p>
          {eventsWithoutInvoice.length > 0 && (
            <form action={requestEventInvoices} className="mt-3">
              <button type="submit" className="btn btn-primary btn-sm">
                <FileText size={16} />
                Request invoice for {eventsWithoutInvoice.length} event(s) -{" "}
                {formatEuros(pendingTotalCents)}
              </button>
            </form>
          )}
        </div>

        <div className="mt-6">
          <h3 className="font-display text-xl font-800 uppercase text-navy">
            Your invoices
          </h3>
          {invoices.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No invoice requested yet. Select events above, then request your invoice.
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
                        <span className="text-xs font-600 text-muted">
                          {invoice.status === "paid" ? invoice.invoice_number : invoice.quote_number}
                        </span>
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
                        Download PDF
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
