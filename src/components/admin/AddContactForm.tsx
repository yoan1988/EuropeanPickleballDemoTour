"use client";

import { useActionState, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createContact, type CreateContactState } from "@/actions/admin-enquiries";
import type { RegionRow } from "@/lib/regions";

const initial: CreateContactState = {};

export default function AddContactForm({
  regions,
  countryOptions,
  tagOptions,
  staffCountries = [],
  staffList = [],
  autoAssignStaff = false,
}: {
  regions: RegionRow[];
  countryOptions: string[];
  tagOptions: string[];
  staffCountries?: string[];
  staffList?: { id: string; email: string; active: boolean }[];
  autoAssignStaff?: boolean;
}) {
  const [state, formAction, pending] = useActionState(createContact, initial);
  const [type, setType] = useState("brand");
  return (
    <form action={formAction} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      {state.error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="admin-label" htmlFor="c-type">Type *</label>
          <select id="c-type" name="type" value={type} onChange={(event) => setType(event.target.value)} className="admin-input">
            <option value="brand">Brand</option>
            <option value="club">Club & organizer</option>
            <option value="player">Player</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="c-name">Contact name *</label>
          <input id="c-name" name="contact_name" required className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-email">Email *</label>
          <input id="c-email" name="email" type="email" required className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-org">Organization</label>
          <input id="c-org" name="organization" className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-role">Role / position</label>
          <input id="c-role" name="role_title" className="admin-input" placeholder="e.g. Marketing manager, Club president" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-region">Region *</label>
          <select id="c-region" name="region" required className="admin-input">
            <option value="">Select region</option>
            {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="c-country">Country *</label>
          <input id="c-country" name="country" required list="c-country-options" className="admin-input" />
          <datalist id="c-country-options">
            {(staffCountries.length > 0 ? staffCountries : countryOptions).map((country) => <option key={country} value={country} />)}
          </datalist>
          {staffCountries.length > 0 && (
            <p className="mt-1 text-xs text-muted">Allowed countries: {staffCountries.join(", ")}</p>
          )}
        </div>
        <div>
          <label className="admin-label" htmlFor="c-city">City</label>
          <input id="c-city" name="city" className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-website">Website</label>
          <input id="c-website" name="website" className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-instagram">Instagram</label>
          <input id="c-instagram" name="instagram" className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="c-dates">Preferred dates</label>
          <input id="c-dates" name="preferred_dates" className="admin-input" />
        </div>
        {type === "club" && (
          <div>
            <label className="admin-label" htmlFor="c-participants">Estimated participants *</label>
            <input id="c-participants" name="estimated_participants" type="number" min={10} max={100} step={10} defaultValue={10} required className="admin-input" />
            <p className="mt-1 text-xs text-muted">10 to 100; 100 = 100+.</p>
          </div>
        )}
        <div className="sm:col-span-2">
          <span className="admin-label">Tags (predefined list)</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {tagOptions.map((tag) => (
              <label key={tag} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-600 text-navy has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white">
                <input type="checkbox" name="tags" value={tag} className="h-3.5 w-3.5 accent-[#285fbf]" />
                {tag}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">Base type tag is added automatically. No free-text tags.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="c-message">Message / context</label>
          <textarea id="c-message" name="message" rows={4} className="admin-input" />
        </div>
        {autoAssignStaff ? (
          <div className="sm:col-span-2 rounded-xl bg-ice px-4 py-3 text-xs leading-relaxed text-navy">
            This contact will automatically be assigned to you and admin only. Other staff will not see it.
          </div>
        ) : (
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="c-assign">Visible to admin + (optional)</label>
            <select id="c-assign" name="assigned_staff_id" defaultValue="" className="admin-input">
              <option value="">Admin only (no staff member)</option>
              {staffList.filter((member) => member.active).map((member) => (
                <option key={member.id} value={member.id}>{member.email}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">Admin sees every contact. Assign to one staff member to let only admin and that staff member see it. You can change this later.</p>
          </div>
        )}
      </div>
      <button type="submit" className="btn btn-primary btn-sm mt-5" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        {pending ? "Adding…" : "Add contact to pipeline"}
      </button>
    </form>
  );
}
