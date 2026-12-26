import { PRICING_TRACKS, type PricingTrack } from "@/lib/pricing";

export function priceInputToCents(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null;
  const cents = Math.round(Number(value) * 100);
  if (!Number.isFinite(cents) || cents <= 0 || cents > 1_000_000) return null;
  return cents;
}

export interface PricingUpdate {
  region_code: string;
  pricing_track: PricingTrack;
  amount_cents: number;
  currency: string;
  updated_at: string;
  updated_by_email: string | null;
}

export function validatePricingInputs({
  regionCodes,
  read,
  updatedByEmail,
  now = new Date().toISOString(),
}: {
  regionCodes: string[];
  read: (key: string) => string;
  updatedByEmail: string | null;
  now?: string;
}): {
  fieldErrors: Record<string, string>;
  updates: PricingUpdate[];
  error?: string;
} {
  const fieldErrors: Record<string, string> = {};
  const updates: PricingUpdate[] = [];
  for (const regionCode of regionCodes) {
    for (const track of PRICING_TRACKS) {
      const field = `price_${regionCode}_${track}`;
      const cents = priceInputToCents(read(field));
      if (cents === null) {
        fieldErrors[field] = "Enter an amount from 0.01 to 10,000 with up to 2 decimals.";
      } else {
        updates.push({
          region_code: regionCode,
          pricing_track: track,
          amount_cents: cents,
          currency: "EUR",
          updated_at: now,
          updated_by_email: updatedByEmail,
        });
      }
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, updates, error: "Please fix the highlighted prices." };
  }
  if (updates.length === 0) {
    return { fieldErrors, updates, error: "No regions are available to price." };
  }
  return { fieldErrors, updates };
}
