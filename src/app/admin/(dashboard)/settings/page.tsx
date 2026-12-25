import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Mail } from "lucide-react";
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
import { getIntegrationSecret } from "@/lib/integration-secrets";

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
  ["email", "Email status"],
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
  const settings = tab === "general" || tab === "email" ? await getSettings() : null;
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const webhookSecret =
    tab === "email"
      ? Boolean(process.env.RESEND_WEBHOOK_SECRET?.trim() || (await getIntegrationSecret("resend_webhook_secret")))
      : false;
  const fullKey =
    tab === "email"
      ? Boolean(process.env.RESEND_FULL_API_KEY?.trim() || (await getIntegrationSecret("resend_full_api_key")))
      : false;
  const recipient = settings ? settings.notificationEmail || settings.contactEmail : "";
  const adminSignature = tab === "signatures" ? await getAdminSignature(adminUser.email ?? "") : null;
  const invoiceSettings = tab === "invoicing" ? await getInvoiceSettings() : null;
  const [shippingLocations, regions] = tab === "shipping"
    ? await Promise.all([getShippingLocations(false), getRegions()])
    : [[], []];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Administration</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Settings</h1>
        <p className="mt-2 text-sm text-muted">Admin-only configuration for website details, event pricing and email delivery status.</p>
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
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {tab === "general" && settings && (
        <SettingsForm settings={settings} emailConfigured={emailConfigured} />
      )}

      {tab === "pricing" && pricing && <PricingForm rows={pricing.rows} />}
      {tab === "invoicing" && invoiceSettings && (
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
                  ? "This location is used by stock receipts and cannot be deleted. Deactivate it instead."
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

      {tab === "email" && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Mail size={20} />
            </span>
            <div>
              <h2 className="font-display text-xl font-800 uppercase text-navy">Email delivery status</h2>
              <p className="mt-1 text-sm text-muted">
                Outgoing and incoming email is handled through Resend using hello@pickleballdemotour.com. Credentials are managed privately on the server.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Outgoing email sending", emailConfigured, emailConfigured ? "Configured" : "Not configured"],
              ["Incoming webhook signature", webhookSecret, webhookSecret ? "Configured" : "Not configured"],
              ["Incoming email content access", fullKey, fullKey ? "Configured" : "Not configured"],
              ["Enquiry notification recipient", Boolean(recipient), recipient || "Not set"],
            ].map(([label, ok, value]) => (
              <div key={String(label)} className="flex items-start gap-2.5 rounded-xl border border-line p-4">
                {ok ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                ) : (
                  <CircleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
                )}
                <div>
                  <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">{label}</p>
                  <p className="mt-0.5 break-all text-sm font-600 text-navy">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Need to change the notification email? Update it in <Link href="/admin/settings?tab=general" className="font-600 text-brand hover:underline">General settings</Link>.
          </p>
        </section>
      )}
    </div>
  );
}
