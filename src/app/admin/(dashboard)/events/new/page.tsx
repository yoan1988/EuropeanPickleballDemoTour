import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import EventForm from "@/components/admin/EventForm";
import { getAdminBrands } from "@/lib/data";
import { getAdminApprovedProducts } from "@/lib/brand-portal";
import { getMarketCountries, getEventPricingData } from "@/lib/event-pricing";
import { getStaffList } from "@/lib/admin-crm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - New event",
  robots: { index: false, follow: false },
};

export default async function NewEventPage() {
  await requireAdmin();
  const [brands, products, countries, pricing, staffList] = await Promise.all([
    getAdminBrands(),
    getAdminApprovedProducts(),
    getMarketCountries(),
    getEventPricingData(),
    getStaffList(),
  ]);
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
          New event
        </h1>
        <p className="mt-2 text-sm text-muted">
          Only create events with confirmed dates and locations.
        </p>
      </div>
      <EventForm
        brands={brands}
        products={products}
        countries={countries}
        regions={pricing.rows}
        pricingMap={pricing.map}
        staffList={staffList}
      />
    </div>
  );
}
