import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import EventForm from "@/components/admin/EventForm";
import { getAdminEvent } from "@/lib/data";
import { getMarketCountries, getEventPricingData } from "@/lib/event-pricing";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { formatEuros } from "@/lib/pricing";
import { getShippingLocations } from "@/lib/shipping";
import { getStaffList } from "@/lib/admin-crm";
import { eventNeedsSetup } from "@/lib/alerts";
import { getEventSettlements } from "@/lib/settlements";
import { cancelEventWithRefunds, markEventFinanciallyCleared } from "@/actions/refunds";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { safeInternalReturn } from "@/lib/event-schedule";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Edit event",
  robots: { index: false, follow: false },
};

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const pick = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const backHref = safeInternalReturn(pick("returnTo"), ["/admin/events"], "/admin/events");
  const [event, countries, pricing, staffList, shippingLocations] = await Promise.all([
    getAdminEvent(id),
    getMarketCountries(),
    getEventPricingData(),
    getStaffList(),
    getShippingLocations(true),
  ]);
  if (!event) notFound();
  const payments = (await getEventBrandPayments([event.id])).get(event.id) ?? [];
  const needsSetup = event.status === "upcoming" && eventNeedsSetup(event, shippingLocations);
  const [settlement] = await getEventSettlements({ eventIds: [event.id] });

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to events
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit event
        </h1>
        <p className="mt-2 text-sm text-muted">{event.title}</p>
      </div>
      {pick("cleared") && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Event financially cleared. Direct expenses can now be submitted and approved within the approved budget and paid revenue.
        </div>
      )}
      {pick("cancelled") && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Event cancelled. Open invoices were cancelled and paid brand invoices were prepared as refund documents.
          {pick("refund_warnings") ? ` ${pick("refund_warnings")} refund operation(s) had warnings — check Admin Billing → Refunds.` : ""}{" "}
          <Link href="/admin/invoices?tab=refunds" className="font-700 underline">Open refunds</Link>
        </div>
      )}
      {pick("settlement_error") && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {pick("settlement_error") === "not_clearable"
            ? "This event cannot be financially cleared yet. Check the clearance requirements below."
            : "Could not update the financial status. Please try again."}
        </div>
      )}
      {pick("error") && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {pick("error") === "reason"
            ? "Enter a cancellation reason (at least 5 characters)."
            : pick("error") === "completed"
              ? "Completed events cannot be cancelled."
              : pick("error") === "settled"
                ? "A paid settlement cannot be cancelled."
                : "Could not cancel the event. Please try again."}
        </div>
      )}

      <div className={needsSetup ? "needs-action rounded-2xl bg-white p-2" : ""}>
        <EventForm
          countries={countries}
          regions={pricing.rows}
          pricingMap={pricing.map}
          staffList={staffList}
          shippingLocations={shippingLocations}
          event={event}
        />
      </div>

      {settlement && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-800 uppercase text-navy">Financial clearance &amp; cancellation</h2>
              <p className="mt-1 text-sm text-muted">
                An event must be financially cleared before direct expenses are approved or the event can be marked completed. Paid brand fees must cover the approved budget.
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-700 uppercase tracking-[0.06em] ${
              settlement.financialStatus === "cleared"
                ? "bg-emerald-100 text-emerald-700"
                : event.status === "cancelled"
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
            }`}>
              {event.status === "cancelled" ? "Cancelled" : `Financial ${settlement.financialStatus}`}
            </span>
          </div>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-ice p-3">
              <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Approved budget</p>
              <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(settlement.budgetCents)}</p>
            </div>
            <div className="rounded-xl bg-ice p-3">
              <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Paid brand fees</p>
              <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(settlement.paidRevenueCents)}</p>
            </div>
            <div className="rounded-xl bg-ice p-3">
              <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Approved direct expenses</p>
              <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(settlement.approvedDeductibleCents)}</p>
            </div>
            <div className="rounded-xl bg-ice p-3">
              <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Open brand invoices</p>
              <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(settlement.openInvoiceCents)}</p>
            </div>
          </div>
          {event.status === "cancelled" ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              This event is cancelled. Paid brand fees are handled through refund documents in Admin Billing → Refunds and in each brand’s Billing page.
            </div>
          ) : (
            <>
              {settlement.financialStatus !== "cleared" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <p className="font-700">Not financially cleared yet</p>
                  {settlement.clearanceReasons.length > 0 ? (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {settlement.clearanceReasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-1">All requirements are met. Mark the event financially cleared to allow direct expenses and completion.</p>
                  )}
                </div>
              )}
              {settlement.financialStatus === "cleared" && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  Financially cleared. Direct event expenses can be submitted and approved only within the approved budget and paid revenue. The event can now be marked completed after it takes place.
                </div>
              )}
              {settlement.clearanceReady && (
                <form action={markEventFinanciallyCleared} className="mt-4">
                  <input type="hidden" name="event_id" value={event.id} />
                  <input type="hidden" name="return" value="event" />
                  <button type="submit" className="btn btn-primary btn-sm">Mark financially cleared</button>
                </form>
              )}
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="font-display text-lg font-800 uppercase text-navy">Cancel event</h3>
                <p className="mt-1 text-sm text-muted">
                  Cancelling hides the event from schedule and brand selection, cancels open invoices, and creates refund documents for paid brand fees. Refunds are processed manually; brands receive an email and see the refund in their Billing page.
                </p>
                <form action={cancelEventWithRefunds} className="mt-3 space-y-3">
                  <input type="hidden" name="event_id" value={event.id} />
                  <div>
                    <label className="admin-label" htmlFor="event-cancel-reason">Cancellation reason *</label>
                    <textarea id="event-cancel-reason" name="reason" rows={2} required minLength={5} maxLength={1000} className="admin-input" placeholder="Why is this event being cancelled? This appears on the refund document." />
                  </div>
                  <ConfirmSubmitButton
                    message="Cancel this event and create refund documents for paid brand fees? This cannot be undone."
                    ariaLabel="Cancel event and prepare refunds"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-600 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    Cancel event &amp; prepare refunds
                  </ConfirmSubmitButton>
                </form>
              </div>
            </>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Brand payment status</h2>
        <p className="mt-1 text-sm text-muted">Only brands marked Paid are automatically displayed on the public event page with their linked demo paddles.</p>
        {payments.length === 0 ? (
          <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm text-muted">No brand requested participation for this event yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="py-2 pr-3">Brand</th><th className="py-2 pr-3">Payment status</th><th className="py-2 pr-3">Invoice / quote</th><th className="py-2">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payments.map((payment) => (
                  <tr key={payment.brandId}>
                    <td className="py-2.5 pr-3 font-600 text-navy">{payment.brandName}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${brandPaymentStyle(payment.status)}`}>
                        {brandPaymentLabel(payment.status)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted">{payment.invoiceNumber ?? "—"}</td>
                    <td className="py-2.5 text-navy">{payment.amountCents ? formatEuros(payment.amountCents) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-5 rounded-xl bg-ice p-4">
          <h3 className="font-display text-sm font-800 uppercase tracking-[0.06em] text-navy">Automatic event collection</h3>
          <p className="mt-1 text-xs text-muted">Paid brands and approved products linked to demo paddles received at this event&apos;s country receiving hub are added automatically.</p>
          <p className="mt-2 text-xs text-navy">
            <strong>Paid brands:</strong>{" "}
            {event.brands.length > 0 ? event.brands.map((brand) => brand.name).join(", ") : "None yet — added automatically after a brand payment is confirmed."}
          </p>
          <p className="mt-1 text-xs text-navy">
            <strong>Demo paddles:</strong>{" "}
            {event.demoProducts.length > 0 ? event.demoProducts.map((product) => product.name).join(", ") : "None yet — approved paddles of paid brands with received stock appear here automatically."}
          </p>
        </div>
      </section>
    </div>
  );
}
