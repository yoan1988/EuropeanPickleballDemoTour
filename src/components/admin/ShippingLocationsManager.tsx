import { MapPin, Plus, Trash2 } from "lucide-react";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { deleteShippingLocation, saveShippingLocation } from "@/actions/shipping";
import type { RegionRow } from "@/lib/regions";
import type { MarketCountry } from "@/lib/event-pricing";
import type { ShippingLocation } from "@/lib/types";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

function LocationFields({
  location,
  regions,
  countries,
  staffList,
  defaults,
}: {
  location?: ShippingLocation;
  regions: RegionRow[];
  countries: MarketCountry[];
  staffList: { id: string; email: string }[];
  defaults?: { staffId?: string | null; regionCode?: string | null };
}) {
  const prefix = location ? `hub-${location.id}` : "hub-new";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="admin-label" htmlFor={`${prefix}-label`}>Hub name *</label>
        <input id={`${prefix}-label`} name="label" required defaultValue={location?.label ?? ""} className="admin-input" placeholder="e.g. Europe Hub – France" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-manager`}>Hub manager / owner</label>
        <select id={`${prefix}-manager`} name="manager_staff_id" defaultValue={location?.manager_staff_id ?? defaults?.staffId ?? ""} className="admin-input">
          <option value="">Unassigned hub</option>
          {staffList.map((member) => (
            <option key={member.id} value={member.id}>{member.email}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">Optional. Hubs can exist before a manager is hired; assign ownership when ready.</p>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-region`}>Coverage region *</label>
        <select id={`${prefix}-region`} name="region_code" required defaultValue={location?.region_code ?? defaults?.regionCode ?? "europe"} className="admin-input">
          {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
        </select>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-override`}>Country override (optional)</label>
        <select id={`${prefix}-override`} name="applies_to_country" defaultValue={location?.applies_to_country ?? ""} className="admin-input">
          <option value="">No override — regional default hub</option>
          {countries.map((country) => (
            <option key={country.code} value={country.name}>
              {country.name} ({country.code})
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">Blank = default hub for every event in the region (except countries with their own override hub).</p>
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
        <select id={`${prefix}-country`} name="address_country" required defaultValue={location?.address_country ?? ""} className="admin-input">
          <option value="">Select country...</option>
          {countries.map((country) => (
            <option key={country.code} value={country.name}>{country.name}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-instructions`}>Shipping instructions</label>
        <textarea id={`${prefix}-instructions`} name="instructions" rows={2} defaultValue={location?.instructions ?? ""} className="admin-input" placeholder="e.g. Mark as demo equipment; delivery hours; contact before shipping..." />
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-600 text-navy">
          <input type="checkbox" name="active" defaultChecked={location ? location.active : true} className="h-4 w-4 accent-[#52b1e8]" />
          Active (used by events and brand shipping instructions)
        </label>
      </div>
    </div>
  );
}

export default function ShippingLocationsManager({
  locations,
  regions,
  countries = [],
  staffList = [],
  openHubId,
  defaultStaffId,
  defaultRegion,
  newHubOpen = false,
}: {
  locations: ShippingLocation[];
  regions: RegionRow[];
  countries?: MarketCountry[];
  staffList?: { id: string; email: string }[];
  openHubId?: string | null;
  defaultStaffId?: string | null;
  defaultRegion?: string | null;
  newHubOpen?: boolean;
}) {
  const staffById = new Map(staffList.map((member) => [member.id, member.email]));
  return (
    <div className="space-y-4">
      <CollapsibleCard
        title="Add a shipping hub"
        description="Regional default or country-specific receiving address"
        icon={MapPin}
        defaultOpen={locations.length === 0 || newHubOpen}
        openLabel="Open form"
        closeLabel="Close form"
      >
        <p className="mb-5 text-sm leading-relaxed text-muted">
          A hub is the physical receiving address for demo paddles. Event destination and brand shipping instructions resolve from the event region and country. One hub can be the regional default, with optional country-specific overrides. Hubs can be unassigned while you recruit a manager.
        </p>
        <form action={saveShippingLocation} className="space-y-5">
          <LocationFields
            regions={regions}
            countries={countries}
            staffList={staffList}
            defaults={{ staffId: defaultStaffId, regionCode: defaultRegion }}
          />
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> Add shipping hub</button>
        </form>
      </CollapsibleCard>

      <div className="space-y-3">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Shipping hubs ({locations.length})</h2>
        {locations.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
            No shipping hubs configured yet. Add at least one regional default before creating events.
          </p>
        )}
        {locations.map((location) => (
          <CollapsibleCard
            key={location.id}
            title={location.label}
            description={`${location.region_code} · ${location.applies_to_country ? `Country hub: ${location.applies_to_country}` : "Regional default hub"} · ${location.city}, ${location.address_country}${location.manager_staff_id ? ` · ${staffById.get(location.manager_staff_id) ?? "Manager"}` : " · Unassigned"}`}
            icon={MapPin}
            defaultOpen={openHubId === location.id}
            openLabel="Edit hub"
            closeLabel="Close"
            badge={
              <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-700 uppercase tracking-[0.06em] ${location.active ? "bg-emerald-100 text-emerald-700" : "bg-ice text-muted"}`}>
                {location.active ? "Active" : "Inactive"}
              </span>
            }
          >
            <div id={`hub-${location.id}`} className="scroll-mt-24">
              <form action={saveShippingLocation} className="space-y-5">
                <input type="hidden" name="id" value={location.id} />
                <LocationFields location={location} regions={regions} countries={countries} staffList={staffList} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button type="submit" className="btn btn-primary btn-sm">Save hub</button>
                </div>
              </form>
              <form action={deleteShippingLocation} className="mt-4 border-t border-line pt-4">
                <input type="hidden" name="id" value={location.id} />
                <ConfirmSubmitButton message={`Delete shipping hub "${location.label}"? Hubs used by events or stock receipts cannot be deleted.`} ariaLabel="Delete shipping hub" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                  <Trash2 size={14} /> Delete hub
                </ConfirmSubmitButton>
              </form>
            </div>
          </CollapsibleCard>
        ))}
      </div>
    </div>
  );
}
