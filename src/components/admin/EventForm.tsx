"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Save } from "lucide-react";
import { saveEvent } from "@/actions/admin-events";
import type {
  Brand,
  EventFormState,
  EventWithBrands,
  ProductFormOption,
} from "@/lib/types";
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
  brands,
  products = [],
  event,
  countries,
  regions,
  pricingMap,
  staffList = [],
}: {
  brands: Brand[];
  products?: ProductFormOption[];
  event?: EventWithBrands | null;
  countries: MarketCountry[];
  regions: { regionCode: string; regionName: string }[];
  pricingMap: Record<string, number>;
  staffList?: { id: string; email: string; active: boolean }[];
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
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>(
    event?.brands.map((brand) => brand.id) ?? [],
  );
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    event?.demoProducts.map((product) => product.id) ?? [],
  );
  const selectedProducts = products.filter((product) =>
    selectedBrandIds.includes(product.brand_id),
  );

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
          Participating brands
        </h2>
        <p className="mt-1 text-sm text-muted">
          Select the paddle brands present at this event.
        </p>
        {brands.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No brands yet. Add brands first in the Brands section.
          </p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((brand) => (
              <label
                key={brand.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm font-500 text-navy transition-colors hover:bg-ice"
              >
                <input
                  type="checkbox"
                  name="brand_ids"
                  value={brand.id}
                  checked={selectedBrandIds.includes(brand.id)}
                  onChange={(changeEvent) => {
                    const checked = changeEvent.target.checked;
                    setSelectedBrandIds((prev) =>
                      checked
                        ? [...prev, brand.id]
                        : prev.filter((item) => item !== brand.id),
                    );
                    if (!checked) {
                      const brandProductIds = new Set(
                        products
                          .filter((product) => product.brand_id === brand.id)
                          .map((product) => product.id),
                      );
                      setSelectedProductIds((prev) =>
                        prev.filter((id) => !brandProductIds.has(id)),
                      );
                    }
                  }}
                  className="h-4 w-4 accent-[#285fbf]"
                />
                {brand.name}
                {!brand.visible && (
                  <span className="ml-auto text-[0.68rem] uppercase text-muted">
                    hidden
                  </span>
                )}
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Demo paddle collection
        </h2>
        <p className="mt-1 text-sm text-muted">
          Only approved paddles belonging to the selected participating brands
          can be included in this event&apos;s demo collection.
        </p>
        {selectedBrandIds.length === 0 ? (
          <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm text-muted">
            Select at least one participating brand above.
          </p>
        ) : selectedProducts.length === 0 ? (
          <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm text-muted">
            No approved paddles for the selected brands yet. Paddles become
            available after admin approval in Approvals.
          </p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {selectedProducts.map((product) => (
              <label
                key={product.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm font-500 text-navy transition-colors hover:bg-ice"
              >
                <input
                  type="checkbox"
                  name="demo_product_ids"
                  value={product.id}
                  checked={selectedProductIds.includes(product.id)}
                  onChange={(changeEvent) =>
                    setSelectedProductIds((prev) =>
                      changeEvent.target.checked
                        ? [...prev, product.id]
                        : prev.filter((id) => id !== product.id),
                    )
                  }
                  className="h-4 w-4 accent-[#285fbf]"
                />
                <span>
                  <span className="font-600">{product.brand_name}</span> -{" "}
                  {product.name}
                </span>
              </label>
            ))}
          </div>
        )}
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
