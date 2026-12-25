import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import BrandForm from "@/components/admin/BrandForm";
import BrandPortalAccess from "@/components/admin/BrandPortalAccess";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactEmails from "@/components/admin/ContactEmails";
import { getContactEmails } from "@/lib/email-log";
import { addDemoPaddle, deleteDemoPaddle } from "@/actions/admin-brands";
import { saveBrandBilling } from "@/actions/admin-invoicing";
import AdminAlert from "@/components/admin/AdminAlert";
import { getAdminBrand } from "@/lib/data";
import {
  getAdminDemoPaddles,
  getBrandPortalAccount,
} from "@/lib/brand-portal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Edit brand",
  robots: { index: false, follow: false },
};

export default async function EditBrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ billing_saved?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [brand, demoPaddles, account, emails] = await Promise.all([
    getAdminBrand(id),
    getAdminDemoPaddles(id),
    getBrandPortalAccount(id),
    getContactEmails("brand", id),
  ]);
  if (!brand) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/brands"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to brands
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit brand
        </h1>
        <p className="mt-2 text-sm text-muted">{brand.name}</p>
      </div>

      {query.billing_saved && <AdminAlert tone="success">Brand billing details saved.</AdminAlert>}
      {query.error && (
        <AdminAlert tone="error">
          {query.error === "billing_email" ? "Enter a valid billing email." : "Could not save brand billing details. Please try again."}
        </AdminAlert>
      )}

      <BrandForm brand={brand} />

      <div className="grid gap-6 lg:grid-cols-2">
        <BrandPortalAccess
          brandId={brand.id}
          accountEmail={account?.email ?? null}
          contactEmail={brand.contact_email ?? null}
        />
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">
            Demo paddles received
          </h2>
          <p className="mt-1 text-sm text-muted">
            The brand can only list paddles you register here as sent for demo.
          </p>

          <form action={addDemoPaddle} className="mt-4 flex flex-wrap gap-2">
            <input type="hidden" name="brand_id" value={brand.id} />
            <input
              type="text"
              name="model_name"
              required
              placeholder="Model name received"
              className="admin-input min-w-[180px] flex-1"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={16} />
              Add demo paddle
            </button>
          </form>

          {demoPaddles.length === 0 ? (
            <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm text-muted">
              No demo paddles registered for this brand yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {demoPaddles.map((paddle) => (
                <li
                  key={paddle.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-600 text-navy">
                      {paddle.model_name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-wide ${
                        paddle.revoked_at
                          ? "bg-red-100 text-red-700"
                          : paddle.used
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {paddle.revoked_at
                        ? "Revoked"
                        : paddle.used
                          ? "Linked / pending"
                          : "Available"}
                    </span>
                  </div>
                  {!paddle.used && (
                    <form action={deleteDemoPaddle}>
                      <input type="hidden" name="brand_id" value={brand.id} />
                      <input
                        type="hidden"
                        name="demo_paddle_id"
                        value={paddle.id}
                      />
                      <ConfirmSubmitButton
                        message={`Remove "${paddle.model_name}" from demo paddles?`}
                        ariaLabel={`Delete demo paddle ${paddle.model_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Invoice billing details</h2>
        <p className="mt-1 text-sm text-muted">Used as “Bill To” on quotes and invoices. Legal name defaults to the brand name if left blank.</p>
        {!brand.billing_address || !brand.billing_city || !brand.billing_country ? (
          <AdminAlert tone="warning" className="mt-3">Billing address, city and country are required before a quote or invoice PDF can be generated for this brand.</AdminAlert>
        ) : null}
        <form action={saveBrandBilling} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="brand_id" value={brand.id} />
          <div>
            <label className="admin-label" htmlFor="brand-legal-name">Legal name</label>
            <input id="brand-legal-name" name="legal_name" defaultValue={brand.legal_name ?? ""} maxLength={200} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-vat">VAT / tax number</label>
            <input id="brand-vat" name="vat_number" defaultValue={brand.vat_number ?? ""} maxLength={80} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="brand-billing-address">Billing address *</label>
            <input id="brand-billing-address" name="billing_address" defaultValue={brand.billing_address ?? ""} maxLength={300} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-city">City *</label>
            <input id="brand-billing-city" name="billing_city" defaultValue={brand.billing_city ?? ""} maxLength={120} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-postal">Postal code</label>
            <input id="brand-billing-postal" name="billing_postal_code" defaultValue={brand.billing_postal_code ?? ""} maxLength={40} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-country">Country *</label>
            <input id="brand-billing-country" name="billing_country" defaultValue={brand.billing_country ?? ""} maxLength={120} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-registration">Registration number</label>
            <input id="brand-registration" name="registration_number" defaultValue={brand.registration_number ?? ""} maxLength={80} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-contact">Billing contact name</label>
            <input id="brand-billing-contact" name="billing_contact_name" defaultValue={brand.billing_contact_name ?? ""} maxLength={160} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-billing-email">Billing email</label>
            <input id="brand-billing-email" name="billing_email" type="email" defaultValue={brand.billing_email ?? ""} className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm">Save billing details</button>
          </div>
        </form>
      </section>

      <ContactEmails messages={emails} composeHref={`/admin/emails/new?contact=brand:${brand.id}`} />
    </div>
  );
}
