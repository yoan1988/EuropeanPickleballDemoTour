"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Save } from "lucide-react";
import { saveEvent } from "@/actions/admin-events";
import type { EventFormState, EventWithBrands, ShippingLocation } from "@/lib/types";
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

export default function EventForm({
  event,
  countries,
  regions,
  pricingMap,
  staffList = [],
  shippingLocations = [],
}: {
  event?: EventWithBrands | null;
  countries: MarketCountry[];
  regions: { regionCode: string; regionName: string }[];
  pricingMap: Record<string, number>;
  staffList?: { id: string; email: string; active: boolean }[];
  shippingLocations?: ShippingLocation[];
}) {
  const [state, formAction, pending] = useActionState(
    saveEvent,
    initialState,
  );
  const [category, setCategory] = useState(event?.category ?? "CLUB_DEMO");
  const [region, setRegion] = useState(event?.region ?? regions[0]?.regionCode ?? "europe");
  const [country, setCountry] = useState(event?.country ?? "");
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
      {event?.id && <input type="hidden" name="id" value={event.id} />}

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
          Event details
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="event-title">
              Event name *
            </label>
            <input
              id="event-title"
              name="title"
              type="text"
              required
              defaultValue={event?.title ?? ""}
              className="admin-input"
              placeholder="e.g. Demo stop at a club or tournament"
            />
            <FieldError errors={state.fieldErrors} name="title" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-category">
              Category *
            </label>
            <select
              id="event-category"
              name="category"
              value={category}
              onChange={(changeEvent) => setCategory(changeEvent.target.value as typeof category)}
              className="admin-input"
            >
              <option value="CLUB_DEMO">Club Demo</option>
              <option value="OPEN">International Open</option>
              <option value="APP">APP Tour</option>
              <option value="PPA">PPA Tour</option>
            </select>
            <FieldError errors={state.fieldErrors} name="category" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-status">
              Status *
            </label>
            <select
              id="event-status"
              name="status"
              defaultValue={event?.status ?? "upcoming"}
              className="admin-input"
            >
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              {event?.status === "cancelled" && <option value="cancelled">Cancelled</option>}
            </select>
            <FieldError errors={state.fieldErrors} name="status" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-city">
              City *
            </label>
            <input
              id="event-city"
              name="city"
              type="text"
              required
              defaultValue={event?.city ?? ""}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="city" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-country">
              Country *
            </label>
            <input
              id="event-country"
              name="country"
              type="text"
              required
              list="event-country-options"
              value={country}
              onChange={(changeEvent) => {
                const nextCountry = changeEvent.target.value;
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
            <datalist id="event-country-options">
              {countries.map((item) => (
                <option key={item.code} value={item.name} />
              ))}
            </datalist>
            <FieldError errors={state.fieldErrors} name="country" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-region">
              Region *
            </label>
            <select
              id="event-region"
              name="region"
              required
              value={region}
              onChange={(changeEvent) => setRegion(changeEvent.target.value)}
              className="admin-input"
            >
              {regions.map((item) => (
                <option key={item.regionCode} value={item.regionCode}>
                  {item.regionName}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">Set automatically when the country is in the market list.</p>
            <FieldError errors={state.fieldErrors} name="region" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-manager">Event manager (admin staff)</label>
            <select id="event-manager" name="manager_staff_id" defaultValue={event?.manager_staff_id ?? ""} className="admin-input">
              <option value="">Unassigned (admin only)</option>
              {staffList.filter((member) => member.active || member.id === event?.manager_staff_id).map((member) => (
                <option key={member.id} value={member.id}>{member.email}</option>
              ))}
            </select>
            <FieldError errors={state.fieldErrors} name="manager_staff_id" />
            <p className="mt-1 text-xs text-muted">This staff member can add and manage event expenses and receipts in Accounting.</p>
          </div>

          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="event-budget">Approved direct-expense budget (EUR) *</label>
            <input
              id="event-budget"
              name="budget"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              defaultValue={event?.budget_cents ? (event.budget_cents / 100).toFixed(2) : "0.00"}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="budget_cents" />
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Maximum approved direct event expenses. The event can only be financially cleared when paid brand fees cover this budget; direct expenses can never exceed the budget or paid revenue. Use 0 if there are no direct event costs.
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
                  Priced from Settings → Event pricing for {regions.find((item) => item.regionCode === region)?.regionName ?? region}. This price is stored on the event when saved. Existing invoices keep their issued amount.
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-600 text-amber-800">
                No price is configured for this region and event type. Set it in Settings → Event pricing before saving.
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
                {shippingLocation.instructions && <p className="mt-1 text-xs text-muted">{shippingLocation.instructions}</p>}
                <p className="mt-1 text-xs text-muted">Resolved automatically from region/country. Brands see this address in the brand portal.</p>
              </>
            ) : (
              <p className="mt-1 text-sm font-600 text-amber-800">
                No shipping location configured for this region/country. Add it in Settings → Shipping locations before saving.
              </p>
            )}
          </div>

          <div>
            <label className="admin-label" htmlFor="event-estimated-players">
              Estimated players
            </label>
            <input
              id="event-estimated-players"
              name="estimated_players"
              type="number"
              min={1}
              max={100000}
              step={1}
              defaultValue={event?.estimated_players ?? ""}
              className="admin-input"
              placeholder="e.g. 60"
            />
            <FieldError errors={state.fieldErrors} name="estimated_players" />
            <p className="mt-1 text-xs text-muted">Shown to brands in the brand portal and to admin. Not shown on the public home schedule.</p>
          </div>

          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="event-venue">
              Venue or club
            </label>
            <input
              id="event-venue"
              name="venue"
              type="text"
              defaultValue={event?.venue ?? ""}
              className="admin-input"
              placeholder="Venue or club name"
            />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-start-date">
              Start date *
            </label>
            <input
              id="event-start-date"
              name="start_date"
              type="date"
              required
              defaultValue={event?.start_date ?? ""}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="start_date" />
          </div>

          <div>
            <label className="admin-label" htmlFor="event-end-date">
              End date (optional)
            </label>
            <input
              id="event-end-date"
              name="end_date"
              type="date"
              defaultValue={event?.end_date ?? ""}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="end_date" />
          </div>

          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="event-description">
              Description
            </label>
            <textarea
              id="event-description"
              name="description"
              rows={4}
              defaultValue={event?.description ?? ""}
              className="admin-input"
              placeholder="Optional event description"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="event-external-url">
              Event information link (optional)
            </label>
            <input
              id="event-external-url"
              name="external_url"
              type="url"
              defaultValue={event?.external_url ?? ""}
              className="admin-input"
              placeholder="https://…"
            />
            <FieldError errors={state.fieldErrors} name="external_url" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Participating brands &amp; demo paddle collection
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Added automatically. Participating brands and their received demo paddles appear on this event only after the brand&apos;s payment is confirmed. No manual selection is required.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Event image
        </h2>
        <p className="mt-1 text-sm text-muted">
          JPG, PNG, WebP, GIF or SVG-max 5 MB. Leave empty to use the
          placeholder image.
        </p>

        {event?.image_url && (
          <div className="mt-4">
            <div className="relative h-40 w-full max-w-sm overflow-hidden rounded-xl bg-mist">
              <Image
                src={event.image_url}
                alt="Current event image"
                fill
                sizes="384px"
                className="object-cover"
              />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                name="remove_image"
                value="yes"
                className="h-4 w-4 accent-[#285fbf]"
              />
              Remove current image
            </label>
          </div>
        )}

        <div className="mt-4">
          <label className="admin-label" htmlFor="event-image">
            {event?.image_url ? "Replace image" : "Upload image"}
          </label>
          <input
            id="event-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy-700"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          {pending ? "Saving…" : event ? "Save changes" : "Create event"}
        </button>
        <Link href="/admin/events" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
