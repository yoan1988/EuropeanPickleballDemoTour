import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getContentTranslations } from "@/lib/i18n";
import { countryAllowedByScope, getStaffEffectiveScopes } from "@/lib/admin-scope";
import { getMarketCountries } from "@/lib/event-pricing";
import { WORLD_MAP_PATHS } from "@/lib/world-map-paths";
import type { StaffAccount } from "@/lib/auth";
import type {
  NetworkCountry,
  PublicNetworkCountry,
  PublicNetworkData,
  PublicNetworkManager,
  StaffPublicProfile,
} from "@/lib/types";

export const NETWORK_PUBLISH_THRESHOLD = 3;

const LOCALE_OVERRIDES: Record<string, string> = {
  cnr: "sr-Latn-ME",
  nb: "nb-NO",
};

function intlLocale(locale: string): string {
  return LOCALE_OVERRIDES[locale] ?? locale;
}

export function countryDisplayName(code: string, locale = "en"): string {
  const normalized = code.toUpperCase();
  for (const candidate of [intlLocale(locale), "en"]) {
    try {
      const display = new Intl.DisplayNames([candidate], { type: "region" });
      const name = display.of(normalized);
      if (name && name !== normalized) return name;
    } catch {
      // Try the next fallback locale.
    }
  }
  return normalized;
}

export function networkCountrySuggestions(): { code: string; name: string }[] {
  const codes = new Set(Object.keys(WORLD_MAP_PATHS));
  codes.add("SG");
  codes.add("MT");
  codes.add("BH");
  codes.add("MV");
  codes.add("MU");
  codes.add("SC");
  codes.add("BB");
  codes.add("LC");
  codes.add("VC");
  codes.add("GD");
  codes.add("AG");
  codes.add("DM");
  codes.add("KN");
  codes.add("SM");
  codes.add("MC");
  codes.add("LI");
  codes.add("AD");
  codes.add("VA");
  return Array.from(codes)
    .map((code) => ({ code, name: countryDisplayName(code, "en") }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function effectiveScopeForStaff(
  candidate: Pick<StaffAccount, "id"> & { regions?: string[] | null; countries?: string[] | null; active?: boolean },
  allStaff: StaffAccount[],
) {
  const regions = Array.from(new Set(candidate.regions ?? []));
  const countries = Array.from(
    new Set((candidate.countries ?? []).map((country) => country.trim()).filter(Boolean)),
  );
  if (countries.length > 0) {
    return { regions, countries, excludedCountries: [] as string[] };
  }
  const excludedCountries = Array.from(
    new Set(
      allStaff
        .filter((member) => member.active && member.id !== candidate.id)
        .flatMap((member) => member.countries ?? [])
        .map((country) => country.trim())
        .filter(Boolean),
    ),
  );
  return { regions, countries: [], excludedCountries };
}

export function coveredCountryCodes(
  scope: ReturnType<typeof effectiveScopeForStaff>,
  countries: { code: string; name: string; region_code: string | null }[],
): string[] {
  return countries
    .filter((country) => countryAllowedByScope(scope, country))
    .map((country) => country.code);
}

async function loadPublishedNetworkData(locale: string): Promise<PublicNetworkData> {
  const admin = createAdminClient();
  const [staffRes, profilesRes, countriesRes, markets] = await Promise.all([
    admin
      .from("staff_users")
      .select("id, user_id, email, regions, countries, active, created_at")
      .eq("active", true),
    admin
      .from("staff_public_profiles")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("display_order", { ascending: true })
      .order("published_at", { ascending: false }),
    admin
      .from("network_countries")
      .select("*")
      .order("display_order", { ascending: true })
      .order("country_code", { ascending: true }),
    getMarketCountries(),
  ]);
  if (staffRes.error) console.error("Failed to load network staff:", staffRes.error.message);
  if (profilesRes.error) console.error("Failed to load public staff profiles:", profilesRes.error.message);
  if (countriesRes.error) console.error("Failed to load network countries:", countriesRes.error.message);

  const activeStaff = (staffRes.data ?? []) as StaffAccount[];
  const profiles = (profilesRes.data ?? []) as StaffPublicProfile[];
  const countryRows = (countriesRes.data ?? []) as NetworkCountry[];
  const scopeMap = await getStaffEffectiveScopes(activeStaff);
  const staffById = new Map(activeStaff.map((member) => [member.id, member]));

  let profileBios = new Map<string, string>();
  if (locale !== "en" && profiles.length > 0) {
    const lookup = await getContentTranslations(locale);
    profileBios = new Map(
      profiles.map((profile) => {
        const translated = lookup.get(`staff_public_profile:${profile.staff_id}:bio`);
        return [profile.staff_id, translated?.trim() || profile.bio];
      }),
    );
  }

  const now = Date.now();
  const managers: PublicNetworkManager[] = [];
  const coveredByManager = new Map<string, string[]>();
  const assignments = new Map<string, string>();

  for (const profile of profiles) {
    const staff = staffById.get(profile.staff_id);
    if (!staff || !staff.active || !profile.photo_url) continue;
    const scope = scopeMap.get(staff.id);
    if (!scope) continue;
    const coveredCodes = coveredCountryCodes(scope, markets);
    if (coveredCodes.length === 0) continue;
    const manager: PublicNetworkManager = {
      id: staff.id,
      full_name: profile.public_name,
      country_code: coveredCodes[0],
      country_name: countryDisplayName(coveredCodes[0], locale),
      role_title: "Country Manager",
      bio: profileBios.get(staff.id) ?? profile.bio,
      photo_url: profile.photo_url,
      is_new: Boolean(profile.published_at && now - new Date(profile.published_at).getTime() <= 14 * 86_400_000),
      is_featured: profile.is_featured,
    };
    const owned: string[] = [];
    for (const code of coveredCodes) {
      if (!assignments.has(code)) {
        assignments.set(code, staff.id);
        owned.push(code);
      }
    }
    if (owned.length > 0) {
      managers.push(manager);
      coveredByManager.set(staff.id, owned);
    }
  }

  const marketsByCode = new Map(markets.map((country) => [country.code, country]));
  const countries: PublicNetworkCountry[] = [];
  for (const manager of managers) {
    const ownedCodes = [...(coveredByManager.get(manager.id) ?? [])].sort((a, b) => {
      const nameA = countryDisplayName(a, locale);
      const nameB = countryDisplayName(b, locale);
      return nameA.localeCompare(nameB, locale);
    });
    for (const code of ownedCodes) {
      const market = marketsByCode.get(code);
      if (!market) continue;
      countries.push({
        country_code: code,
        country_name: countryDisplayName(code, locale),
        status: "active",
        manager_id: manager.id,
      });
    }
  }
  const activeCodes = new Set(countries.map((country) => country.country_code));
  const staffCoveredCodes = new Set(
    activeStaff.flatMap((member) => {
      const scope = scopeMap.get(member.id);
      return scope ? coveredCountryCodes(scope, markets) : [];
    }),
  );
  for (const row of countryRows) {
    if (activeCodes.has(row.country_code) || staffCoveredCodes.has(row.country_code)) continue;
    countries.push({
      country_code: row.country_code,
      country_name: countryDisplayName(row.country_code, locale),
      status: row.status,
      manager_id: null,
    });
  }

  const timestamps = [
    ...profiles.map((profile) => profile.updated_at ?? profile.published_at),
    ...countryRows.map((row) => row.updated_at),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime())
    .filter((value) => Number.isFinite(value));
  const lastUpdated = timestamps.length > 0 ? new Date(Math.max(...timestamps)).toISOString() : null;

  return {
    managers,
    countries,
    activeCount: managers.length,
    countriesCovered: countries.filter((country) => country.status === "active").length,
    soonCount: countries.filter((country) => country.status !== "active").length,
    lastUpdated,
  };
}

const getPublishedNetworkDataCached = unstable_cache(
  loadPublishedNetworkData,
  ["published-network"],
  {
    tags: ["public", "network"],
    revalidate: 3600,
  },
);

export function getPublicNetworkData(locale = "en"): Promise<PublicNetworkData> {
  return getPublishedNetworkDataCached(locale);
}
