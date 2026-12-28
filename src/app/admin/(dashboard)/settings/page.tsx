import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import SettingsForm from "@/components/admin/SettingsForm";
import PricingForm from "@/components/admin/PricingForm";
import AdminSignatureForm from "@/components/admin/AdminSignatureForm";
import InvoiceSettingsForm from "@/components/admin/InvoiceSettingsForm";
import ShippingLocationsManager from "@/components/admin/ShippingLocationsManager";
import { getShippingLocations } from "@/lib/shipping";
import { getRegions } from "@/lib/regions";
import AdminAlert from "@/components/admin/AdminAlert";
import { getInvoiceSettings, missingInvoiceSettings } from "@/lib/invoice-settings";
import { getAdminSignature } from "@/lib/email-signatures";
import { getSettings } from "@/lib/data";
import { getEventPricingData } from "@/lib/event-pricing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Settings",
  robots: { index: false, follow: false },
};

const TABS = [
  ["general", "General"],
  ["pricing", "Event pricing"],
  ["invoicing", "Invoicing"],
  ["shipping", "Shipping locations"],
  ["signatures", "Signatures"],
] as const;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  const adminUser = await requireAdmin();
  const params = await searchParams;
  const tab = TABS.some(([value]) => value === params.tab) ? (params.tab as (typeof TABS)[number][0]) : "general";
  const pricing = tab === "pricing" ? await getEventPricingData() : null;
  const settings = tab === "general" ? await getSettings() : null;
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const adminSignature = tab === "signatures" ? await getAdminSignature(adminUser.email ?? "") : null;
  const invoiceSettings = await getInvoiceSettings();
  const invoicingMissing = missingInvoiceSettings(invoiceSettings).length > 0;
  const [shippingLocations, regions] = tab === "shipping"
    ? await Promise.all([getShippingLocations(false), getRegions()])
    : [[], []];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Administration</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Settings</h1>
        <p className="mt-2 text-sm text-muted">Admin-only configuration for contact details, event pricing, invoicing, shipping locations and signatures.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Settings sections">
        {TABS.map(([value, label]) => (
          <Link
            key={value}
            href={`/admin/settings?tab=${value}`}
            role="tab"
            aria-selected={tab === value}
            className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
              tab === value ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
            } ${value === "invoicing" && invoicingMissing ? "needs-action" : ""}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {tab === "general" && settings && (
        <SettingsForm settings={settings} emailConfigured={emailConfigured} />
      )}

      {tab === "pricing" && pricing && <PricingForm rows={pricing.rows} />}
      {tab === "invoicing" && (
        <InvoiceSettingsForm settings={invoiceSettings} missing={missingInvoiceSettings(invoiceSettings)} />
      )}
      {tab === "shipping" && (
        <>
          {params.saved && <AdminAlert tone="success">Shipping location saved.</AdminAlert>}
          {params.deleted && <AdminAlert tone="success">Shipping location deleted.</AdminAlert>}
          {params.error && (
            <AdminAlert tone="error">
              {params.error === "duplicate"
                ? "A location already exists for that region/country combination."
                : params.error === "in_use"
                  ? "This location is used by stock receipts or events and cannot be deleted."
                  : params.error === "country"
                    ? "Select a country override from the market country list."
                    : params.error === "country_region"
                      ? "The country override must belong to the selected region."
                      : params.error === "region"
                        ? "Select a valid region."
                        : params.error === "email"
                          ? "Enter a valid contact email."
                          : "Could not save the shipping location. Check required fields."}
            </AdminAlert>
          )}
          <ShippingLocationsManager locations={shippingLocations} regions={regions} />
        </>
      )}
      {tab === "signatures" && adminSignature && (
        <AdminSignatureForm signature={adminSignature} accountEmail={adminUser.email ?? ""} />
      )}

    </div>
  );
}
