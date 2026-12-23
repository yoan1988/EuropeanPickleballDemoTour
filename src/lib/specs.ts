export const SPEC_FIELDS = [
  { key: "thickness", label: "Thickness", placeholder: "16 mm" },
  { key: "weight", label: "Weight", placeholder: "8.0 oz" },
  { key: "length", label: "Length", placeholder: "16.5 in" },
  { key: "width", label: "Width", placeholder: "7.5 in" },
  { key: "grip", label: "Grip circumference", placeholder: "4.25 in" },
  { key: "core", label: "Core material", placeholder: "e.g. polymer honeycomb" },
  { key: "surface", label: "Surface material", placeholder: "e.g. carbon fiber" },
] as const;

export type SpecKey = (typeof SPEC_FIELDS)[number]["key"];

export function normalizeSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const record = value as Record<string, unknown>;
  const result: Record<string, string> = {};
  for (const field of SPEC_FIELDS) {
    const raw = record[field.key];
    if (typeof raw === "string" && raw.trim()) {
      result[field.key] = raw.trim().slice(0, 160);
    }
  }
  return result;
}

export function specLabel(key: string): string {
  return SPEC_FIELDS.find((field) => field.key === key)?.label ?? key;
}
