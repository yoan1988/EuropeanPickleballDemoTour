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

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Edit event",
  robots: { index: false, follow: false },
};

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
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

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to events
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit event
        </h1>
        <p className="mt-2 text-sm text-muted">{event.title}</p>
      </div>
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
          <p className="mt-1 text-xs text-muted">Paid brands and approved products linked to demo paddles received at this event&apos;s shipping location are added automatically.</p>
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
