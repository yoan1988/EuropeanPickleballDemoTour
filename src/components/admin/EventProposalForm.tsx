"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Loader2, Send } from "lucide-react";
import { submitEventProposal } from "@/actions/event-proposals";
import type { EventFormState } from "@/lib/types";
import type { MarketCountry } from "@/lib/event-pricing";
import type { EventProposalRow } from "@/lib/event-proposals";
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
  defaultRegion,
  defaultCountry,
  pricingMap,
  proposal,
  action = submitEventProposal,
}: {
  staffEmail: string;
  countries: MarketCountry[];
  regions: { regionCode: string; regionName: string }[];
  defaultRegion?: string;
  defaultCountry?: string;
  pricingMap: Record<string, number>;
  proposal?: EventProposalRow | null;
  action?: typeof submitEventProposal;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [category, setCategory] = useState(proposal?.category ?? "CLUB_DEMO");
  const [region, setRegion] = useState(
    proposal?.region || defaultRegion || regions[0]?.regionCode || "europe",
  );
  const [country, setCountry] = useState(
    proposal?.country || defaultCountry || countries[0]?.name || "",
  );
  const selectableCountries = countries.filter((item) => item.region_code === region);
  const changeRegion = (nextRegion: string) => {
    setRegion(nextRegion);
    const nextCountry = countries.find((item) => item.region_code === nextRegion);
    if (!countries.some((item) => item.region_code === nextRegion && item.name === country)) {
      setCountry(nextCountry?.name ?? "");
    }
  };
  const track = pricingTrackForCategory(category);
  const previewPrice = pricingMap[`${region}:${track}`] ?? null;

  return (
    <form action={formAction} className="space-y-6">
      {proposal?.id && <input type="hidden" name="proposal_id" value={proposal.id} />}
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
            <input id="proposal-title" name="title" type="text" required defaultValue={proposal?.title ?? ""} className="admin-input" placeholder="e.g. Demo stop at a club or tournament" />
            <FieldError errors={state.fieldErrors} name="title" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-category">Category *</label>
            <select id="proposal-category" name="category" value={category} onChange={(event) => setCategory(event.target.value as "TOURNAMENT" | "CLUB_DEMO")} className="admin-input">
              <option value="TOURNAMENT">Tournament</option>
              <option value="CLUB_DEMO">Club Demo</option>
            </select>
            <FieldError errors={state.fieldErrors} name="category" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-manager">Event manager (locked)</label>
            <input
              id="proposal-manager"
              value={staffEmail}
              readOnly
              aria-readonly="true"
              tabIndex={-1}
              className="admin-input cursor-not-allowed bg-ice text-navy opacity-100"
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-city">City *</label>
            <input id="proposal-city" name="city" type="text" required defaultValue={proposal?.city ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="city" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-country">Country *</label>
            <select
              id="proposal-country"
              name="country"
              required
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="admin-input"
            >
              {selectableCountries.length === 0 && (
                <option value="">No allowed country for this region</option>
              )}
              {selectableCountries.map((item) => (
                <option key={item.code} value={item.name}>{item.name}</option>
              ))}
            </select>
            <FieldError errors={state.fieldErrors} name="country" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-region">Region *</label>
            <select id="proposal-region" name="region" required value={region} onChange={(event) => changeRegion(event.target.value)} className="admin-input">
              {regions.map((item) => <option key={item.regionCode} value={item.regionCode}>{item.regionName}</option>)}
            </select>
            <FieldError errors={state.fieldErrors} name="region" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-venue">Venue or club</label>
            <input id="proposal-venue" name="venue" type="text" defaultValue={proposal?.venue ?? ""} className="admin-input" placeholder="Venue or club name" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-budget">Approved direct-expense budget (EUR) *</label>
            <input id="proposal-budget" name="budget" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue={proposal ? (proposal.budget_cents / 100).toFixed(2) : "0.00"} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="budget_cents" />
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Maximum approved direct event expenses. The event can only be financially cleared when paid brand fees cover this budget. Use 0 if there are no direct event costs.
            </p>
          </div>
          <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 sm:col-span-2">
            <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">Automatic event price</p>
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
              <p className="mt-1 text-sm text-muted">
                Pricing will be confirmed by admin during review before approval.
              </p>
            )}
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-estimated-players">Estimated players</label>
            <input id="proposal-estimated-players" name="estimated_players" type="number" min={1} max={100000} step={1} defaultValue={proposal?.estimated_players ?? ""} className="admin-input" placeholder="e.g. 60" />
            <FieldError errors={state.fieldErrors} name="estimated_players" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-start-date">Start date *</label>
            <input id="proposal-start-date" name="start_date" type="date" required defaultValue={proposal?.start_date ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="start_date" />
          </div>
          <div>
            <label className="admin-label" htmlFor="proposal-end-date">End date (optional)</label>
            <input id="proposal-end-date" name="end_date" type="date" defaultValue={proposal?.end_date ?? ""} className="admin-input" />
            <FieldError errors={state.fieldErrors} name="end_date" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-description">Description</label>
            <textarea id="proposal-description" name="description" rows={4} maxLength={4000} defaultValue={proposal?.description ?? ""} className="admin-input" placeholder="Event context, audience, club or tournament details..." />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="proposal-external-url">Event information link (optional)</label>
            <input id="proposal-external-url" name="external_url" type="url" defaultValue={proposal?.external_url ?? ""} className="admin-input" placeholder="https://…" />
            <FieldError errors={state.fieldErrors} name="external_url" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Event image</h2>
        <p className="mt-1 text-sm text-muted">JPG, PNG, WebP or GIF — max 5 MB. Optional.</p>
        {proposal?.image_url && (
          <div className="mt-4">
            <div className="relative h-40 w-full max-w-sm overflow-hidden rounded-xl bg-mist">
              <Image src={proposal.image_url} alt="Current proposal image" fill sizes="384px" className="object-cover" />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input type="checkbox" name="remove_image" value="yes" className="h-4 w-4 accent-[#52b1e8]" />
              Remove current image
            </label>
          </div>
        )}
        <div className="mt-4">
          <label className="admin-label" htmlFor="proposal-image">{proposal?.image_url ? "Replace image" : "Upload image"}</label>
          <input
            id="proposal-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy-700"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending || countries.length === 0 || regions.length === 0}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          {pending ? "Saving…" : proposal ? "Save proposal changes" : "Submit event proposal"}
        </button>
      </div>
    </form>
  );
}
