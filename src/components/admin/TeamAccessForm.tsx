import { Save } from "lucide-react";
import { updateStaffScope } from "@/actions/admin-staff";
import type { StaffAccount } from "@/lib/auth";
import type { RegionRow } from "@/lib/regions";
import type { MarketCountry } from "@/lib/event-pricing";

export default function TeamAccessForm({
  member,
  regions,
  countries,
  publishedProfile,
}: {
  member: StaffAccount;
  regions: RegionRow[];
  countries: MarketCountry[];
  publishedProfile: boolean;
}) {
  return (
    <section id="access" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-800 uppercase text-navy">Access &amp; CRM scope</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            Regions and country overrides control what this staff member can access in enquiries, contacts, testers and event proposals. They also determine the countries shown on the public network map when their profile is published.
          </p>
        </div>
        {publishedProfile && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-amber-800">
            Public profile published — scope changes are validated
          </span>
        )}
      </div>

      <form action={updateStaffScope} className="mt-5 space-y-5">
        <input type="hidden" name="id" value={member.id} />
        <div>
          <span className="admin-label">Regions *</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {regions.map((region) => (
              <label key={region.code} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-600 text-navy">
                <input
                  type="checkbox"
                  name="regions"
                  value={region.code}
                  defaultChecked={(member.regions ?? []).includes(region.code)}
                  className="h-3.5 w-3.5 accent-[#52b1e8]"
                />
                {region.name}
              </label>
            ))}
          </div>
        </div>

        <details className="rounded-xl border border-line bg-ice/40 p-4">
          <summary className="cursor-pointer font-display text-sm font-700 uppercase tracking-[0.06em] text-navy">
            Country overrides ({(member.countries ?? []).length} selected)
          </summary>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Optional. Leave all unchecked to cover every country in the selected regions, excluding countries assigned to another active staff member. Check specific countries to restrict this staff member to those countries. Country overrides are exclusive among active staff.
          </p>
          <div className="mt-4 space-y-4">
            {regions.map((region) => {
              const regionCountries = countries.filter((country) => country.region_code === region.code);
              if (regionCountries.length === 0) return null;
              return (
                <div key={region.code}>
                  <p className="font-display text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">{region.name}</p>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {regionCountries.map((country) => (
                      <label key={country.code} className="flex cursor-pointer items-center gap-2 text-sm text-navy">
                        <input
                          type="checkbox"
                          name="countries"
                          value={country.name}
                          defaultChecked={(member.countries ?? []).some(
                            (value) => value.trim().toLowerCase() === country.name.trim().toLowerCase(),
                          )}
                          className="h-4 w-4 accent-[#52b1e8]"
                        />
                        {country.name}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-600 text-navy">
            <input type="checkbox" name="active" defaultChecked={member.active} className="h-4 w-4 accent-[#52b1e8]" />
            Active staff account
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            <Save size={15} /> Save access &amp; scope
          </button>
        </div>
      </form>
    </section>
  );
}
