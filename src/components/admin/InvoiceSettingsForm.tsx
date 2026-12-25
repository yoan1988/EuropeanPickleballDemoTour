"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveInvoiceSettings, type InvoiceSettingsFormState } from "@/actions/admin-invoicing";
import type { InvoiceSettings } from "@/lib/invoice-settings";
import AdminAlert from "@/components/admin/AdminAlert";

const initial: InvoiceSettingsFormState = {};

export default function InvoiceSettingsForm({
  settings,
  missing,
}: {
  settings: InvoiceSettings;
  missing: string[];
}) {
  const [state, action, pending] = useActionState(saveInvoiceSettings, initial);
  return (
    <form action={action} className="space-y-6">
      {state.success && <AdminAlert tone="success">{state.message}</AdminAlert>}
      {state.error && <AdminAlert tone="error">{state.error}</AdminAlert>}
      {missing.length > 0 && (
        <AdminAlert tone="warning">
          PDF generation needs these fields before it can work: <strong>{missing.join(", ")}</strong>.
        </AdminAlert>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Seller legal details</h2>
        <p className="mt-1 text-sm text-muted">Shown as the issuer on every quote and invoice PDF. Admin only.</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="inv-legal-name">Legal entity name *</label>
            <input id="inv-legal-name" name="legal_name" defaultValue={settings.legalName} maxLength={200} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-trading-name">Trading name</label>
            <input id="inv-trading-name" name="trading_name" defaultValue={settings.tradingName} maxLength={200} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="inv-address1">Street address *</label>
            <input id="inv-address1" name="address_line1" defaultValue={settings.addressLine1} maxLength={200} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="inv-address2">Address line 2</label>
            <input id="inv-address2" name="address_line2" defaultValue={settings.addressLine2} maxLength={200} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-city">City *</label>
            <input id="inv-city" name="city" defaultValue={settings.city} maxLength={120} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-postal">Postal code</label>
            <input id="inv-postal" name="postal_code" defaultValue={settings.postalCode} maxLength={40} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-country">Country *</label>
            <input id="inv-country" name="country" defaultValue={settings.country} maxLength={120} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-vat">VAT number</label>
            <input id="inv-vat" name="vat_number" defaultValue={settings.vatNumber} maxLength={80} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-reg">Company registration number</label>
            <input id="inv-reg" name="registration_number" defaultValue={settings.registrationNumber} maxLength={80} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-email">Contact email</label>
            <input id="inv-email" name="contact_email" type="email" defaultValue={settings.contactEmail} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-phone">Contact phone</label>
            <input id="inv-phone" name="contact_phone" defaultValue={settings.contactPhone} maxLength={60} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="inv-website">Website</label>
            <input id="inv-website" name="website" defaultValue={settings.website} maxLength={300} className="admin-input" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Bank &amp; payment details</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="inv-holder">Account holder *</label>
            <input id="inv-holder" name="bank_account_holder" defaultValue={settings.bankAccountHolder} maxLength={160} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-bank">Bank name</label>
            <input id="inv-bank" name="bank_name" defaultValue={settings.bankName} maxLength={160} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-iban">IBAN *</label>
            <input id="inv-iban" name="iban" defaultValue={settings.iban} maxLength={80} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-bic">BIC / SWIFT *</label>
            <input id="inv-bic" name="bic" defaultValue={settings.bic} maxLength={40} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-terms">Payment terms (days)</label>
            <input id="inv-terms" name="payment_terms_days" type="number" min={0} max={365} defaultValue={settings.paymentTermsDays} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="inv-valid">Quote validity (days)</label>
            <input id="inv-valid" name="quote_valid_days" type="number" min={1} max={365} defaultValue={settings.quoteValidDays} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="inv-instructions">Payment instructions</label>
            <textarea id="inv-instructions" name="payment_instructions" rows={3} defaultValue={settings.paymentInstructions} maxLength={2000} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="inv-legal-notes">Tax / legal note shown on PDF</label>
            <textarea id="inv-legal-notes" name="legal_notes" rows={3} defaultValue={settings.legalNotes} maxLength={2000} className="admin-input" placeholder="e.g. VAT not applicable / reverse charge wording supplied by your accountant" />
          </div>
        </div>
      </section>

      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {pending ? "Saving…" : "Save invoicing settings"}
      </button>
    </form>
  );
}
