import { MapPin, Plus, Trash2 } from "lucide-react";
import { deleteShippingLocation, saveShippingLocation } from "@/actions/shipping";
import type { RegionRow } from "@/lib/regions";
import type { ShippingLocation } from "@/lib/types";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

function LocationFields({ location, regions }: { location?: ShippingLocation; regions: RegionRow[] }) {
  const prefix = location ? `ship-${location.id}` : "ship-new";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="admin-label" htmlFor={`${prefix}-label`}>Location label *</label>
        <input id={`${prefix}-label`} name="label" required defaultValue={location?.label ?? ""} className="admin-input" placeholder="e.g. Europe hub — France" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-region`}>Region *</label>
        <select id={`${prefix}-region`} name="region_code" required defaultValue={location?.region_code ?? "europe"} className="admin-input">
          {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
        </select>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-override`}>Country override (optional)</label>
        <input id={`${prefix}-override`} name="applies_to_country" defaultValue={location?.applies_to_country ?? ""} className="admin-input" placeholder="Leave blank = default for region; e.g. United Kingdom" />
        <p className="mt-1 text-xs text-muted">Set a country name to use this address only for events in that country.</p>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-recipient`}>Recipient / contact name</label>
        <input id={`${prefix}-recipient`} name="recipient_name" defaultValue={location?.recipient_name ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-phone`}>Phone</label>
        <input id={`${prefix}-phone`} name="phone" defaultValue={location?.phone ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-email`}>Email</label>
        <input id={`${prefix}-email`} name="email" type="email" defaultValue={location?.email ?? ""} className="admin-input" />
      </div>
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-address1`}>Address line 1 *</label>
        <input id={`${prefix}-address1`} name="address_line1" required defaultValue={location?.address_line1 ?? ""} className="admin-input" />
      </div>
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-address2`}>Address line 2</label>
        <input id={`${prefix}-address2`} name="address_line2" defaultValue={location?.address_line2 ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-postal`}>Postal code</label>
        <input id={`${prefix}-postal`} name="postal_code" defaultValue={location?.postal_code ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-city`}>City *</label>
        <input id={`${prefix}-city`} name="city" required defaultValue={location?.city ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-country`}>Address country *</label>
        <input id={`${prefix}-country`} name="address_country" required defaultValue={location?.address_country ?? ""} className="admin-input" />
      </div>
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-instructions`}>Shipping instructions</label>
        <textarea id={`${prefix}-instructions`} name="instructions" rows={2} defaultValue={location?.instructions ?? ""} className="admin-input" placeholder="e.g. Mark as demo equipment; delivery hours; contact before shipping..." />
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-600 text-navy">
          <input type="checkbox" name="active" defaultChecked={location ? location.active : true} className="h-4 w-4 accent-[#285fbf]" />
          Active (available for events and brand shipping instructions)
        </label>
      </div>
    </div>
  );
}

export default function ShippingLocationsManager({
  locations,
  regions,
}: {
  locations: ShippingLocation[];
  regions: RegionRow[];
}) {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><MapPin size={19} /></span>
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Add shipping location</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Configure one default receiving address per region, plus optional country overrides. Events resolve their destination automatically and brands see it in the brand portal. Never shown on the public website.
            </p>
          </div>
        </div>
        <form action={saveShippingLocation} className="mt-5 space-y-5">
          <LocationFields regions={regions} />
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> Add shipping location</button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Shipping locations ({locations.length})</h2>
        {locations.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">No shipping locations configured yet. Add at least one regional default before creating events.</p>
        )}
        {locations.map((location) => (
          <article key={location.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-800 uppercase text-navy">{location.label}</p>
                <p className="mt-1 text-xs text-muted">
                  {location.active ? "Active" : "Inactive"} · Region {location.region_code} · Default for region
                  {location.applies_to_country ? `? No — override for ${location.applies_to_country}` : " — all countries without a specific override"}
                </p>
              </div>
              <form action={deleteShippingLocation}>
                <input type="hidden" name="id" value={location.id} />
                <ConfirmSubmitButton message={`Delete shipping location "${location.label}"? Locations used by stock receipts cannot be deleted.`} ariaLabel="Delete shipping location" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                  <Trash2 size={14} /> Delete
                </ConfirmSubmitButton>
              </form>
            </div>
            <form action={saveShippingLocation} className="mt-4 space-y-4 border-t border-line pt-4">
              <input type="hidden" name="id" value={location.id} />
              <LocationFields location={location} regions={regions} />
              <button type="submit" className="btn btn-secondary btn-sm">Save location</button>
            </form>
          </article>
        ))}
      </section>
    </div>
  );
}
