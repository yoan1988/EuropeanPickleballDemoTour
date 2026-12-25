import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import EventForm from "@/components/admin/EventForm";
import { getAdminBrands, getAdminEvent } from "@/lib/data";
import { getAdminApprovedProducts } from "@/lib/brand-portal";
import { getMarketCountries, getEventPricingData } from "@/lib/event-pricing";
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
    </div>
  );
}
