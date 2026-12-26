import { getMarketCountries } from "@/lib/event-pricing";
import { getRegions, isValidRegion } from "@/lib/regions";

export async function resolveContactLocation(input: {
  region?: string | null;
  country?: string | null;
  requireCountry?: boolean;
}): Promise<{
  region: string | null;
  country: string | null;
  error?: "country" | "region";
}> {
  const rawRegion = (input.region ?? "").trim();
  const rawCountry = (input.country ?? "").trim();
  if (!rawCountry) {
    if (input.requireCountry) return { region: rawRegion || null, country: null, error: "country" };
    if (rawRegion) {
      const regions = await getRegions();
      if (!isValidRegion(rawRegion, regions)) return { region: null, country: null, error: "region" };
    }
    return { region: rawRegion || null, country: null };
  }
  const countries = await getMarketCountries();
  const matched = countries.find(
    (country) => country.name.trim().toLowerCase() === rawCountry.toLowerCase(),
  );
  if (!matched) return { region: rawRegion || null, country: null, error: "country" };
  const region = rawRegion || matched.region_code || null;
  if (!region || !matched.region_code || region !== matched.region_code) {
    return { region, country: matched.name, error: "region" };
  }
  const regions = await getRegions();
  if (!isValidRegion(region, regions)) return { region, country: matched.name, error: "region" };
  return { region, country: matched.name };
}
