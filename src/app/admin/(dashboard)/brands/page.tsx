import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  deleteBrand,
  moveBrand,
  toggleBrandVisibility,
} from "@/actions/admin-brands";
import { getAdminBrands, getBrandConversionStats } from "@/lib/data";
import { brandPortalStageLabel } from "@/lib/brand-onboarding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Brands",
  robots: { index: false, follow: false },
};

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [brands, conversion] = await Promise.all([
    getAdminBrands(),
    getBrandConversionStats(),
  ]);
  const draftCount = brands.filter((brand) => (brand.portal_stage ?? "draft") === "draft").length;
  const portalsOpenCount = brands.length - draftCount;
  const liveCount = brands.filter((brand) => brand.portal_stage === "live").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">
            Partners
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Brands
          </h1>
          <p className="mt-2 text-sm text-muted">
            Manage participating paddle brands, their logos and visibility on
            the public website.
          </p>
        </div>
        <Link href="/admin/brands/new" className="btn btn-primary btn-sm">
          <Plus size={16} />
          Add brand
        </Link>
      </div>

      <AdminTabs
        ariaLabel="Brands workspace"
        tabs={[
          { href: "/admin/brands", label: "Brands", active: true },
          { href: "/admin/paddles", label: "Paddles" },
          { href: "/admin/approvals", label: "Approvals" },
        ]}
      />

      {params.saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Brand saved.
        </div>
      )}
      {params.deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Brand deleted.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error === "logo"
            ? "A logo is required before this brand can be shown on the website."
            : params.error === "in_use"
              ? "This brand has invoices, refunds, stock receipts or pending submissions and cannot be deleted."
              : params.error === "delete"
                ? "Could not delete this brand. Check linked records and try again."
              : "Could not update brand visibility. Please try again."}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Brand requests</p>
          <p className="mt-1 font-display text-3xl font-800 text-navy">{conversion.requests}</p>
          <p className="mt-1 text-xs text-muted">Website brand page requests</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Draft brands</p>
          <p className="mt-1 font-display text-3xl font-800 text-navy">{draftCount}</p>
          <p className="mt-1 text-xs text-muted">Preparing logo, page and portal</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Portals open</p>
          <p className="mt-1 font-display text-3xl font-800 text-navy">{portalsOpenCount}</p>
          <p className="mt-1 text-xs text-muted">{liveCount} live · {portalsOpenCount - liveCount} pre-launch</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Request conversion</p>
          <p className="mt-1 font-display text-3xl font-800 text-navy">{conversion.conversionRate}%</p>
          <p className="mt-1 text-xs text-muted">{conversion.converted} request(s) turned into a brand</p>
        </div>
      </div>

      {brands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            No brands yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add participating brands and upload their logos. You can hide a
            brand at any time without deleting it.
          </p>
          <Link href="/admin/brands/new" className="btn btn-primary btn-sm mt-5">
            <Plus size={16} />
            Add brand
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {brands.map((brand, index) => (
            <article
              key={brand.id}
              className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-[150px] shrink-0 items-center justify-center bg-white">
                  {brand.logo_url ? (
                    <Image
                      src={brand.logo_url}
                      alt={`${brand.name} logo`}
                      width={150}
                      height={56}
                      className="h-12 w-auto max-w-[150px] object-contain"
                    />
                  ) : (
                    <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                      Coming soon
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-800 uppercase text-navy">
                      {brand.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${
                        brand.visible
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-ice text-muted"
                      }`}
                    >
                      {brand.visible ? "Visible" : "Hidden"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${
                        (brand.portal_stage ?? "draft") === "live"
                          ? "bg-emerald-100 text-emerald-700"
                          : (brand.portal_stage ?? "draft") === "prelaunch"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-ice text-muted"
                      }`}
                    >
                      Portal: {brandPortalStageLabel(brand.portal_stage)}
                    </span>
                    {!brand.logo_url && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-amber-800">
                        Logo required
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted">
                    {brand.website_url ?? "No website configured"}{brand.contact_email ? ` · Portal: ${brand.contact_email}` : " · No portal email"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <form action={moveBrand}>
                    <input type="hidden" name="id" value={brand.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={index === 0}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy transition-colors hover:bg-ice disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label={`Move ${brand.name} up`}
                      title="Move up"
                    >
                      <ArrowUp size={17} />
                    </button>
                  </form>
                  <form action={moveBrand}>
                    <input type="hidden" name="id" value={brand.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === brands.length - 1}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy transition-colors hover:bg-ice disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label={`Move ${brand.name} down`}
                      title="Move down"
                    >
                      <ArrowDown size={17} />
                    </button>
                  </form>
                  <form action={toggleBrandVisibility}>
                    <input type="hidden" name="id" value={brand.id} />
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-600 text-navy transition-colors hover:bg-ice"
                      title={brand.visible ? "Hide from website" : "Show on website"}
                    >
                      {brand.visible ? <EyeOff size={16} /> : <Eye size={16} />}
                      {brand.visible ? "Hide" : "Show"}
                    </button>
                  </form>
                  <Link
                    href={`/admin/brands/${brand.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy"
                  >
                    <Pencil size={15} />
                    Edit
                  </Link>
                  <form action={deleteBrand}>
                    <input type="hidden" name="id" value={brand.id} />
                    <ConfirmSubmitButton
                      message={`Delete “${brand.name}”? This also removes it from linked events.`}
                      ariaLabel={`Delete ${brand.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 size={17} />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
