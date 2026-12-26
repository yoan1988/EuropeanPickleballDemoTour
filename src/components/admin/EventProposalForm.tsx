"use client";

import { useActionState, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { submitEventProposal } from "@/actions/event-proposals";
import type { EventFormState, ShippingLocation } from "@/lib/types";
import type { MarketCountry } from "@/lib/event-pricing";
import { formatEuros, pricingTrackForCategory, PRICING_TRACK_LABELS } from "@/lib/pricing";

const initialState: EventFormState = {};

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

export default function EventProposalForm({
  staffEmail,
  countries,
  regions,
  pricingMap,
  shippingLocations = [],
}: {
  staffEmail: string;
  countries: MarketCountry[];
  regions: { regionCode: string; regionName: string }[];
  pricingMap: Record<string, number>;
  shippingLocations?: ShippingLocation[];
}) {
  const [state, formAction, pending] = useActionState(submitEventProposal, initialState);
  const [category, setCategory] = useState("CLUB_DEMO");
  const [region, setRegion] = useState(regions[0]?.regionCode ?? "europe");
  const [country, setCountry] = useState("");
  const track = pricingTrackForCategory(category);
  const previewPrice = pricingMap[`${region}:${track}`] ?? null;
  const normalizedCountry = country.trim().toLowerCase();
  const shippingLocation =
    shippingLocations.find(
      (location) =>
        location.region_code === region &&
        location.applies_to_country &&
        location.applies_to_country.trim().toLowerCase() === normalizedCountry,
    ) ??
    shippingLocations.find(
      (location) => location.region_code === region && !location.applies_to_country,
    ) ??
    null;

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Event details</h2>
            <p className="mt-1 text-sm text-muted">
              Complete all event information for admin review. Approved proposals are published as upcoming events with you as event manager.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-700 uppercase tracking-[0.06em] text-amber-800">
            Pending admin approval
          </span>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-title">Event name *</label>
            <input id="proposal-title" name="title" type="text" required className="admin-input" placeholder="e.g. Demo stop at a club or tournament" />
            <FieldError errors={state.fieldErrors} name="title" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-category">Category *</label>
            <select id="proposal-category" name="category" value={category} onChange={(event) => setCategory(event.target.value)} className="admin-input">
              <option value="CLUB_DEMO">Club Demo</option>
              <option value="OPEN">International Open</option>
              <option value="APP">APP Tour</option>
              <option value="PPA">PPA Tour</option>
            </select>
            <FieldError errors={state.fieldErrors} name="category" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-manager">Event manager</label>
            <input id="proposal-manager" value={staffEmail} readOnly className="admin-input bg-ice" />
            <p className="mt-1 text-xs text-muted">You will be assigned as manager when the proposal is approved.</p>
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-city">City *</label>
            <input id="proposal-city" name="city" type="text" required className="admin-input" />
            <FieldError errors={state.fieldErrors} name="city" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-country">Country *</label>
            <input
              id="proposal-country"
              name="country"
              type="text"
              required
              list="proposal-country-options"
              value={country}
              onChange={(event) => {
                const nextCountry = event.target.value;
                setCountry(nextCountry);
                const matched = countries.find(
                  (item) => item.name.toLowerCase() === nextCountry.trim().toLowerCase(),
                );
                if (matched?.region_code && regions.some((item) => item.regionCode === matched.region_code)) {
                  setRegion(matched.region_code);
                }
              }}
              className="admin-input"
              placeholder="Start typing a country..."
            />
            <datalist id="proposal-country-options">
              {countries.map((item) => <option key={item.code} value={item.name} />)}
            </datalist>
            <FieldError errors={state.fieldErrors} name="country" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-region">Region *</label>
            <select id="proposal-region" name="region" required value={region} onChange={(event) => setRegion(event.target.value)} className="admin-input">
              {regions.map((item) => <option key={item.regionCode} value={item.regionCode}>{item.regionName}</option>)}
            </select>
            <p className="mt-1 text-xs text-muted">Set automatically when the country is in the market list.</p>
            <FieldError errors={state.fieldErrors} name="region" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-venue">Venue or club</label>
            <input id="proposal-venue" name="venue" type="text" className="admin-input" placeholder="Venue or club name" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-budget">Approved direct-expense budget (EUR) *</label>
            <input id="proposal-budget" name="budget" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue="0.00" className="admin-input" />
            <FieldError errors={state.fieldErrors} name="budget_cents" />
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Maximum approved direct event expenses. The event can only be financially cleared when paid brand fees cover this budget. Use 0 if there are no direct event costs.
            </p>
          </div>
          <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 sm:col-span-2">
            <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">Automatic event price</p>
            {previewPrice !== null ? (
              <>
                <p className="mt-1 font-display text-2xl font-800 text-navy">
                  {formatEuros(previewPrice)} · {PRICING_TRACK_LABELS[track]}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Priced from Settings → Event pricing for {regions.find((item) => item.regionCode === region)?.regionName ?? region}. Admin can review this before approving.
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-600 text-amber-800">
                No price is configured for this region and event type yet. Admin must configure it before approval.
              </p>
            )}
          </div>
          <div className="rounded-xl border border-line bg-ice/60 p-4 sm:col-span-2">
            <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">Shipping destination for demo paddles</p>
            {shippingLocation ? (
              <>
                <p className="mt-1 text-sm font-700 text-navy">{shippingLocation.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-navy">
                  {[
                    shippingLocation.recipient_name,
                    shippingLocation.address_line1,
                    shippingLocation.address_line2,
                    [shippingLocation.postal_code, shippingLocation.city, shippingLocation.address_country].filter(Boolean).join(", "),
                    [shippingLocation.phone, shippingLocation.email].filter(Boolean).join(" · "),
                  ].filter(Boolean).join(" · ")}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-600 text-amber-800">
                No shipping location is configured for this region/country yet. Admin must configure it before approval.
              </p>
            )}
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-estimated-players">Estimated players</label>
            <input id="proposal-estimated-players" name="estimated_players" type="number" min={1} max={100000} step={1} className="admin-input" placeholder="e.g. 60" />
            <FieldError errors={state.fieldErrors} name="estimated_players" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-start-date">Start date *</label>
            <input id="proposal-start-date" name="start_date" type="date" required className="admin-input" />
            <FieldError errors={state.fieldErrors} name="start_date" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-end-date">End date (optional)</label>
            <input id="proposal-end-date" name="end_date" type="date" className="admin-input" />
            <FieldError errors={state.fieldErrors} name="end_date" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-description">Description</label>
            <textarea id="proposal-description" name="description" rows={4} maxLength={4000} className="admin-input" placeholder="Event context, audience, club or tournament details..." />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-external-url">Event information link (optional)</label>
            <input id="proposal-external-url" name="external_url" type="url" className="admin-input" placeholder="https://…" />
            <FieldError errors={state.fieldErrors} name="external_url" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Event image</h2>
        <p className="mt-1 text-sm text-muted">JPG, PNG, WebP, GIF or SVG — max 5 MB. Optional.</p>
        <div className="mt-4">
          <label className="admin-label" htmlFor="proposal-image">Upload image</label>
          <input
            id="proposal-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy-700"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          {pending ? "Submitting…" : "Submit event proposal"}
        </button>
      </div>
    </form>
  );
}
