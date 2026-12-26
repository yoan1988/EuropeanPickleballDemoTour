"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { updateBrandInvoicing } from "@/actions/brand-portal";
import type { Brand, BrandPortalState } from "@/lib/types";

const initialState: BrandPortalState = {};

function FieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

export default function BrandBillingForm({ brand }: { brand: Brand }) {
  const [state, formAction, pending] = useActionState(
    updateBrandInvoicing,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {state.message}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      <p className="text-sm leading-relaxed text-muted">
        These legal and billing details are used on your quotes and invoices. Keep them up to date so your documents are issued correctly.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="admin-label" htmlFor="brand-billing-legal-name">Legal entity name *</label>
          <input
            id="brand-billing-legal-name"
            name="legal_name"
            required
            defaultValue={brand.legal_name ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="legal_name" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-vat">VAT / tax number</label>
          <input
            id="brand-billing-vat"
            name="vat_number"
            defaultValue={brand.vat_number ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="vat_number" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="brand-billing-address">Billing address *</label>
          <input
            id="brand-billing-address"
            name="billing_address"
            required
            defaultValue={brand.billing_address ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_address" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-city">Billing city *</label>
          <input
            id="brand-billing-city"
            name="billing_city"
            required
            defaultValue={brand.billing_city ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_city" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-postal">Postal code</label>
          <input
            id="brand-billing-postal"
            name="billing_postal_code"
            defaultValue={brand.billing_postal_code ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_postal_code" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-country">Billing country *</label>
          <input
            id="brand-billing-country"
            name="billing_country"
            required
            defaultValue={brand.billing_country ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_country" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-registration">Registration number</label>
          <input
            id="brand-billing-registration"
            name="registration_number"
            defaultValue={brand.registration_number ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="registration_number" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-contact">Billing contact name</label>
          <input
            id="brand-billing-contact"
            name="billing_contact_name"
            defaultValue={brand.billing_contact_name ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_contact_name" />
        </div>
        <div>
          <label className="admin-label" htmlFor="brand-billing-email">Billing email</label>
          <input
            id="brand-billing-email"
            name="billing_email"
            type="email"
            defaultValue={brand.billing_email ?? ""}
            className="admin-input"
          />
          <FieldError errors={state.fieldErrors} name="billing_email" />
        </div>
      </div>

      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {pending ? "Saving…" : "Save invoicing information"}
      </button>
    </form>
  );
}
