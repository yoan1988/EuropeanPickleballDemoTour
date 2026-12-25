import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import EventForm from "@/components/admin/EventForm";
import { getAdminBrands, getAdminEvent } from "@/lib/data";
import { getAdminApprovedProducts } from "@/lib/brand-portal";
import { getMarketCountries, getEventPricingData } from "@/lib/event-pricing";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { formatEuros } from "@/lib/pricing";
import { getStaffList } from "@/lib/admin-crm";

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
  const [event, brands, products, countries, pricing, staffList] = await Promise.all([
    getAdminEvent(id),
    getAdminBrands(),
    getAdminApprovedProducts(),
    getMarketCountries(),
    getEventPricingData(),
    getStaffList(),
  ]);
  if (!event) notFound();
  const payments = (await getEventBrandPayments([event.id])).get(event.id) ?? [];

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
      <EventForm
        brands={brands}
        products={products}
        countries={countries}
        regions={pricing.rows}
        pricingMap={pricing.map}
        staffList={staffList}
        event={event}
      />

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
      </section>
    </div>
  );
}
