"use client";

import { useActionState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Loader2, Save, TriangleAlert } from "lucide-react";
import { saveBrand } from "@/actions/admin-brands";
import type { Brand, BrandFormState } from "@/lib/types";

const initialState: BrandFormState = {};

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

export default function BrandForm({
  brand,
  prefill,
}: {
  brand?: Brand | null;
  prefill?: {
    name?: string | null;
    contact_email?: string | null;
    website_url?: string | null;
    source_enquiry_id?: string | null;
    contact_name?: string | null;
    created_at?: string | null;
  } | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveBrand,
    initialState,
  );

  if (state.success && state.brandId) {
    return (
      <div className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-700" />
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">
              Brand saved
            </h2>
            <p className="mt-1 text-sm text-emerald-900">
              {state.portal
                ? "The brand is registered and its private portal account is synced."
                : "Brand saved as a draft. Complete the readiness checklist on the brand page, then open portal access when ready."}
            </p>
          </div>
        </div>

        {state.portalError && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <TriangleAlert size={18} className="mt-0.5 shrink-0" />
            <span>{state.portalError}</span>
          </div>
        )}

        {state.portal && (
          <div className="rounded-xl border border-line bg-white p-5 text-sm">
            <p className="font-display text-lg font-800 uppercase text-navy">
              Brand portal access
            </p>
            <div className="mt-3 space-y-2 text-navy">
              <p>
                <span className="font-600 text-muted">Login email:</span>{" "}
                {state.portal.email}
              </p>
              <p>
                <span className="font-600 text-muted">Access link:</span>{" "}
                <a
                  href={state.portal.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-600 text-brand-ink underline"
                >
                  {state.portal.link}
                </a>
              </p>
              {state.portal.password && (
                <p>
                  <span className="font-600 text-muted">Portal password:</span>{" "}
                  <code className="rounded bg-ice px-2 py-1 font-mono text-xs font-700 text-navy">
                    {state.portal.password}
                  </code>
                </p>
              )}
              <p className={`text-xs leading-relaxed ${state.portal.emailSent ? "text-emerald-800" : "text-amber-800"}`}>
                {state.portal.emailSent
                  ? `A branded invitation email was sent automatically to ${state.portal.email} with the login link and temporary password.`
                  : "The invitation email could not be sent automatically. Share the login email, access link and password securely with the brand. The password stays valid until you generate a new one from the brand admin page."}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/brands/${state.brandId}`} className="btn btn-primary btn-sm">
            Manage brand
          </Link>
          <Link href="/admin/brands" className="btn btn-secondary btn-sm">
            Back to brands
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {brand?.id && <input type="hidden" name="id" value={brand.id} />}
      {!brand?.id && prefill?.source_enquiry_id && (
        <input type="hidden" name="source_enquiry_id" value={prefill.source_enquiry_id} />
      )}

      {!brand?.id && prefill?.source_enquiry_id && (
        <div className="rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm leading-relaxed text-navy">
          Prefilled from the brand request sent by{" "}
          <strong className="font-700">{prefill.contact_name || prefill.name}</strong>{" "}
          {prefill.created_at ? `on ${new Date(prefill.created_at).toLocaleDateString("en-GB")}` : ""}.
          Review the details, save the draft, then add the logo and description before opening portal access.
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

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Brand information
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="brand-name">
              Brand name *
            </label>
            <input
              id="brand-name"
              name="name"
              type="text"
              required
              defaultValue={brand?.name ?? prefill?.name ?? ""}
              className="admin-input"
              placeholder="e.g. JOOLA"
            />
            <FieldError errors={state.fieldErrors} name="name" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-contact-email">
              Brand contact email (portal login) *
            </label>
            <input
              id="brand-contact-email"
              name="contact_email"
              type="email"
              required
              defaultValue={brand?.contact_email ?? prefill?.contact_email ?? ""}
              className="admin-input"
              placeholder="brand@example.com"
            />
            <p className="mt-1.5 text-xs text-muted">
              Used to create the private brand portal account and send access details.
            </p>
            <FieldError errors={state.fieldErrors} name="contact_email" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-website">
              Website URL (optional)
            </label>
            <input
              id="brand-website"
              name="website_url"
              type="url"
              defaultValue={brand?.website_url ?? prefill?.website_url ?? ""}
              className="admin-input"
              placeholder="https://brand.com"
            />
            <FieldError errors={state.fieldErrors} name="website_url" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="brand-description">
              Short description (optional)
            </label>
            <textarea
              id="brand-description"
              name="description"
              rows={3}
              defaultValue={brand?.description ?? ""}
              className="admin-input"
              placeholder="Brand presentation shown on its public page"
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-500 text-navy">
              <input
                type="checkbox"
                name="visible"
                defaultChecked={brand ? brand.visible : false}
                className="h-4 w-4 accent-[#52b1e8]"
              />
              Show this brand on the public website (enable after launch)
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Invoicing details
        </h2>
        <p className="mt-1 text-sm text-muted">
          Optional while drafting. Required before quotes and invoices can be generated; these details appear as “Bill To” on every PDF for this brand.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="brand-legal-name">Legal entity name (for invoicing)</label>
            <input id="brand-legal-name" name="legal_name" defaultValue={brand?.legal_name ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="legal_name" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-vat">VAT / tax number</label>
            <input id="brand-vat" name="vat_number" defaultValue={brand?.vat_number ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="vat_number" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="brand-billing-address">Billing address</label>
            <input id="brand-billing-address" name="billing_address" defaultValue={brand?.billing_address ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_address" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-city">Billing city</label>
            <input id="brand-billing-city" name="billing_city" defaultValue={brand?.billing_city ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_city" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-postal">Postal code</label>
            <input id="brand-billing-postal" name="billing_postal_code" defaultValue={brand?.billing_postal_code ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_postal_code" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-country">Billing country</label>
            <input id="brand-billing-country" name="billing_country" defaultValue={brand?.billing_country ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_country" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-registration">Registration number</label>
            <input id="brand-registration" name="registration_number" defaultValue={brand?.registration_number ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="registration_number" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-contact">Billing contact name</label>
            <input id="brand-billing-contact" name="billing_contact_name" defaultValue={brand?.billing_contact_name ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_contact_name" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-email">Billing email</label>
            <input id="brand-billing-email" name="billing_email" type="email" defaultValue={brand?.billing_email ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="billing_email" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Brand logo
        </h2>
        <p className="mt-1 text-sm text-muted">
          Upload a logo (JPG, PNG, WebP or GIF - max 5 MB). A logo is
          required for the brand to appear on the website; otherwise &ldquo;Coming
          soon&rdquo; is shown.
        </p>

        {brand?.logo_url && (
          <div className="mt-4">
            <div className="relative flex h-32 w-full max-w-xs items-center justify-center overflow-hidden rounded-xl border border-line bg-ice p-4">
              <Image
                src={brand.logo_url}
                alt={`${brand.name} logo`}
                width={220}
                height={80}
                className="h-full w-auto max-w-full object-contain"
              />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                name="remove_logo"
                value="yes"
                className="h-4 w-4 accent-[#52b1e8]"
              />
              Remove current logo
            </label>
          </div>
        )}

        <div className="mt-4">
          <label className="admin-label" htmlFor="brand-logo">
            {brand?.logo_url ? "Replace logo" : "Upload logo (required before portal opens)"}
          </label>
          <input
            id="brand-logo"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy"
          />
          <FieldError errors={state.fieldErrors} name="logo" />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          {pending ? "Saving…" : brand ? "Save changes" : "Save brand draft"}
        </button>
        <Link href="/admin/brands" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
