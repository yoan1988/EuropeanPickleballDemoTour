"use client";

import { useActionState, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createContact, type CreateContactState } from "@/actions/admin-enquiries";
import type { RegionRow } from "@/lib/regions";
import ContactFields from "@/components/admin/ContactFields";
import { AdminFieldError } from "@/components/admin/AdminAlert";

const initial: CreateContactState = {};

export default function AddContactForm({
  regions,
  countryOptions,
  staffCountries = [],
  staffList = [],
  autoAssignStaff = false,
}: {
  regions: RegionRow[];
  countryOptions: string[];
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
        <ContactFields
          variant="add"
          idPrefix="c"
          regions={regions}
          countryOptions={countryOptions}
          typeValue={type}
          onTypeChange={setType}
        />
        <div className="sm:col-span-2">
          <AdminFieldError errors={state.fieldErrors} name="contact_name" />
        </div>
        {autoAssignStaff ? (
          <div className="sm:col-span-2 rounded-xl bg-ice px-4 py-3 text-xs leading-relaxed text-navy">
            This contact will automatically be assigned to you and admin only. Other staff will not see it.
          </div>
        ) : (
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="c-assign">Visible to admin + (optional)</label>
            <select id="c-assign" name="assigned_staff_id" defaultValue="" className="admin-input">
              <option value="">Admin only</option>
              {staffList.filter((member) => member.active).map((member) => (
                <option key={member.id} value={member.id}>{member.email}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">Admin sees every contact. Assign to one staff member so only admin and that staff member see it. You can change this later.</p>
          </div>
        )}
      </div>
      {staffCountries.length > 0 && (
        <p className="mt-3 text-xs text-muted">Allowed countries: {staffCountries.join(", ")}</p>
      )}
      <button type="submit" className="btn btn-primary btn-sm mt-5" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        {pending ? "Adding…" : "Add contact to pipeline"}
      </button>
    </form>
  );
}
