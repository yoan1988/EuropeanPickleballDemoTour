import { createAdminClient } from "./supabase/admin";

export const PLAY_STYLES = ["power", "control", "all_court"] as const;
export type PlayStyle = (typeof PLAY_STYLES)[number];

export const PLAY_STYLE_LABEL_KEYS: Record<PlayStyle, string> = {
  power: "playStyle.power",
  control: "playStyle.control",
  all_court: "playStyle.all_court",
};

export const PUBLIC_REVIEW_THRESHOLD = 10;

export interface AdminPaddleFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export const RATING_CRITERIA = [
  { key: "power", labelKey: "ratings.power", descriptionKey: "ratings.powerDescription" },
  { key: "pop", labelKey: "ratings.pop", descriptionKey: "ratings.popDescription" },
  { key: "control", labelKey: "ratings.control", descriptionKey: "ratings.controlDescription" },
  { key: "spin", labelKey: "ratings.spin", descriptionKey: "ratings.spinDescription" },
  { key: "forgiveness", labelKey: "ratings.forgiveness", descriptionKey: "ratings.forgivenessDescription" },
] as const;

export type RatingCriterion = (typeof RATING_CRITERIA)[number]["key"];

export interface ProductRatingSummary {
  reviewCount: number;
  power: number;
  pop: number;
  control: number;
  spin: number;
  forgiveness: number;
  overall: number;
}

export const EMPTY_RATING_SUMMARY: ProductRatingSummary = {
  reviewCount: 0,
  power: 0,
  pop: 0,
  control: 0,
  spin: 0,
  forgiveness: 0,
  overall: 0,
};

export function normalizePlayStyle(value: unknown): PlayStyle | null {
  return typeof value === "string" && (PLAY_STYLES as readonly string[]).includes(value)
    ? (value as PlayStyle)
    : null;
}

export function hasPublicRatings(summary: ProductRatingSummary | null | undefined): boolean {
  return Boolean(summary && summary.reviewCount >= PUBLIC_REVIEW_THRESHOLD);
}

export function normalizeRatingSummary(row: unknown): ProductRatingSummary | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Record<string, unknown>;
  const num = (key: string) => Number(value[key] ?? 0) || 0;
  const reviewCount = Math.max(0, Math.trunc(num("review_count")));
  if (reviewCount === 0) return null;
  return {
    reviewCount,
    power: num("power"),
    pop: num("pop"),
    control: num("control"),
    spin: num("spin"),
    forgiveness: num("forgiveness"),
    overall: num("overall"),
  };
}

export async function getProductRatingSummaries(
  productIds?: string[],
): Promise<Map<string, ProductRatingSummary>> {
  const admin = createAdminClient();
  let query = admin
    .from("product_rating_summaries")
    .select("product_id, review_count, power, pop, control, spin, forgiveness, overall");
  if (productIds) {
    if (productIds.length === 0) return new Map();
    query = query.in("product_id", productIds);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load product ratings:", error.message);
    return new Map();
  }
  const map = new Map<string, ProductRatingSummary>();
  for (const row of (data ?? []) as Array<Record<string, unknown>>) {
    const productId = typeof row.product_id === "string" ? row.product_id : "";
    const summary = normalizeRatingSummary(row);
    if (productId && summary) map.set(productId, summary);
  }
  return map;
}

export function ratingSummaryFor(
  map: Map<string, ProductRatingSummary>,
  productId: string,
): ProductRatingSummary {
  return map.get(productId) ?? EMPTY_RATING_SUMMARY;
}
