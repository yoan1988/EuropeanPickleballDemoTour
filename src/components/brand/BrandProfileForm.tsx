"use client";

import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitBrandProfile } from "@/actions/brand-portal";
import { formatDateTime } from "@/lib/format";
import type { Brand, BrandPortalState, BrandSubmission } from "@/lib/types";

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

export default function BrandProfileForm({
  brand,
  pendingProfile,
  rejectedProfile,
}: {
  brand: Brand;
  pendingProfile?: BrandSubmission | null;
  rejectedProfile?: BrandSubmission | null;
}) {
  const [state, formAction, pending] = useActionState(
    submitBrandProfile,
    initialState,
  );
  const payload = pendingProfile?.payload ?? rejectedProfile?.payload ?? {};
  const description =
    "description" in payload
      ? ((payload.description as string | null) ?? "")
      : (brand.description ?? "");
  const website =
    "website_url" in payload
      ? ((payload.website_url as string | null) ?? "")
      : (brand.website_url ?? "");
  const logoUrl =
    "logo_url" in payload
      ? (payload.logo_url as string | null)
      : (brand.logo_url ?? null);

  return (
    <form action={formAction} className="space-y-6">
      {pendingProfile && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Pending admin review.</strong> Submitted{" "}
          {formatDateTime(pendingProfile.created_at)}. Saving this form updates
          your pending submission.
        </div>
      )}
      {!pendingProfile && rejectedProfile && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Rejected changes loaded.</strong> Your previous submission was rejected
          {rejectedProfile.rejection_reason ? `: ${rejectedProfile.rejection_reason}` : "."} Adjust the fields below and resubmit.
        </div>
      )}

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

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Brand page
        </h2>
        <p className="mt-1 text-sm text-muted">
          Brand name and public visibility are managed by the tour admin.
        </p>
        <div className="mt-5 grid gap-5">
          <div>
            <label className="admin-label" htmlFor="brand-profile-name">
              Brand name
            </label>
            <input
              id="brand-profile-name"
              type="text"
              value={brand.name}
              disabled
              className="admin-input bg-ice text-muted"
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-profile-description">
              Description
            </label>
            <textarea
              id="brand-profile-description"
              name="description"
              rows={5}
              defaultValue={description}
              className="admin-input"
              placeholder="Present your brand, its history and its approach to pickleball."
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
          <div>
            <label className="admin-label" htmlFor="brand-profile-website">
              Website URL
            </label>
            <input
              id="brand-profile-website"
              name="website_url"
              type="url"
              defaultValue={website}
              className="admin-input"
              placeholder="https://brand.com"
            />
            <FieldError errors={state.fieldErrors} name="website_url" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Logo
        </h2>
        {logoUrl && (
          <div className="mt-4">
            <div className="relative flex h-28 w-full max-w-xs items-center justify-center overflow-hidden rounded-xl border border-line bg-ice p-3">
              <Image
                src={logoUrl}
                alt={`${brand.name} logo`}
                width={200}
                height={72}
                className="h-full w-auto max-w-full object-contain"
              />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                name="remove_logo"
                value="yes"
                className="h-4 w-4 accent-[#285fbf]"
              />
              Remove current logo
            </label>
          </div>
        )}
        <div className="mt-4">
          <label className="admin-label" htmlFor="brand-profile-logo">
            {logoUrl ? "Replace logo" : "Upload logo"}
          </label>
          <input
            id="brand-profile-logo"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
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
            <Send size={17} />
          )}
          {pending ? "Submitting…" : "Submit for approval"}
        </button>
        <Link href="/brand-portal" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
