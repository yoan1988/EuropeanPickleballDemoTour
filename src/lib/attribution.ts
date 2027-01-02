export type OfferCodeType = "attribution" | "discount" | "perk";

export function normalizeOfferCodeType(value: unknown): OfferCodeType {
  return value === "attribution" || value === "perk" ? value : "discount";
}

export function fallbackAttributionCode(brandSlugOrId: string): string {
  const slug = String(brandSlugOrId || "BRAND")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `PDT-${slug || "BRAND"}-TEST`;
}

export function pickAttributionCode(
  offers: { code: string; code_type?: string | null }[],
  brandSlugOrId: string,
): string {
  const configured = offers.find(
    (offer) => normalizeOfferCodeType(offer.code_type) === "attribution",
  );
  return configured?.code || fallbackAttributionCode(brandSlugOrId);
}
