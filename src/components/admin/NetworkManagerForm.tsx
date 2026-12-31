"use client";

import { useActionState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Loader2, Save, TriangleAlert } from "lucide-react";
import { saveNetworkManager } from "@/actions/admin-network";
import type { NetworkManager, NetworkManagerFormState } from "@/lib/types";

const initialState: NetworkManagerFormState = {};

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

export default function NetworkManagerForm({
  manager,
  countryOptions,
}: {
  manager?: NetworkManager | null;
  countryOptions: { code: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(saveNetworkManager, initialState);

  if (state.success && state.managerId) {
    return (
      <div className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-700" />
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">
              Country manager saved
            </h2>
            <p className="mt-1 text-sm text-emerald-900">
              Public network data has been refreshed. Published profiles appear immediately.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/network?manager=${state.managerId}`} className="btn btn-primary btn-sm">
            Continue editing
          </Link>
          <Link href="/admin/network" className="btn btn-secondary btn-sm">
            Back to network
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {manager?.id && <input type="hidden" name="id" value={manager.id} />}

      {state.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          <TriangleAlert size={17} className="mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Profile</h2>
        <p className="mt-1 text-sm text-muted">
          Keep it short: name, country, photo, role (Country Manager) and a 2–3 sentence bio.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="network-full-name">Full name *</label>
            <input
              id="network-full-name"
              name="full_name"
              type="text"
              required
              maxLength={160}
              defaultValue={manager?.full_name ?? ""}
              className="admin-input"
              placeholder="e.g. Marie Dupont"
            />
            <FieldError errors={state.fieldErrors} name="full_name" />
          </div>
          <div>
            <label className="admin-label" htmlFor="network-country-code">Country (ISO 2-letter code) *</label>
            <input
              id="network-country-code"
              name="country_code"
              type="text"
              required
              maxLength={2}
              list="network-manager-country-options"
              defaultValue={manager?.country_code ?? ""}
              className="admin-input uppercase"
              placeholder="FR"
              autoComplete="off"
            />
            <datalist id="network-manager-country-options">
              {countryOptions.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </datalist>
            <p className="mt-1 text-xs text-muted">Use ISO 3166-1 alpha-2 (FR, GB, US, ES…). Country name is localized automatically.</p>
            <FieldError errors={state.fieldErrors} name="country_code" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="network-bio">Short bio *</label>
            <textarea
              id="network-bio"
              name="bio"
              rows={4}
              required
              maxLength={320}
              defaultValue={manager?.bio ?? ""}
              className="admin-input"
              placeholder="2–3 sentences about their pickleball background and local experience."
            />
            <p className="mt-1 text-xs text-muted">10–320 characters. Written in English; translations can be added later via content translations.</p>
            <FieldError errors={state.fieldErrors} name="bio" />
          </div>
          <div>
            <label className="admin-label" htmlFor="network-status">Status</label>
            <select id="network-status" name="status" defaultValue={manager?.status ?? "draft"} className="admin-input">
              <option value="draft">Draft — not public</option>
              <option value="published">Published — visible publicly</option>
              <option value="archived">Archived — hidden</option>
            </select>
            <p className="mt-1 text-xs text-muted">Publishing requires a photo and confirmed consent.</p>
          </div>
          <div>
            <label className="admin-label" htmlFor="network-order">Display order</label>
            <input
              id="network-order"
              name="display_order"
              type="number"
              step={1}
              defaultValue={manager?.display_order ?? 0}
              className="admin-input"
            />
            <p className="mt-1 text-xs text-muted">Lower numbers appear first in the country list.</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-500 text-navy">
            <input
              type="checkbox"
              name="is_featured"
              defaultChecked={manager?.is_featured ?? false}
              className="h-4 w-4 accent-[#52b1e8]"
            />
            Feature this manager first
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Profile photo</h2>
        <p className="mt-1 text-sm text-muted">
          JPG, PNG, WebP or GIF, max 5 MB. Prefer a 4:5 portrait photo. Required before publishing.
        </p>
        {manager?.photo_url && (
          <div className="mt-4">
            <div className="relative aspect-[4/5] w-40 overflow-hidden rounded-2xl border border-line bg-ice">
              <Image
                src={manager.photo_url}
                alt={`${manager.full_name} profile photo`}
                fill
                sizes="160px"
                className="object-cover"
              />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input type="checkbox" name="remove_photo" value="yes" className="h-4 w-4 accent-[#52b1e8]" />
              Remove current photo
            </label>
          </div>
        )}
        <div className="mt-4">
          <label className="admin-label" htmlFor="network-photo">
            {manager?.photo_url ? "Replace photo" : "Upload photo"}
          </label>
          <input
            id="network-photo"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy"
          />
          <FieldError errors={state.fieldErrors} name="photo" />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Publishing consent</h2>
        <p className="mt-1 text-sm text-muted">
          The manager must agree in writing that their name, photo and short bio may be published on the website.
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-500 text-navy">
          <input
            type="checkbox"
            name="consent_confirmed"
            defaultChecked={Boolean(manager?.consent_confirmed_at)}
            className="mt-0.5 h-4 w-4 accent-[#52b1e8]"
          />
          <span>
            I confirm the manager has given written consent to publish their profile publicly.
            {manager?.consent_confirmed_at && (
              <span className="mt-1 block text-xs font-400 text-muted">
                Consent recorded {new Date(manager.consent_confirmed_at).toLocaleDateString("en-GB")}.
              </span>
            )}
          </span>
        </label>
        <FieldError errors={state.fieldErrors} name="consent_confirmed" />
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {pending ? "Saving…" : manager ? "Save changes" : "Save country manager"}
        </button>
        <Link href="/admin/network" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
