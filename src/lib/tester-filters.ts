import type { Brand, Tester } from "./types";

export interface TesterFilters {
  q: string;
  event: string;
  region: string;
  country: string;
  tag: string;
  from: string;
  to: string;
  brandIds: string[];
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
  return {
    q: first(params.q).trim(),
    event: first(params.event).trim(),
    region: first(params.region).trim(),
    country: first(params.country).trim(),
    tag: first(params.tag).trim(),
    from: first(params.from).trim(),
    to: first(params.to).trim(),
    brandIds: toBrandIds(params.brand),
  };
}

export function testerFiltersFromURLSearchParams(
  params: URLSearchParams,
): TesterFilters {
  return {
    q: (params.get("q") ?? "").trim(),
    event: (params.get("event") ?? "").trim(),
    region: (params.get("region") ?? "").trim(),
    country: (params.get("country") ?? "").trim(),
    tag: (params.get("tag") ?? "").trim(),
    from: (params.get("from") ?? "").trim(),
    to: (params.get("to") ?? "").trim(),
    brandIds: Array.from(new Set(params.getAll("brand").filter(Boolean))),
  };
}

export function testerFiltersToQuery(filters: TesterFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.event) params.set("event", filters.event);
  if (filters.region) params.set("region", filters.region);
  if (filters.country) params.set("country", filters.country);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  for (const id of filters.brandIds) params.append("brand", id);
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

  return testers.filter((tester) => {
    if (filters.event === "__none__") {
      if (tester.event_id) return false;
    } else if (filters.event && tester.event_id !== filters.event) {
      return false;
    }
    if (filters.region && tester.region !== filters.region) return false;
    if (filters.country && tester.country !== filters.country) return false;
    if (filters.tag && !(tester.tags ?? []).includes(filters.tag)) return false;

    const submittedDate = tester.created_at.slice(0, 10);
    if (filters.from && submittedDate < filters.from) return false;
    if (filters.to && submittedDate > filters.to) return false;

    if (
      selectedBrands.size > 0 &&
      !tester.brand_ids.some((id) => selectedBrands.has(id))
    ) {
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
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function buildTestersCsv(
  testers: Tester[],
  brands: Brand[],
  regionNames: Record<string, string> = {},
): string {
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const header = [
    "Full name",
    "Email",
    "Phone",
    "Region",
    "Country",
    "City",
    "Brands",
    "Event",
    "Event date",
    "Marketing consent",
    "Submitted at",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const tester of testers) {
    lines.push(
      [
        tester.full_name,
        tester.email,
        tester.phone ?? "",
        tester.region ? regionNames[tester.region] ?? tester.region : "",
        tester.country,
        tester.city,
        tester.brand_ids
          .map((id) => brandNameById.get(id) ?? id)
          .join("; "),
        tester.events?.title ?? "",
        tester.events?.start_date ?? "",
        tester.consent_marketing ? "Yes" : "No",
        tester.created_at,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}
