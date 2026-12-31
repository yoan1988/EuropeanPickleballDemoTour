import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Globe2,
  MapPin,
  Plus,
  UserRound,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getStaffList } from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations, resolveCountryHub } from "@/lib/shipping";
import { getStaffSignature } from "@/lib/email-signatures";
import { getStaffEffectiveScopes } from "@/lib/admin-scope";
import {
  coveredCountryCodes,
  countryDisplayName,
  effectiveScopeForStaff,
  NETWORK_PUBLISH_THRESHOLD,
} from "@/lib/network";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteStaff } from "@/actions/admin-staff";
import { deleteNetworkCountry, saveNetworkCountry } from "@/actions/admin-network";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTabs from "@/components/admin/AdminTabs";
import AdminStatCard from "@/components/admin/AdminStatCard";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import TeamAccessForm from "@/components/admin/TeamAccessForm";
import StaffCreateForm from "@/components/admin/StaffCreateForm";
import StaffPublicProfileForm from "@/components/admin/StaffPublicProfileForm";
import StaffSignatureForm from "@/components/admin/StaffSignatureForm";
import StaffPasswordReset from "@/components/admin/StaffPasswordReset";
import ShippingLocationsManager from "@/components/admin/ShippingLocationsManager";
import type { EmailSignature } from "@/lib/email-signatures";
import type {
  NetworkCountry,
  ShippingLocation,
  StaffPublicProfile,
} from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Team & Network",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  regions: "Select at least one region.",
  country: "One or more country overrides are not valid for the selected regions.",
  conflict: "One of the selected country overrides is already assigned to another active staff member.",
  region: "Select valid regions from the list.",
  assigned: "This staff member still has assigned enquiries, emails, events, proposals or payment requests. Reassign or resolve them before deactivating or deleting.",
  overlap: "Coverage overlaps another published public manager. Resolve the country coverage before saving while the profile is published.",
  hubs: "An active country receiving hub is missing for one or more covered countries. Add or activate the hub before saving while the profile is published.",
  signature_email: "Enter a valid signature email address.",
  save: "Could not save. Please try again.",
  not_found: "Staff member not found.",
  required: "Country, address line 1 and city are required.",
  email: "Enter a valid hub contact email.",
  duplicate: "An active hub already exists for that country or that manager. One active country hub is allowed per country and per manager.",
  in_use: "This hub is used by events or stock receipts and cannot be deleted.",
  country_region: "The country override must belong to the selected region.",
  manager: "Select an active staff member as the hub manager for an active country hub.",
};

async function loadTeamData() {
  const admin = createAdminClient();
  const [staff, regions, countries, locations, profilesRes, recruitingRes] = await Promise.all([
    getStaffList(),
    getRegions(),
    getMarketCountries(),
    getShippingLocations(false),
    admin.from("staff_public_profiles").select("*").order("updated_at", { ascending: false }),
    admin.from("network_countries").select("*").order("display_order", { ascending: true }).order("country_code", { ascending: true }),
  ]);
  if (profilesRes.error) console.error("Failed to load staff public profiles:", profilesRes.error.message);
  if (recruitingRes.error) console.error("Failed to load recruiting countries:", recruitingRes.error.message);
  const [signaturesList, scopeMap] = await Promise.all([
    Promise.all(staff.map(async (member) => [member.id, await getStaffSignature(member.id, member.email)] as const)),
    getStaffEffectiveScopes(staff),
  ]);
  const signatures = Object.fromEntries(signaturesList) as Record<string, EmailSignature | null>;
  const profiles = (profilesRes.data ?? []) as StaffPublicProfile[];
  const profilesByStaff = new Map(profiles.map((profile) => [profile.staff_id, profile]));
  const recruiting = (recruitingRes.data ?? []) as NetworkCountry[];
  return { staff, regions, countries, locations, signatures, scopeMap, profiles, profilesByStaff, recruiting };
}

export default async function AdminTeamPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    member?: string;
    new?: string;
    hub?: string;
    staff_id?: string;
    region?: string;
    country?: string;
    updated?: string;
    saved?: string;
    deleted?: string;
    signature_saved?: string;
    created?: string;
    country_saved?: string;
    country_deleted?: string;
    country_error?: string;
    error?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const data = await loadTeamData();
  const { staff, regions, countries, locations, signatures, scopeMap, profiles, profilesByStaff, recruiting } = data;

  const requestedTab = params.tab === "hubs" || params.tab === "recruiting" ? params.tab : "people";
  const selectedMember = params.member ? staff.find((member) => member.id === params.member) ?? null : null;
  const isPersonView = requestedTab === "people" && (params.new === "1" || Boolean(selectedMember));
  const activeTab = requestedTab;
  const activeStaff = staff.filter((member) => member.active);
  const activeCoveredCodes = new Set(
    activeStaff.flatMap((member) => {
      const scope = scopeMap.get(member.id);
      return scope ? coveredCountryCodes(scope, countries) : [];
    }),
  );
  const visibleRecruiting = recruiting.filter(
    (country) => !activeCoveredCodes.has(country.country_code),
  );
  const publishedProfiles = profiles.filter((profile) => profile.is_published);
  const publishedCount = publishedProfiles.length;
  const hubsByStaff = new Map<string, ShippingLocation[]>();
  for (const hub of locations) {
    if (!hub.manager_staff_id) continue;
    const list = hubsByStaff.get(hub.manager_staff_id) ?? [];
    list.push(hub);
    hubsByStaff.set(hub.manager_staff_id, list);
  }

  const tabs = [
    { href: "/admin/team", label: `People (${staff.length})`, active: activeTab === "people" && !isPersonView },
    { href: "/admin/team?tab=hubs", label: `Hubs (${locations.length})`, active: activeTab === "hubs" },
    { href: "/admin/team?tab=recruiting", label: `Recruiting coverage (${visibleRecruiting.length})`, active: activeTab === "recruiting" },
  ];

  const flash = (
    <>
      {params.updated && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Access &amp; scope saved.</p>}
      {params.signature_saved && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Email signature saved.</p>}
      {params.saved && activeTab === "hubs" && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Shipping hub saved.</p>}
      {params.deleted && activeTab === "hubs" && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Shipping hub deleted.</p>}
      {params.deleted && activeTab === "people" && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Staff account deleted.</p>}
      {params.country_saved && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Recruiting coverage saved.</p>}
      {params.country_deleted && <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"><CheckCircle2 size={17} /> Recruiting coverage removed.</p>}
      {params.error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.save}
        </p>
      )}
      {params.country_error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.country_error === "code"
            ? "Select a valid country."
            : params.country_error === "country"
              ? "Select a country from the market country list."
              : params.country_error === "active"
                ? "This country is already covered by an active staff member and cannot be marked coming soon/recruiting."
                : "Could not save recruiting coverage. Please try again."}
        </p>
      )}
    </>
  );

  // Person create/edit view
  if (activeTab === "people" && (params.new === "1" || selectedMember)) {
    if (params.new === "1" && !selectedMember) {
      return (
        <div className="space-y-6">
          <AdminPageHeader
            eyebrow="Team & Network"
            title="Add team member"
            description="Create a restricted staff login. After creating the account, add the public network profile and link country receiving hubs."
            back={{ href: "/admin/team", label: "Back to team" }}
          />
          {flash}
          <StaffCreateForm regions={regions} countries={countries} />
        </div>
      );
    }
    if (!selectedMember) {
      return (
        <div className="space-y-6">
          <AdminPageHeader eyebrow="Team & Network" title="Team member not found" back={{ href: "/admin/team", label: "Back to team" }} />
          {flash}
        </div>
      );
    }

    const member = selectedMember;
    const profile = profilesByStaff.get(member.id) ?? null;
    const signature = signatures[member.id] ?? null;
    const activeStaffRows = activeStaff;
    const allForScope = [...activeStaffRows.filter((item) => item.id !== member.id), { ...member, active: true }];
    const scope = effectiveScopeForStaff({ ...member, active: true }, allForScope);
    const coveredCodes = coveredCountryCodes(scope, countries);
    const coveredCountryNames = coveredCodes
      .map((code) => countries.find((country) => country.code === code)?.name ?? code)
      .sort((a, b) => a.localeCompare(b));
    const missingHubCountries = coveredCodes.filter((code) => {
      const market = countries.find((country) => country.code === code);
      return !market || !resolveCountryHub(locations.filter((hub) => hub.active), market.name);
    }).map((code) => countries.find((country) => country.code === code)?.name ?? code);
    const otherPublishedIds = new Set(
      publishedProfiles.filter((item) => item.staff_id !== member.id).map((item) => item.staff_id),
    );
    const overlapCountries: string[] = [];
    for (const other of activeStaffRows) {
      if (other.id === member.id || !otherPublishedIds.has(other.id)) continue;
      const otherCodes = coveredCountryCodes(effectiveScopeForStaff(other, allForScope), countries);
      for (const code of coveredCodes) {
        if (otherCodes.includes(code)) {
          const name = countries.find((country) => country.code === code)?.name ?? code;
          if (!overlapCountries.includes(name)) overlapCountries.push(name);
        }
      }
    }
    const linkedHubs = hubsByStaff.get(member.id) ?? [];
    const firstRegion = (member.regions ?? [])[0] ?? "europe";
    const defaultHubCountryCode = member.countries?.[0]
      ? countries.find((country) => country.name.trim().toLowerCase() === member.countries?.[0]?.trim().toLowerCase())?.code ?? ""
      : countries.find((country) => country.region_code === firstRegion)?.code ?? "";

    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Team & Network"
          title={member.email}
          description={`${member.active ? "Active staff account" : "Inactive staff account"} · ${(member.regions ?? []).join(", ") || "No region"} · ${coveredCountryNames.length} covered countries`}
          back={{ href: "/admin/team", label: "Back to team" }}
          actions={
            <>
              <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">Staff guide</Link>
              <Link href="/admin/team?new=1" className="btn btn-secondary btn-sm">
                <Plus size={15} /> Add team member
              </Link>
            </>
          }
        />
        {flash}
        <TeamAccessForm
          member={member}
          regions={regions}
          countries={countries}
          publishedProfile={Boolean(profile?.is_published)}
        />

        <StaffPublicProfileForm
          key={`${member.id}:${profile?.updated_at ?? "new"}`}
          staffId={member.id}
          staffEmail={member.email}
          profile={profile}
          active={member.active}
          coveredCountries={coveredCountryNames}
          missingHubCountries={missingHubCountries}
          overlapCountries={overlapCountries}
          publishedManagerCount={publishedCount}
          threshold={NETWORK_PUBLISH_THRESHOLD}
        />

        <section id="hubs" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-800 uppercase text-navy">Shipping hubs</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                Country hubs physically receive demo paddles. Each hub is tied to one country and one manager. A hub linked to this manager is shown here.
              </p>
            </div>
            <Link
              href={`/admin/team?tab=hubs&new=1&staff_id=${member.id}${defaultHubCountryCode ? `&country=${encodeURIComponent(defaultHubCountryCode)}` : ""}`}
              className="btn btn-secondary btn-sm"
            >
              <Plus size={15} /> Add hub for this manager
            </Link>
          </div>
          {missingHubCountries.length > 0 && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Missing active hub coverage for: <strong>{missingHubCountries.slice(0, 6).join(", ")}{missingHubCountries.length > 6 ? "…" : ""}</strong>
            </p>
          )}
          {linkedHubs.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
              No hub is linked to this manager yet. Add a hub or assign an existing hub in the Hubs tab.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {linkedHubs.map((hub) => (
                <li key={hub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-600 text-navy">{hub.label}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {hub.applies_to_country ? `Country override: ${hub.applies_to_country}` : `Regional default: ${hub.region_code}`} · {hub.city}, {hub.address_country}{hub.active ? "" : " · Inactive"}
                    </p>
                  </div>
                  <Link href={`/admin/team?tab=hubs&hub=${hub.id}`} className="btn btn-secondary btn-sm">Edit hub</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <StaffSignatureForm member={member} signature={signature} />

        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-red-700">Account actions</h2>
          <p className="mt-1 text-sm text-muted">
            Reset the password or delete this staff account. Deletion is blocked while work is assigned to this person.
          </p>
          <div className="mt-4 flex flex-wrap items-start gap-4">
            <StaffPasswordReset staffId={member.id} />
            <form action={deleteStaff}>
              <input type="hidden" name="id" value={member.id} />
              <ConfirmSubmitButton
                message={`Delete staff account ${member.email}? This removes their login and public profile and cannot be undone.`}
                ariaLabel={`Delete staff ${member.email}`}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-600 text-red-600 hover:bg-red-50"
              >
                Delete staff account
              </ConfirmSubmitButton>
            </form>
          </div>
        </section>
      </div>
    );
  }

  // People list
  if (activeTab === "people") {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Team & Network"
          title="Team & Network"
          description="One place for staff access, public country-manager profiles, coverage and country hubs. Staff regions and country overrides drive the public map."
          actions={
            <>
              <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">Staff guide</Link>
              <Link href="/admin/team?new=1" className="btn btn-primary btn-sm">
                <Plus size={16} /> Add team member
              </Link>
            </>
          }
        />
        {flash}
        <AdminTabs ariaLabel="Team & Network sections" tabs={tabs} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard label="Team members" value={staff.length} hint={`${activeStaff.length} active`} icon={UserRound} />
          <AdminStatCard label="Public profiles" value={`${publishedCount}/${staff.length}`} hint={NETWORK_PUBLISH_THRESHOLD === 1 ? "Map appears from the first published profile" : `Map appears at ${NETWORK_PUBLISH_THRESHOLD} published profiles`} icon={Globe2} tone={publishedCount >= NETWORK_PUBLISH_THRESHOLD ? "emerald" : "amber"} />
          <AdminStatCard label="Shipping hubs" value={locations.length} hint={`${locations.filter((hub) => hub.active).length} active · ${locations.filter((hub) => !hub.manager_staff_id).length} unassigned`} icon={MapPin} />
          <AdminStatCard label="Covered countries" value={new Set(activeStaff.flatMap((member) => coveredCountryCodes(scopeMap.get(member.id) ?? { regions: [], countries: [], excludedCountries: [] }, countries))).size} hint="Active staff coverage" icon={Globe2} />
        </div>

        <section className="space-y-3">
          {staff.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
              <h2 className="font-display text-2xl font-800 uppercase text-navy">No team members yet</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
                Create the first staff account, set its region/country coverage, add a hub and publish its public profile.
              </p>
              <Link href="/admin/team?new=1" className="btn btn-primary btn-sm mt-5"><Plus size={16} /> Add team member</Link>
            </div>
          ) : (
            staff.map((member) => {
              const profile = profilesByStaff.get(member.id) ?? null;
              const scope = scopeMap.get(member.id) ?? { regions: [], countries: [], excludedCountries: [] };
              const coveredCodes = coveredCountryCodes(scope, countries);
              const hubs = hubsByStaff.get(member.id) ?? [];
              return (
                <article key={member.id} className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                        <UserRound size={20} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-2xl font-800 uppercase leading-tight text-navy">{profile?.public_name || member.email}</h2>
                          <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${member.active ? "bg-emerald-100 text-emerald-700" : "bg-ice text-muted"}`}>
                            {member.active ? "Active" : "Inactive"}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${profile?.is_published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                            {profile?.is_published ? "Public profile live" : "Profile not published"}
                          </span>
                        </div>
                        <p className="mt-1 break-all text-sm font-600 text-navy">{member.email}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {(member.regions ?? []).map((code) => regions.find((region) => region.code === code)?.name ?? code).join(", ") || "No region"}
                          {" · "}{coveredCodes.length} countries covered
                          {" · "}{(member.countries ?? []).length > 0 ? `Overrides: ${(member.countries ?? []).slice(0, 4).join(", ")}${(member.countries ?? []).length > 4 ? "…" : ""}` : "Regional coverage"}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {hubs.length > 0 ? `Hubs: ${hubs.map((hub) => hub.label).join(", ")}` : "No linked hub"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/team?member=${member.id}`} className="btn btn-primary btn-sm">Manage</Link>
                      <Link href={`/admin/team?tab=hubs&staff_id=${member.id}#hubs`} className="btn btn-secondary btn-sm">Hubs</Link>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    );
  }

  // Hubs tab
  if (activeTab === "hubs") {
    const activeStaffCoverage = activeStaff.map((member) => {
      const codes = coveredCountryCodes(scopeMap.get(member.id) ?? { regions: [], countries: [], excludedCountries: [] }, countries);
      const missing = codes.filter((code) => {
        const market = countries.find((country) => country.code === code);
        return !market || !resolveCountryHub(locations.filter((hub) => hub.active), market.name);
      });
      return { member, missing };
    }).filter((item) => item.missing.length > 0);
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Team & Network"
          title="Shipping hubs"
          description="One receiving hub per country, owned by one country manager. Brands must send demo paddles to each country where they want to participate."
          actions={<Link href="/admin/team?tab=hubs&new=1" className="btn btn-primary btn-sm"><Plus size={16} /> Add hub</Link>}
        />
        {flash}
        <AdminTabs ariaLabel="Team & Network sections" tabs={tabs} />
        {activeStaffCoverage.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Hub gaps:</strong>{" "}
            {activeStaffCoverage.map((item) => `${item.member.email} (${item.missing.length} countries)`).join(" · ")}
          </div>
        )}
        {locations.some((hub) => !hub.manager_staff_id) && (
          <div className="rounded-xl border border-line bg-ice px-4 py-3 text-sm text-navy">
            {locations.filter((hub) => !hub.manager_staff_id).length} hub(s) have no manager and cannot be active. Assign an active country manager and activate the hub when ready.
          </div>
        )}
        <div id="hubs" className="scroll-mt-24">
          <ShippingLocationsManager
            locations={locations}
            countries={countries}
            staffList={staff.map((member) => ({ id: member.id, email: member.email }))}
            openHubId={params.hub ?? null}
            newHubOpen={params.new === "1"}
            defaultStaffId={params.staff_id ?? null}
            defaultCountryCode={params.country ?? null}
          />
        </div>
      </div>
    );
  }

  // Recruiting coverage tab
  const recruitingCountryOptions = countries;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Team & Network"
        title="Recruiting coverage"
        description="Countries without a covered manager shown publicly as coming soon or recruiting. Visitors can open the career page from these country cards."
        actions={<Link href="/en/career" target="_blank" className="btn btn-secondary btn-sm">View public Career page</Link>}
      />
      {flash}
      <AdminTabs ariaLabel="Team & Network sections" tabs={tabs} />
      <section id="recruiting" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Add or update a recruiting country</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
          Only countries with no active staff coverage can be listed. When a manager is assigned and covers the country, active coverage takes priority automatically.
        </p>
        <form action={saveNetworkCountry} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="recruiting-country">Country *</label>
            <select id="recruiting-country" name="country_code" required defaultValue="" className="admin-input">
              <option value="">Select country...</option>
              {recruitingCountryOptions.map((country) => (
                <option key={country.code} value={country.code}>{country.name} ({country.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="recruiting-status">Status</label>
            <select id="recruiting-status" name="status" defaultValue="coming_soon" className="admin-input">
              <option value="coming_soon">Coming soon</option>
              <option value="recruiting">Recruiting</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="recruiting-order">Order</label>
            <input id="recruiting-order" name="display_order" type="number" step={1} defaultValue={0} className="admin-input" />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="recruiting-note">Internal note</label>
            <input id="recruiting-note" name="note" maxLength={500} className="admin-input" placeholder="Recruiting status, contact, expected launch…" />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm w-full justify-center"><Plus size={15} /> Save coverage</button>
          </div>
        </form>

        {visibleRecruiting.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
            No coming-soon or recruiting countries added yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="py-2 pr-3">Country</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Internal note</th><th className="py-2">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleRecruiting.map((country) => (
                  <tr key={country.country_code}>
                    <td className="py-2.5 pr-3">
                      <p className="font-600 text-navy">{countryDisplayName(country.country_code)}</p>
                      <p className="text-xs text-muted">{country.country_code}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${country.status === "recruiting" ? "bg-amber-100 text-amber-800" : "bg-ice text-navy"}`}>
                        {country.status === "recruiting" ? "Recruiting" : "Coming soon"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-navy">{country.display_order}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted">{country.note || "—"}</td>
                    <td className="py-2.5">
                      <form action={deleteNetworkCountry}>
                        <input type="hidden" name="country_code" value={country.country_code} />
                        <ConfirmSubmitButton
                          message={`Remove ${countryDisplayName(country.country_code)} from recruiting coverage?`}
                          ariaLabel={`Delete ${country.country_code}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-600 text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
