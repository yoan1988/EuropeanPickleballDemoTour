import { createAdminClient } from "@/lib/supabase/admin";
import {
  PRICING_TRACKS,
  pricingTrackForCategory,
  type PricingTrack,
} from "@/lib/pricing";

export interface RegionPricing {
  regionCode: string;
  regionName: string;
  tournamentCents: number | null;
  clubCents: number | null;
  currency: string;
  updatedAt: string | null;
}

export interface EventPricingMap {
  [key: string]: number;
}

export interface MarketCountry {
  code: string;
  name: string;
  region_code: string | null;
}

export function pricingKey(region: string, track: PricingTrack): string {
  return `${region}:${track}`;
}

export async function getMarketCountries(): Promise<MarketCountry[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("market_countries")
    .select("code, name, region_code")
    .order("name", { ascending: true });
  if (error) {
    console.error("Failed to load market countries:", error.message);
    return [];
  }
  return (data ?? []) as MarketCountry[];
}

export async function getEventPricingData(): Promise<{
  rows: RegionPricing[];
  map: EventPricingMap;
}> {
  const admin = createAdminClient();
  const [regionsRes, pricingRes] = await Promise.all([
    admin
      .from("regions")
      .select("code, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    admin
      .from("event_pricing")
      .select("region_code, pricing_track, amount_cents, currency, updated_at"),
  ]);
  if (regionsRes.error) console.error("Failed to load pricing regions:", regionsRes.error.message);
  if (pricingRes.error) console.error("Failed to load event pricing:", pricingRes.error.message);
  const pricingRows = (pricingRes.data ?? []) as {
    region_code: string;
    pricing_track: PricingTrack;
    amount_cents: number;
    currency: string;
    updated_at: string;
  }[];
  const pricingByKey = new Map(
    pricingRows.map((row) => [pricingKey(row.region_code, row.pricing_track), row]),
  );
  const map: EventPricingMap = {};
  for (const row of pricingRows) {
    map[pricingKey(row.region_code, row.pricing_track)] = row.amount_cents;
  }
  const rows: RegionPricing[] = ((regionsRes.data ?? []) as {
    code: string;
    name: string;
  }[]).map((region) => {
    const tournament = pricingByKey.get(pricingKey(region.code, "tournament_demo"));
    const club = pricingByKey.get(pricingKey(region.code, "club_demo"));
    return {
      regionCode: region.code,
      regionName: region.name,
      tournamentCents: tournament?.amount_cents ?? null,
      clubCents: club?.amount_cents ?? null,
      currency: tournament?.currency ?? club?.currency ?? "EUR",
      updatedAt: tournament?.updated_at ?? club?.updated_at ?? null,
    };
  });
  return { rows, map };
}

export async function getEventPriceFor(
  region: string,
  category: string,
): Promise<{ track: PricingTrack; amountCents: number; currency: string } | null> {
  if (!region) return null;
  const track = pricingTrackForCategory(category);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("event_pricing")
    .select("amount_cents, currency")
    .eq("region_code", region)
    .eq("pricing_track", track)
    .maybeSingle();
  if (error) {
    console.error("Failed to resolve event price:", error.message);
    return null;
  }
  const row = data as { amount_cents: number; currency: string } | null;
  if (!row) return null;
  return { track, amountCents: row.amount_cents, currency: row.currency };
}

export function availablePricingTracks(track: string): boolean {
  return PRICING_TRACKS.includes(track as PricingTrack);
}

export async function resolveMarketCountry(value: string): Promise<MarketCountry | null> {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  const countries = await getMarketCountries();
  return countries.find((country) => country.name.trim().toLowerCase() === normalized) ?? null;
}
