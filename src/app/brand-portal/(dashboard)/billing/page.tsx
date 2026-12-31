import type { Metadata } from "next";
import { AlertTriangle, Download, FileText } from "lucide-react";
import { requestEventInvoices } from "@/actions/invoices";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandInvoices, getBrandSchedule } from "@/lib/brand-portal";
import { getBrandRefunds } from "@/lib/refunds";
import { getBrandCreditNotes } from "@/lib/credit-notes";
import { getInvoiceSignedUrl } from "@/lib/invoices";
import { formatDateTime } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import BrandToolkit from "@/components/brand/BrandToolkit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Billing",
  robots: { index: false, follow: false },
};

const INVOICE_STATUS = {
  requested: {
    label: "Quote requested",
    className: "bg-amber-100 text-amber-800",
  },
  sent: {
    label: "Quote sent",
    className: "bg-brand text-white",
  },
  paid: {
    label: "Invoice paid",
    className: "bg-emerald-100 text-emerald-700",
  },
  partially_refunded: {
    label: "Partially refunded",
    className: "bg-orange-100 text-orange-800",
  },
  refunded: {
    label: "Refunded",
    className: "bg-ice text-muted",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-ice text-muted",
  },
} as const;

const BILLING_MESSAGES: Record<string, string> = {
  requested:
    "Your invoice request has been sent to the tour team. It will appear below with its PDF.",
  none: "No new selected event needs an invoice.",
  stock:
    "Demo paddles must be received at the receiving hub for each selected event's country before requesting an invoice. Send paddles separately to each country where you selected events.",
  error:
    "Could not create the billing request. Make sure each selected event has a configured price and demo paddles are received at the hub for that event's country.",
  prelaunch:
    "Billing activates when your portal switches to live. No payment is due now — add your invoicing details in the Brand page so quotes are ready.",
};

export default async function BrandPortalBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ billing?: string }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const prelaunch = brand.portal_stage !== "live";
  const [{ events, requests }, invoices, refunds, creditNotes] = await Promise.all([
    getBrandSchedule(brand.id),
    getBrandInvoices(brand.id),
    getBrandRefunds(brand.id),
    getBrandCreditNotes(brand.id),
  ]);
  const signedUrls = await Promise.all(
    invoices.map((invoice) =>
      getInvoiceSignedUrl(
        invoice.status === "paid" || invoice.status === "partially_refunded" || invoice.status === "refunded"
          ? invoice.invoice_pdf_path
          : invoice.quote_pdf_path ?? invoice.invoice_pdf_path,
      ),
    ),
  );

  const eventById = new Map(events.map((event) => [event.id, event]));
  const invoicedEventIds = new Set(
    invoices
      .filter((invoice) => invoice.status !== "cancelled" && invoice.event_id)
      .map((invoice) => invoice.event_id as string),
  );
  const upcomingRequests = requests.filter(
    (request) =>
      eventById.has(request.event_id) &&
      request.status !== "cancelled" &&
      request.status !== "paid",
  );
  const eventsWithoutInvoice = upcomingRequests.filter(
    (request) => !invoicedEventIds.has(request.event_id),
  );
  const refundSignedUrls = await Promise.all(
    refunds.map((refund) => getInvoiceSignedUrl(refund.pdf_path)),
  );
  const creditSignedUrls = await Promise.all(
    creditNotes.map((note) => getInvoiceSignedUrl(note.pdf_path)),
  );
  const unpaidInvoiceCount = invoices.filter(
    (invoice) => invoice.status === "requested" || invoice.status === "sent",
  ).length;
  const pendingTotalCents = eventsWithoutInvoice.reduce(
    (sum, request) => sum + (eventById.get(request.event_id)?.price_cents ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <BrandToolkit page="billing" />

      {prelaunch && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950">
          <strong className="font-700">Pre-launch:</strong> billing is preview-only. No payment is due now. Complete your invoicing details in the Brand page so quotes can be prepared at launch.
        </div>
      )}

      {params.billing && BILLING_MESSAGES[params.billing] && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-500 ${
            params.billing === "requested"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : params.billing === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-line bg-ice text-navy"
          }`}
        >
          {BILLING_MESSAGES[params.billing]}
        </div>
      )}

      {!prelaunch && eventsWithoutInvoice.length > 0 && (
        <div className="needs-action flex flex-wrap items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-700">
                Action required: {eventsWithoutInvoice.length} selected event(s) need an invoice request.
              </p>
              <p className="mt-1">
                Request your invoice below so the tour team can issue the quote and invoice for{" "}
                {formatEuros(pendingTotalCents)}.
              </p>
            </div>
          </div>
          <a href="#selected-events" className="btn btn-primary btn-sm shrink-0">
            Request invoice
          </a>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">
          Billing &amp; invoices
        </h2>
        <p className="mt-1 text-sm text-muted">
          Each selected event is invoiced at the participation price set for its region and event category.
        </p>

        <div id="selected-events" className={`mt-5 scroll-mt-24 rounded-xl border border-line p-4 ${eventsWithoutInvoice.length > 0 ? "needs-action" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-lg font-800 uppercase text-navy">
              Selected events
            </p>
            {eventsWithoutInvoice.length > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-ball px-2 py-0.5 text-xs font-700 text-navy">
                {eventsWithoutInvoice.length}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {upcomingRequests.length === 0
              ? "Select events in Schedule first."
              : eventsWithoutInvoice.length === 0
                ? "All selected events already have an invoice requested."
                : `${eventsWithoutInvoice.length} selected event(s) without an invoice - total ${formatEuros(pendingTotalCents)}.`}
          </p>
          {!prelaunch && eventsWithoutInvoice.length > 0 && (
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
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-800 uppercase text-navy">
              Your invoices
            </h3>
            {unpaidInvoiceCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-ball px-2 py-0.5 text-xs font-700 text-navy">
                {unpaidInvoiceCount}
              </span>
            )}
          </div>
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
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4 ${invoice.status === "requested" || invoice.status === "sent" ? "needs-action" : ""}`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-600 text-navy">{invoice.title}</p>
                        <span className="text-xs font-600 text-muted">
                          {invoice.status === "paid" || invoice.status === "partially_refunded" || invoice.status === "refunded" ? invoice.invoice_number : invoice.quote_number}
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
                        {(invoice.refunded_amount_cents ?? 0) > 0
                          ? ` - credited ${formatEuros(invoice.refunded_amount_cents ?? 0)}`
                          : ""}
                      </p>
                    </div>
                    {signedUrls[index] && invoice.status !== "cancelled" && (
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

        <div className="mt-6">
          <h3 className="font-display text-xl font-800 uppercase text-navy">
            Credit notes
          </h3>
          <p className="mt-1 text-sm text-muted">
            Credit notes reduce the amount of a paid invoice. Refunds are processed manually by the tour team.
          </p>
          {creditNotes.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
              No credit notes.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {creditNotes.map((note, index) => (
                <article key={note.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-600 text-navy">{note.brand_invoices?.title ?? note.events?.title ?? "Event participation"} — credit note</p>
                      <span className="text-xs font-600 text-muted">{note.credit_note_number}</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${note.status === "refunded" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                        {note.status === "refunded" ? "Refunded" : note.status === "void" ? "Void" : "Pending refund"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {formatEuros(note.amount_cents)} - issued {formatDateTime(note.issue_date)}
                      {note.reason ? ` - ${note.reason}` : ""}
                    </p>
                  </div>
                  {creditSignedUrls[index] && (
                    <a href={creditSignedUrls[index] as string} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      <Download size={15} /> Download credit note
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6">
          <h3 className="font-display text-xl font-800 uppercase text-navy">
            Refunds
          </h3>
          <p className="mt-1 text-sm text-muted">
            Refund documents for cancelled events. Refunds are processed manually by the tour team.
          </p>
          {refunds.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
              No refunds. Refund documents appear here if an event with paid participation fees is cancelled.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {refunds.map((refund, index) => (
                <article
                  key={refund.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-600 text-navy">
                        {refund.events?.title ?? "Event participation"} — refund
                      </p>
                      <span className="text-xs font-600 text-muted">{refund.refund_number}</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${
                        refund.status === "refunded"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {refund.status === "refunded" ? "Refunded" : "Pending refund"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {formatEuros(refund.amount_cents)} - issued {formatDateTime(refund.issue_date)}
                      {refund.refunded_at ? ` - refunded ${formatDateTime(refund.refunded_at)}` : " - manual refund pending"}
                    </p>
                    {refund.reason && <p className="mt-1 text-xs text-muted">Reason: {refund.reason}</p>}
                  </div>
                  {refundSignedUrls[index] && (
                    <a
                      href={refundSignedUrls[index] as string}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      <Download size={15} /> Download refund document
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
