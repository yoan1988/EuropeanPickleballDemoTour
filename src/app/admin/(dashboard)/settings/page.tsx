import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import SettingsForm from "@/components/admin/SettingsForm";
import PricingForm from "@/components/admin/PricingForm";
import InvoiceSettingsForm from "@/components/admin/InvoiceSettingsForm";
import { getInvoiceSettings, missingInvoiceSettings } from "@/lib/invoice-settings";
import { getSettings } from "@/lib/data";
import { getEventPricingData } from "@/lib/event-pricing";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTabs from "@/components/admin/AdminTabs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Settings",
  robots: { index: false, follow: false },
};

const TABS = [
  ["general", "Site & contact"],
  ["pricing", "Event pricing"],
  ["invoicing", "Invoicing"],
] as const;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  if (params.tab === "shipping") redirect("/admin/team?tab=hubs");
  if (params.tab === "signatures") redirect("/admin/account");
  const tab = TABS.some(([value]) => value === params.tab) ? (params.tab as (typeof TABS)[number][0]) : "general";
  const pricing = tab === "pricing" ? await getEventPricingData() : null;
  const settings = tab === "general" ? await getSettings() : null;
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const invoiceSettings = await getInvoiceSettings();
  const invoicingMissing = missingInvoiceSettings(invoiceSettings).length > 0;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Administration"
        title="Settings"
        description="Admin-only configuration for public contact details, event pricing and invoicing. Team, network profiles and shipping hubs are managed in Team & Network."
      />
      <AdminTabs
        ariaLabel="Settings sections"
        tabs={[
          ...TABS.map(([value, label]) => ({
            href: `/admin/settings?tab=${value}`,
            label,
            active: tab === value,
            badge: value === "invoicing" && invoicingMissing ? 1 : undefined,
          })),
          { href: "/admin/translations", label: "Translations" },
        ]}
      />
      {tab === "general" && settings && (
        <SettingsForm settings={settings} emailConfigured={emailConfigured} />
      )}
      {tab === "pricing" && pricing && <PricingForm rows={pricing.rows} />}
      {tab === "invoicing" && (
        <InvoiceSettingsForm settings={invoiceSettings} missing={missingInvoiceSettings(invoiceSettings)} />
      )}
    </div>
  );
}
