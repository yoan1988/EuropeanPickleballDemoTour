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

export default function BrandForm({ brand }: { brand?: Brand | null }) {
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
              The brand is registered and its private portal is ready.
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
                  className="break-all font-600 text-brand underline"
                >
                  {state.portal.link}
                </a>
              </p>
              {state.portal.password && (
                <p>
                  <span className="font-600 text-muted">
                    Temporary password (shown once):
                  </span>{" "}
                  <code className="rounded bg-ice px-2 py-1 font-mono text-xs font-700 text-navy">
                    {state.portal.password}
                  </code>
                </p>
              )}
              <p className="text-xs text-muted">
                {state.portal.emailSent
                  ? "The login details and access link were emailed to the brand."
                  : "Email sending is not configured (RESEND_API_KEY missing). Share these credentials securely with the brand."}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/brands/${state.brandId}`} className="btn btn-primary btn-sm">
            Manage brand
          </Link>
          {state.slug && (
            <Link
              href={`/brands/${state.slug}`}
              target="_blank"
              className="btn btn-secondary btn-sm"
            >
              View public page
            </Link>
          )}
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
              defaultValue={brand?.name ?? ""}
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
              defaultValue={brand?.contact_email ?? ""}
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
              defaultValue={brand?.website_url ?? ""}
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
                defaultChecked={brand ? brand.visible : true}
                className="h-4 w-4 accent-[#2353a2]"
              />
              Show this brand on the public website
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Brand logo
        </h2>
        <p className="mt-1 text-sm text-muted">
          Upload a logo (JPG, PNG, WebP, GIF or SVG - max 5 MB). A logo is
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
                className="h-4 w-4 accent-[#2353a2]"
              />
              Remove current logo
            </label>
          </div>
        )}

        <div className="mt-4">
          <label className="admin-label" htmlFor="brand-logo">
            {brand?.logo_url ? "Replace logo" : "Upload logo *"}
          </label>
          <input
            id="brand-logo"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy-700"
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
          {pending ? "Saving…" : brand ? "Save changes" : "Create brand"}
        </button>
        <Link href="/admin/brands" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
