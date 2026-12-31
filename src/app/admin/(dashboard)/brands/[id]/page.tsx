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
import { deleteDemoPaddle } from "@/actions/admin-brands";
import { addStockReceipt, deleteStockReceipt } from "@/actions/shipping";
import { getBrandStockReceipts } from "@/lib/shipping";
import { getBrandStockSummary } from "@/lib/stock-ledger";
import { getShippingLocations } from "@/lib/shipping";
import AdminAlert from "@/components/admin/AdminAlert";
import { getAdminBrand } from "@/lib/data";
import { getBrandReadiness } from "@/lib/brand-onboarding";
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
  searchParams: Promise<{ stock_added?: string; stock_deleted?: string; error?: string; portal?: string; portal_error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [brand, demoPaddles, account, emails, stockReceipts, shippingLocations, stockSummary] = await Promise.all([
    getAdminBrand(id),
    getAdminDemoPaddles(id),
    getBrandPortalAccount(id),
    getContactEmails("brand", id),
    getBrandStockReceipts(id),
    getShippingLocations(true),
    getBrandStockSummary(id),
  ]);
  if (!brand) notFound();
  const readiness = getBrandReadiness(brand);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/brands"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to brands
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit brand
        </h1>
        <p className="mt-2 text-sm text-muted">{brand.name}</p>
      </div>

      {query.portal && <AdminAlert tone="success">{query.portal === "live" ? "Brand portal switched to live. Event selection, billing and tester reporting are now active." : "Brand portal moved back to pre-launch mode."}</AdminAlert>}
      {query.portal_error && (
        <AdminAlert tone="error">
          {query.portal_error === "open_first"
            ? "Open the brand portal from the readiness checklist first."
            : query.portal_error === "not_ready"
              ? "The brand portal account and required readiness items (contact email, logo, description) must be complete before switching to live."
              : query.portal_error === "not_found"
                ? "Brand not found."
                : "Could not change the brand portal stage. Please try again."}
        </AdminAlert>
      )}
      {query.stock_added && <AdminAlert tone="success">Received paddles added for this location. The brand can now select events there.</AdminAlert>}
      {query.stock_deleted && <AdminAlert tone="success">Stock receipt removed.</AdminAlert>}
      {query.error && (
        <AdminAlert tone="error">
          {query.error === "stock_quantity"
            ? "Quantity must be a whole number between 1 and 10,000."
            : query.error === "stock_date"
              ? "Enter a valid received date."
              : query.error === "stock_model"
                ? "Select an existing demo paddle model or enter a new model name."
                : query.error === "stock_in_use"
                  ? "This stock is allocated to an event or otherwise unavailable. Release/cancel the event allocation before removing it."
                  : "Could not save the stock receipt. Check location and fields."}
        </AdminAlert>
      )}

      <BrandForm brand={brand} />

      <div className="max-w-3xl">
        <BrandPortalAccess
          brandId={brand.id}
          stage={brand.portal_stage ?? "draft"}
          readiness={readiness}
          accountEmail={account?.email ?? null}
          contactEmail={brand.contact_email ?? null}
        />
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Paddles received by country hub</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Record demo paddles physically received for this brand at each country hub. Demo paddles must be sent separately for each country. The brand can request events in a country and request an invoice only after at least one receipt exists at that country&apos;s hub. Paid events automatically show the brand and approved products linked to received models.
        </p>
        {shippingLocations.length === 0 ? (
          <AdminAlert tone="warning" className="mt-4">
            No active country hubs configured. Add them in <Link href="/admin/team?tab=hubs" className="font-700 underline">Team & Network → Hubs</Link> first.
          </AdminAlert>
        ) : (
          <form action={addStockReceipt} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <input type="hidden" name="brand_id" value={brand.id} />
            <div className="lg:col-span-2">
              <label className="admin-label" htmlFor="stock-location">Country hub *</label>
              <select id="stock-location" name="location_id" required defaultValue="" className="admin-input">
                <option value="">Select location...</option>
                {shippingLocations.map((location) => (
                  <option key={location.id} value={location.id}>{location.label} ({location.region_code}{location.applies_to_country ? ` / ${location.applies_to_country}` : " default"})</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="admin-label" htmlFor="stock-model">Demo paddle model</label>
              <select id="stock-model" name="demo_paddle_id" defaultValue="" className="admin-input">
                <option value="">— select or add new below —</option>
                {demoPaddles.filter((paddle) => !paddle.revoked_at).map((paddle) => (
                  <option key={paddle.id} value={paddle.id}>{paddle.model_name}</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="admin-label" htmlFor="stock-new-model">Or new model name</label>
              <input id="stock-new-model" name="new_model_name" className="admin-input" placeholder="New model name" />
            </div>
            <div>
              <label className="admin-label" htmlFor="stock-qty">Quantity *</label>
              <input id="stock-qty" name="quantity" type="number" min={1} max={10000} required defaultValue={1} className="admin-input" />
            </div>
            <div>
              <label className="admin-label" htmlFor="stock-date">Received on *</label>
              <input id="stock-date" name="received_on" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="admin-input" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="admin-label" htmlFor="stock-notes">Notes</label>
              <input id="stock-notes" name="notes" className="admin-input" placeholder="Condition, courier, box count..." />
            </div>
            <div className="lg:col-span-1">
              <button type="submit" className="btn btn-primary btn-sm w-full justify-center"><Plus size={15} /> Receive</button>
            </div>
          </form>
        )}

        {stockReceipts.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="py-2 pr-3">Country hub</th><th className="py-2 pr-3">Model</th><th className="py-2 pr-3">Qty</th><th className="py-2 pr-3">Received</th><th className="py-2 pr-3">Notes</th><th className="py-2">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stockReceipts.map((receipt) => (
                  <tr key={receipt.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-600 text-navy">{receipt.location?.label ?? "Location"}</p>
                      <p className="text-xs text-muted">{[receipt.location?.city, receipt.location?.address_country].filter(Boolean).join(", ")}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-navy">{receipt.model_name}</td>
                    <td className="py-2.5 pr-3 font-600 text-navy">{receipt.quantity}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted">{receipt.received_on}<br />{receipt.received_by_email ?? ""}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted">{receipt.notes || "—"}</td>
                    <td className="py-2.5">
                      <form action={deleteStockReceipt}>
                        <input type="hidden" name="id" value={receipt.id} />
                        <input type="hidden" name="brand_id" value={brand.id} />
                        <ConfirmSubmitButton message={`Remove received stock ${receipt.model_name} x${receipt.quantity} at ${receipt.location?.label ?? "location"}?`} ariaLabel="Delete stock receipt" className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-600 text-red-600 hover:bg-red-50">
                          <Trash2 size={13} /> Delete
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="font-display text-lg font-800 uppercase text-navy">Demo paddle models</h3>
          <p className="mt-1 text-xs text-muted">
            Models are created automatically when you record received paddles above. The status shows whether the model is linked to a live product or pending brand submission. Unused models can be removed.
          </p>
          {demoPaddles.length === 0 ? (
            <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-muted">No demo paddle models yet. Receive paddles above to add a model.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {demoPaddles.map((paddle) => (
                <li key={paddle.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-600 text-navy">{paddle.model_name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-wide ${
                      paddle.revoked_at ? "bg-red-100 text-red-700" : paddle.used ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"
                    }`}>
                      {paddle.revoked_at ? "Revoked" : paddle.used ? "Linked / pending" : "Unused"}
                    </span>
                  </div>
                  {!paddle.used && !paddle.revoked_at && (
                    <form action={deleteDemoPaddle}>
                      <input type="hidden" name="brand_id" value={brand.id} />
                      <input type="hidden" name="demo_paddle_id" value={paddle.id} />
                      <ConfirmSubmitButton
                        message={`Remove "${paddle.model_name}" from demo paddle models?`}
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
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <h3 className="font-display text-lg font-800 uppercase text-navy">Stock allocation ledger</h3>
          <p className="mt-1 text-xs text-muted">Received minus event allocations by location and model. Allocated stock is released automatically when an event is cancelled.</p>
          {stockSummary.length === 0 ? (
            <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-muted">No stock movements recorded yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                  <tr><th className="py-2 pr-3">Country hub</th><th className="py-2 pr-3">Model</th><th className="py-2 pr-3 text-right">Received</th><th className="py-2 pr-3 text-right">Allocated</th><th className="py-2 text-right">Available</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stockSummary.map((row) => (
                    <tr key={`${row.locationId}:${row.demoPaddleId ?? "generic"}`}>
                      <td className="py-2 pr-3 text-navy">{shippingLocations.find((location) => location.id === row.locationId)?.label ?? row.locationId}</td>
                      <td className="py-2 pr-3 text-navy">{demoPaddles.find((paddle) => paddle.id === row.demoPaddleId)?.model_name ?? "Generic / legacy stock"}</td>
                      <td className="py-2 pr-3 text-right text-navy">{row.received}</td>
                      <td className="py-2 pr-3 text-right text-amber-800">{row.allocated}</td>
                      <td className="py-2 text-right font-700 text-navy">{row.available}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <ContactEmails messages={emails} composeHref={`/admin/emails/new?contact=brand:${brand.id}`} />
    </div>
  );
}
