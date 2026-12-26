import type { Brand, Tester } from "./types";
import { buildCsv } from "./csv";

export interface TesterFilters {
  q: string;
  event: string;
  region: string;
  country: string;
  from: string;
  to: string;
  locale: string;
  hasPhone: "" | "yes" | "no";
  consent: "" | "yes" | "no";
  brandIds: string[];
  sort: "newest" | "oldest" | "name" | "event_date";
}

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function toBrandIds(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return Array.from(new Set(value.filter(Boolean)));
  return value ? [value] : [];
}

export function parseTesterFilters(params: SearchParamsRecord): TesterFilters {
  const hasPhone = first(params.has_phone);
  const consent = first(params.consent);
  const sort = first(params.sort);
  return {
    q: first(params.q).trim(),
    event: first(params.event).trim(),
    region: first(params.region).trim(),
    country: first(params.country).trim(),
    from: first(params.from).trim(),
    to: first(params.to).trim(),
    locale: first(params.locale).trim(),
    hasPhone: hasPhone === "yes" || hasPhone === "no" ? hasPhone : "",
    consent: consent === "yes" || consent === "no" ? consent : "",
    brandIds: toBrandIds(params.brand),
    sort: sort === "oldest" || sort === "name" || sort === "event_date" ? sort : "newest",
  };
}

export function testerFiltersFromURLSearchParams(params: URLSearchParams): TesterFilters {
  const hasPhone = params.get("has_phone") ?? "";
  const consent = params.get("consent") ?? "";
  const sort = params.get("sort") ?? "";
  return {
    q: (params.get("q") ?? "").trim(),
    event: (params.get("event") ?? "").trim(),
    region: (params.get("region") ?? "").trim(),
    country: (params.get("country") ?? "").trim(),
    from: (params.get("from") ?? "").trim(),
    to: (params.get("to") ?? "").trim(),
    locale: (params.get("locale") ?? "").trim(),
    hasPhone: hasPhone === "yes" || hasPhone === "no" ? hasPhone : "",
    consent: consent === "yes" || consent === "no" ? consent : "",
    brandIds: Array.from(new Set(params.getAll("brand").filter(Boolean))),
    sort: sort === "oldest" || sort === "name" || sort === "event_date" ? sort : "newest",
  };
}

export function testerFiltersToQuery(filters: TesterFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.event) params.set("event", filters.event);
  if (filters.region) params.set("region", filters.region);
  if (filters.country) params.set("country", filters.country);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.locale) params.set("locale", filters.locale);
  if (filters.hasPhone) params.set("has_phone", filters.hasPhone);
  if (filters.consent) params.set("consent", filters.consent);
  for (const id of filters.brandIds) params.append("brand", id);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return params.toString();
}

export function filterTesters(
  testers: Tester[],
  brands: Brand[],
  filters: TesterFilters,
): Tester[] {
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const selectedBrands = new Set(filters.brandIds);
  const query = filters.q.toLowerCase();

  const filtered = testers.filter((tester) => {
    if (filters.event) {
      if (filters.event === "__none__") {
        if (tester.event_id) return false;
      } else if (filters.event === "__upcoming__") {
        if (tester.events?.status !== "upcoming") return false;
      } else if (filters.event === "__completed__") {
        if (tester.events?.status !== "completed") return false;
      } else if (tester.event_id !== filters.event) {
        return false;
      }
    }
    if (filters.region === "__none__") {
      if (tester.region) return false;
    } else if (filters.region && tester.region !== filters.region) {
      return false;
    }
    if (filters.country && tester.country !== filters.country) return false;

    const submittedDate = tester.created_at.slice(0, 10);
    if (filters.from && submittedDate < filters.from) return false;
    if (filters.to && submittedDate > filters.to) return false;
    if (filters.locale && (tester.locale ?? "en") !== filters.locale) return false;
    if (filters.hasPhone === "yes" && !tester.phone) return false;
    if (filters.hasPhone === "no" && tester.phone) return false;
    if (filters.consent === "yes" && !tester.consent_marketing) return false;
    if (filters.consent === "no" && tester.consent_marketing) return false;

    if (selectedBrands.size > 0 && !tester.brand_ids.some((id) => selectedBrands.has(id))) {
      return false;
    }

    if (query) {
      const haystack = [
        tester.full_name,
        tester.email,
        tester.phone ?? "",
        tester.city,
        tester.country,
        tester.region ?? "",
        tester.events?.title ?? "",
        ...tester.brand_ids.map((id) => brandNameById.get(id) ?? ""),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (filters.sort === "oldest") {
    sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else if (filters.sort === "name") {
    sorted.sort((a, b) => a.full_name.localeCompare(b.full_name));
  } else if (filters.sort === "event_date") {
    sorted.sort((a, b) => (a.events?.start_date ?? "9999-12-31").localeCompare(b.events?.start_date ?? "9999-12-31"));
  } else {
    sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return sorted;
}

export function buildTestersCsv(
  testers: Tester[],
  brands: Brand[],
  regionNames: Record<string, string> = {},
): string {
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const rows: unknown[][] = [[
    "ID",
    "Full name",
    "Email",
    "Phone",
    "Region",
    "Country",
    "City",
    "Brands",
    "Event",
    "Event date",
    "Event status",
    "Language",
    "Marketing consent",
    "Consent at",
    "Submitted at",
  ]];
  for (const tester of testers) {
    rows.push([
      tester.id,
      tester.full_name,
      tester.email,
      tester.phone ?? "",
      tester.region ? regionNames[tester.region] ?? tester.region : "",
      tester.country,
      tester.city,
      tester.brand_ids.map((id) => brandNameById.get(id) ?? id).join("; "),
      tester.events?.title ?? "",
      tester.events?.start_date ?? "",
      tester.events?.status ?? "",
      tester.locale ?? "en",
      tester.consent_marketing ? "Yes" : "No",
      tester.consent_at ?? "",
      tester.created_at,
    ]);
  }
  return buildCsv(rows);
}
