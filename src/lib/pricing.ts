export type PricingTrack = "tournament_demo" | "club_demo";

export const PRICING_TRACKS: PricingTrack[] = [
  "tournament_demo",
  "club_demo",
];

export const PRICING_TRACK_LABELS: Record<PricingTrack, string> = {
  tournament_demo: "Tournament Demo",
  club_demo: "Club Demo",
};

export function pricingTrackForCategory(category: string): PricingTrack {
  return category === "CLUB_DEMO" ? "club_demo" : "tournament_demo";
}

export function formatEuros(cents: number, currency = "EUR"): string {
  const units = cents / 100;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: units % 1 === 0 ? 0 : 2,
  }).format(units);
}
