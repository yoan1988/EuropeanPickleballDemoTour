"use client";

import { useActionState } from "react";
import Image from "next/image";
import { CheckCircle2, Circle, Loader2, Save, TriangleAlert } from "lucide-react";
import { saveStaffPublicProfile } from "@/actions/admin-team";
import type { StaffPublicProfile, StaffPublicProfileFormState } from "@/lib/types";

const initial: StaffPublicProfileFormState = {};

function Checklist({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-start gap-2 text-xs leading-relaxed text-navy">
      {done ? (
        <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" />
      ) : (
        <Circle size={15} className="mt-0.5 shrink-0 text-amber-500" />
      )}
      <span>{label}</span>
    </li>
  );
}

export default function StaffPublicProfileForm({
  staffId,
  staffEmail,
  profile,
  active,
  coveredCountries,
  missingHubCountries,
  overlapCountries,
  publishedManagerCount,
  threshold,
}: {
  staffId: string;
  staffEmail: string;
  profile: StaffPublicProfile | null;
  active: boolean;
  coveredCountries: string[];
  missingHubCountries: string[];
  overlapCountries: string[];
  publishedManagerCount: number;
  threshold: number;
}) {
  const [state, action, pending] = useActionState(saveStaffPublicProfile, initial);
  const hasPhoto = Boolean(profile?.photo_url);
  const bioLength = profile?.bio?.length ?? 0;

  return (
    <section id="public-profile" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-800 uppercase text-navy">Public network profile</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            When published, this staff member appears on the public network map for the countries derived from their access scope. {threshold === 1 ? "The map is visible as soon as at least one profile is published" : `Map appears at ${threshold} published profiles`} ({publishedManagerCount} currently published).
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] ${profile?.is_published ? "bg-emerald-100 text-emerald-700" : "bg-ice text-muted"}`}>
          {profile?.is_published ? "Published" : "Not published"}
        </span>
      </div>

      {state.success && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} /> {state.message ?? "Public profile saved."}
        </div>
      )}
      {state.error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          <TriangleAlert size={17} className="mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-line bg-ice/40 p-4 lg:col-span-4">
          <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">Publishing checklist</p>
          <ul className="mt-3 space-y-2">
            <Checklist done={active} label={active ? "Staff account is active" : "Activate the staff account"} />
            <Checklist done={coveredCountries.length > 0} label={coveredCountries.length > 0 ? `Scope covers ${coveredCountries.length} countries: ${coveredCountries.slice(0, 5).join(", ")}${coveredCountries.length > 5 ? "…" : ""}` : "Select at least one region or country in Access & scope"} />
            <Checklist done={missingHubCountries.length === 0} label={missingHubCountries.length === 0 ? "Active country receiving hub covers every country" : `Missing country hub for: ${missingHubCountries.slice(0, 4).join(", ")}${missingHubCountries.length > 4 ? "…" : ""}`} />
            <Checklist done={overlapCountries.length === 0} label={overlapCountries.length === 0 ? "No overlap with another published manager" : `Coverage overlaps: ${overlapCountries.slice(0, 4).join(", ")}${overlapCountries.length > 4 ? "…" : ""}`} />
            <Checklist done={hasPhoto} label="Profile photo uploaded" />
            <Checklist done={Boolean(profile?.consent_confirmed_at)} label="Written consent recorded" />
          </ul>
          {coveredCountries.length > 0 && missingHubCountries.length === 0 && overlapCountries.length === 0 && (
            <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-navy">
              Ready to publish for <strong>{coveredCountries.length} countries</strong>. A regional manager profile is shown for each covered country on the map.
            </p>
          )}
        </div>

        <form action={action} className="space-y-5 lg:col-span-8">
          <input type="hidden" name="staff_id" value={staffId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="public-name">Public name *</label>
              <input
                id="public-name"
                name="public_name"
                required
                maxLength={160}
                defaultValue={profile?.public_name ?? ""}
                className="admin-input"
                placeholder={staffEmail.split("@")[0]}
              />
              <p className="mt-1 text-xs text-muted">Name shown on the public profile card.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="admin-label" htmlFor="public-order">Order</label>
                <input id="public-order" name="display_order" type="number" step={1} defaultValue={profile?.display_order ?? 0} className="admin-input" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-600 text-navy">
                  <input type="checkbox" name="is_featured" defaultChecked={profile?.is_featured ?? false} className="h-4 w-4 accent-[#52b1e8]" />
                  Featured
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="admin-label" htmlFor="public-bio">Short bio *</label>
            <textarea
              id="public-bio"
              name="bio"
              rows={3}
              required
              maxLength={320}
              defaultValue={profile?.bio ?? ""}
              className="admin-input"
              placeholder="2–3 sentences about their pickleball background, local experience and responsibilities."
            />
            <p className="mt-1 text-xs text-muted">10–320 characters. Written in English; optional translations can be managed in Translations. Current stored length: {bioLength}.</p>
          </div>

          <div>
            <label className="admin-label" htmlFor="public-photo">{hasPhoto ? "Replace profile photo" : "Profile photo *"}</label>
            {profile?.photo_url && (
              <div className="mb-3 flex items-center gap-3">
                <div className="relative h-24 w-20 overflow-hidden rounded-xl border border-line bg-ice">
                  <Image src={profile.photo_url} alt={`${profile.public_name} profile photo`} fill sizes="80px" className="object-cover" />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-navy">
                  <input type="checkbox" name="remove_photo" value="yes" className="h-4 w-4 accent-[#52b1e8]" />
                  Remove current photo
                </label>
              </div>
            )}
            <input id="public-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy" />
            <p className="mt-1 text-xs text-muted">JPG, PNG, WebP or GIF, max 5 MB. Prefer a 4:5 portrait photo.</p>
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-white p-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm font-600 text-navy">
              <input type="checkbox" name="consent_confirmed" defaultChecked={Boolean(profile?.consent_confirmed_at)} className="mt-0.5 h-4 w-4 accent-[#52b1e8]" />
              <span>
                The manager has given written consent to publish their name, photo and short bio.
                {profile?.consent_confirmed_at && (
                  <span className="mt-1 block text-xs font-400 text-muted">Consent recorded {new Date(profile.consent_confirmed_at).toLocaleDateString("en-GB")}.</span>
                )}
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 border-t border-line pt-3 text-sm font-600 text-navy">
              <input type="checkbox" name="is_published" defaultChecked={profile?.is_published ?? false} className="mt-0.5 h-4 w-4 accent-[#52b1e8]" />
              <span>
                Publish this profile on the public network map
                <span className="mt-1 block text-xs font-400 text-muted">The map requires {threshold} published profile{threshold === 1 ? "" : "s"}. Unpublishing hides the manager immediately.</span>
              </span>
            </label>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {pending ? "Saving…" : "Save public profile"}
          </button>
        </form>
      </div>
    </section>
  );
}
