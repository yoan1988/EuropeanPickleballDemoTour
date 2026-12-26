"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Loader2, Plus, Save, X } from "lucide-react";
import type { JobOfferFormState } from "@/actions/hiring";
import {
  EMPLOYMENT_TYPE_LABELS,
  JOB_OFFER_STATUS_LABELS,
  WORK_MODE_LABELS,
  type EmploymentType,
  type JobOffer,
  type JobOfferStatus,
  type WorkMode,
} from "@/lib/hiring";
import AdminAlert, { AdminFieldError } from "@/components/admin/AdminAlert";

const initialState: JobOfferFormState = {};

export default function JobOfferForm({
  offer,
  action,
  locationOptions,
}: {
  offer?: JobOffer | null;
  action: (state: JobOfferFormState, formData: FormData) => Promise<JobOfferFormState>;
  locationOptions: string[];
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [locations, setLocations] = useState<string[]>(() => {
    if (offer?.locations && offer.locations.length > 0) return offer.locations;
    return offer?.location && offer.location.trim() ? [offer.location.trim()] : [];
  });
  const [locationInput, setLocationInput] = useState("");
  const datalistId = `job-location-options-${offer?.id ?? "new"}`;

  const addLocation = (raw: string) => {
    const next = raw.trim().slice(0, 160);
    if (next.length < 2) return;
    if (locations.length >= 40) return;
    if (locations.some((item) => item.toLowerCase() === next.toLowerCase())) {
      setLocationInput("");
      return;
    }
    setLocations((current) => [...current, next]);
    setLocationInput("");
  };

  return (
    <form action={formAction} className="space-y-5">
      {offer?.id && <input type="hidden" name="offer_id" value={offer.id} />}
      {state.error && <AdminAlert tone="error">{state.error}</AdminAlert>}
      {state.success && <AdminAlert tone="success">{state.message}</AdminAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="offer-image">Cover image</label>
          {offer?.image_url && (
            <div className="mb-3 flex items-center gap-3">
              <div className="relative h-28 w-44 overflow-hidden rounded-xl border border-line bg-ice">
                <Image src={offer.image_url} alt={offer.title} fill sizes="176px" className="object-cover" />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-600 text-navy">
                <input type="checkbox" name="remove_image" value="yes" className="h-4 w-4 accent-[#285fbf]" />
                Remove current image
              </label>
            </div>
          )}
          <input
            id="offer-image"
            name="image"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
          />
          <p className="mt-1 text-xs text-muted">Optional. JPG, PNG, WebP or GIF, max 5 MB. If empty, the default Career image is used.</p>
          <AdminFieldError errors={state.fieldErrors} name="image" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="offer-title">Job title *</label>
          <input id="offer-title" name="title" required defaultValue={offer?.title ?? ""} className="admin-input" placeholder="e.g. Event Operations Coordinator" />
          <AdminFieldError errors={state.fieldErrors} name="title" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-employment">Employment type *</label>
          <select id="offer-employment" name="employment_type" required defaultValue={offer?.employment_type ?? "full_time"} className="admin-input">
            {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((type) => (
              <option key={type} value={type}>{EMPLOYMENT_TYPE_LABELS[type]}</option>
            ))}
          </select>
          <AdminFieldError errors={state.fieldErrors} name="employment_type" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-work-mode">Work mode *</label>
          <select id="offer-work-mode" name="work_mode" required defaultValue={offer?.work_mode ?? "hybrid"} className="admin-input">
            {(Object.keys(WORK_MODE_LABELS) as WorkMode[]).map((mode) => (
              <option key={mode} value={mode}>{WORK_MODE_LABELS[mode]}</option>
            ))}
          </select>
          <AdminFieldError errors={state.fieldErrors} name="work_mode" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="offer-location">Locations — regions / countries *</label>
          {locations.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {locations.map((location) => (
                <span key={location} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ice px-3 py-1 text-sm font-600 text-navy">
                  {location}
                  <button
                    type="button"
                    onClick={() => setLocations((current) => current.filter((item) => item !== location))}
                    aria-label={`Remove ${location}`}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-red-600"
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              id="offer-location"
              name="location_input"
              value={locationInput}
              onChange={(event) => setLocationInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addLocation(locationInput);
                }
              }}
              list={datalistId}
              className="admin-input min-w-[220px] flex-1"
              placeholder="Type a region or country, then press Enter"
            />
            <button type="button" onClick={() => addLocation(locationInput)} className="btn btn-secondary btn-sm">
              <Plus size={15} /> Add location
            </button>
          </div>
          <datalist id={datalistId}>
            {locationOptions.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
          <p className="mt-1 text-xs text-muted">
            Add one location at a time. Press Enter after each region or country to add it to the list, and use × to remove a location. This lets you publish the same job for multiple regions or countries.
          </p>
          {locations.map((location) => (
            <input key={`hidden-${location}`} type="hidden" name="locations" value={location} />
          ))}
          <AdminFieldError errors={state.fieldErrors} name="locations" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-compensation">Compensation (optional)</label>
          <input id="offer-compensation" name="compensation" defaultValue={offer?.compensation ?? ""} className="admin-input" placeholder="e.g. €2,000 / month or voluntary" />
          <AdminFieldError errors={state.fieldErrors} name="compensation" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-status">Status *</label>
          <select id="offer-status" name="status" required defaultValue={offer?.status ?? "open"} className="admin-input">
            {(Object.keys(JOB_OFFER_STATUS_LABELS) as JobOfferStatus[]).map((status) => (
              <option key={status} value={status}>{JOB_OFFER_STATUS_LABELS[status]}</option>
            ))}
          </select>
          <AdminFieldError errors={state.fieldErrors} name="status" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-expires">Application deadline (optional)</label>
          <input id="offer-expires" name="expires_at" type="date" defaultValue={offer?.expires_at ?? ""} className="admin-input" />
          <AdminFieldError errors={state.fieldErrors} name="expires_at" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="offer-short">Short summary</label>
          <input id="offer-short" name="short_description" maxLength={500} defaultValue={offer?.short_description ?? ""} className="admin-input" placeholder="One-line summary shown on the Career page" />
          <AdminFieldError errors={state.fieldErrors} name="short_description" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="offer-description">Description *</label>
          <textarea id="offer-description" name="description" required rows={6} defaultValue={offer?.description ?? ""} className="admin-input" placeholder="Describe the role, team and mission..." />
          <AdminFieldError errors={state.fieldErrors} name="description" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-responsibilities">Responsibilities (optional)</label>
          <textarea id="offer-responsibilities" name="responsibilities" rows={5} defaultValue={offer?.responsibilities ?? ""} className="admin-input" placeholder="One responsibility per line" />
          <AdminFieldError errors={state.fieldErrors} name="responsibilities" />
        </div>
        <div>
          <label className="admin-label" htmlFor="offer-requirements">Requirements (optional)</label>
          <textarea id="offer-requirements" name="requirements" rows={5} defaultValue={offer?.requirements ?? ""} className="admin-input" placeholder="One requirement per line" />
          <AdminFieldError errors={state.fieldErrors} name="requirements" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : offer?.id ? <Save size={16} /> : <Plus size={16} />}
        {pending ? "Saving…" : offer?.id ? "Save changes" : "Create job offer"}
      </button>
    </form>
  );
}
