import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getContentTranslations, localizeRecords } from "@/lib/i18n";
import { WORLD_MAP_PATHS } from "@/lib/world-map-paths";
import type {
  NetworkCountry,
  NetworkManager,
  PublicNetworkCountry,
  PublicNetworkData,
  PublicNetworkManager,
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

async function loadPublishedNetworkData(locale: string): Promise<PublicNetworkData> {
  const admin = createAdminClient();
  const [managersRes, countriesRes] = await Promise.all([
    admin
      .from("network_managers")
      .select("*")
      .eq("status", "published")
      .order("is_featured", { ascending: false })
      .order("display_order", { ascending: true })
      .order("published_at", { ascending: false })
      .order("full_name", { ascending: true }),
    admin
      .from("network_countries")
      .select("*")
      .order("display_order", { ascending: true })
      .order("country_code", { ascending: true }),
  ]);
  if (managersRes.error) console.error("Failed to load network managers:", managersRes.error.message);
  if (countriesRes.error) console.error("Failed to load network countries:", countriesRes.error.message);

  let managers = (managersRes.data ?? []) as NetworkManager[];
  if (locale !== "en" && managers.length > 0) {
    const lookup = await getContentTranslations(locale);
    managers = localizeRecords(lookup, "network_manager", managers, ["bio", "role_title"]);
  }
  const countryRows = (countriesRes.data ?? []) as NetworkCountry[];

  const now = Date.now();
  const publicManagers: PublicNetworkManager[] = managers
    .filter((manager) => Boolean(manager.photo_url))
    .map((manager) => ({
      id: manager.id,
      full_name: manager.full_name,
      country_code: manager.country_code,
      country_name: countryDisplayName(manager.country_code, locale),
      role_title: manager.role_title,
      bio: manager.bio,
      photo_url: manager.photo_url as string,
      is_new: Boolean(manager.published_at && now - new Date(manager.published_at).getTime() <= 14 * 86_400_000),
      is_featured: manager.is_featured,
    }));

  const activeCodes = new Set(publicManagers.map((manager) => manager.country_code));
  const countries: PublicNetworkCountry[] = publicManagers.map((manager) => ({
    country_code: manager.country_code,
    country_name: manager.country_name,
    status: "active",
    manager_id: manager.id,
  }));
  for (const row of countryRows) {
    if (activeCodes.has(row.country_code)) continue;
    countries.push({
      country_code: row.country_code,
      country_name: countryDisplayName(row.country_code, locale),
      status: row.status,
      manager_id: null,
    });
  }

  const timestamps = [
    ...managers.map((manager) => manager.updated_at ?? manager.published_at),
    ...countryRows.map((row) => row.updated_at),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime())
    .filter((value) => Number.isFinite(value));
  const lastUpdated = timestamps.length > 0 ? new Date(Math.max(...timestamps)).toISOString() : null;

  return {
    managers: publicManagers,
    countries,
    activeCount: publicManagers.length,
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

export async function getAdminNetworkData(): Promise<{
  managers: NetworkManager[];
  countries: NetworkCountry[];
}> {
  const admin = createAdminClient();
  const [managersRes, countriesRes] = await Promise.all([
    admin
      .from("network_managers")
      .select("*")
      .order("status", { ascending: true })
      .order("display_order", { ascending: true })
      .order("updated_at", { ascending: false }),
    admin
      .from("network_countries")
      .select("*")
      .order("display_order", { ascending: true })
      .order("country_code", { ascending: true }),
  ]);
  if (managersRes.error) throw new Error(managersRes.error.message);
  if (countriesRes.error) throw new Error(countriesRes.error.message);
  return {
    managers: (managersRes.data ?? []) as NetworkManager[],
    countries: (countriesRes.data ?? []) as NetworkCountry[],
  };
}

export async function getAdminNetworkManager(id: string): Promise<NetworkManager | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("network_managers").select("*").eq("id", id).maybeSingle();
  return (data as NetworkManager | null) ?? null;
}
