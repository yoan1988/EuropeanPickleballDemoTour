import { MapPin, Plus, Trash2 } from "lucide-react";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { deleteShippingLocation, saveShippingLocation } from "@/actions/shipping";
import type { MarketCountry } from "@/lib/event-pricing";
import type { ShippingLocation } from "@/lib/types";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

function LocationFields({
  location,
  countries,
  staffList,
  defaults,
}: {
  location?: ShippingLocation;
  countries: MarketCountry[];
  staffList: { id: string; email: string }[];
  defaults?: { staffId?: string | null; countryCode?: string | null };
}) {
  const prefix = location ? `hub-${location.id}` : "hub-new";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="admin-label" htmlFor={`${prefix}-country`}>Country *</label>
        <select id={`${prefix}-country`} name="country_code" required defaultValue={location?.country_code ?? defaults?.countryCode ?? ""} className="admin-input">
          <option value="">Select country...</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>{country.name} ({country.code})</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">One active receiving hub per country. No regional fallback.</p>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-manager`}>Country manager *</label>
        <select id={`${prefix}-manager`} name="manager_staff_id" defaultValue={location?.manager_staff_id ?? defaults?.staffId ?? ""} className="admin-input">
          <option value="">Select manager...</option>
          {staffList.map((member) => (
            <option key={member.id} value={member.id}>{member.email}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-muted">Required for an active hub. One active hub per manager.</p>
      </div>
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-label`}>Hub name</label>
        <input id={`${prefix}-label`} name="label" defaultValue={location?.label ?? ""} className="admin-input" placeholder="Defaults to “[Country] Hub”" />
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
      <div className="sm:col-span-2">
        <label className="admin-label" htmlFor={`${prefix}-instructions`}>Shipping instructions</label>
        <textarea id={`${prefix}-instructions`} name="instructions" rows={2} defaultValue={location?.instructions ?? ""} className="admin-input" placeholder="e.g. Mark as demo equipment; delivery hours; contact before shipping..." />
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-600 text-navy">
          <input type="checkbox" name="active" defaultChecked={location ? location.active : true} className="h-4 w-4 accent-[#52b1e8]" />
          Active — used for events and brand shipping in this country
        </label>
      </div>
    </div>
  );
}

export default function ShippingLocationsManager({
  locations,
  countries,
  staffList = [],
  openHubId,
  defaultStaffId,
  defaultCountryCode,
  newHubOpen = false,
}: {
  locations: ShippingLocation[];
  countries: MarketCountry[];
  staffList?: { id: string; email: string }[];
  openHubId?: string | null;
  defaultStaffId?: string | null;
  defaultCountryCode?: string | null;
  newHubOpen?: boolean;
}) {
  const staffById = new Map(staffList.map((member) => [member.id, member.email]));
  const countryByCode = new Map(countries.map((country) => [country.code, country.name]));
  return (
    <div className="space-y-4">
      <CollapsibleCard
        title="Add a country hub"
        description="One receiving address per country"
        icon={MapPin}
        defaultOpen={locations.length === 0 || newHubOpen}
        openLabel="Open form"
        closeLabel="Close form"
      >
        <p className="mb-5 text-sm leading-relaxed text-muted">
          Each country has its own receiving hub and country manager. Brands must send demo paddles to each country where they want to participate. There is no regional fallback: stock received in one country only unlocks events in that country.
        </p>
        <form action={saveShippingLocation} className="space-y-5">
          <LocationFields
            countries={countries}
            staffList={staffList}
            defaults={{ staffId: defaultStaffId, countryCode: defaultCountryCode }}
          />
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={15} /> Add country hub</button>
        </form>
      </CollapsibleCard>

      <div className="space-y-3">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Country hubs ({locations.length})</h2>
        {locations.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
            No country hubs configured yet. Add one hub per country before creating events.
          </p>
        )}
        {locations.map((location) => {
          const countryName = (location.country_code && countryByCode.get(location.country_code)) || location.applies_to_country || location.address_country;
          return (
            <CollapsibleCard
              key={location.id}
              title={location.label}
              description={`${countryName}${location.country_code ? ` (${location.country_code})` : ""} · ${location.city}, ${location.address_country}${location.manager_staff_id ? ` · ${staffById.get(location.manager_staff_id) ?? "Manager"}` : " · No manager"}${location.active ? "" : " · Inactive"}`}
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
                  <LocationFields location={location} countries={countries} staffList={staffList} />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="submit" className="btn btn-primary btn-sm">Save hub</button>
                  </div>
                </form>
                <form action={deleteShippingLocation} className="mt-4 border-t border-line pt-4">
                  <input type="hidden" name="id" value={location.id} />
                  <ConfirmSubmitButton message={`Delete country hub "${location.label}"? Hubs used by events or stock receipts cannot be deleted.`} ariaLabel="Delete country hub" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                    <Trash2 size={14} /> Delete hub
                  </ConfirmSubmitButton>
                </form>
              </div>
            </CollapsibleCard>
          );
        })}
      </div>
    </div>
  );
}
