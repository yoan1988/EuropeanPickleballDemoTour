"use client";

import { useActionState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Save } from "lucide-react";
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
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-500 text-navy">
              <input
                type="checkbox"
                name="visible"
                defaultChecked={brand ? brand.visible : true}
                className="h-4 w-4 accent-[#2351a4]"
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
          Upload a logo (JPG, PNG, WebP, GIF or SVG — max 5 MB). A logo is
          required for the brand to appear on the website; otherwise “Coming
          soon” is shown.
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
                className="h-4 w-4 accent-[#2351a4]"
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
