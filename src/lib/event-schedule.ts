import type { EventCategory } from "@/lib/types";

export type EventDisplayStatus = "past" | "upcoming" | "completed" | "cancelled";
export type EventStatusFilter = "all" | EventDisplayStatus;
export type EventCategoryFilter = "all" | EventCategory;

export interface EventFilterState {
  category: EventCategoryFilter;
  status: EventStatusFilter;
  region: string;
  country: string;
}

export interface EventFilterable {
  category: EventCategory | string;
  status: string;
  start_date: string;
  end_date?: string | null;
  region: string | null;
  country: string | null;
}

export interface CountryOption {
  name: string;
  region: string;
}

export const SITE_TIME_ZONE = "Europe/Paris";

export const EMPTY_EVENT_FILTERS: EventFilterState = {
  category: "all",
  status: "all",
  region: "all",
  country: "all",
};

export const EVENT_FILTER_KEYS = ["category", "status", "region", "country"] as const;

export const EVENT_CATEGORY_OPTIONS: { value: EventCategoryFilter; label: string }[] = [
  { value: "all", label: "All categories" },
  { value: "TOURNAMENT", label: "Tournament" },
  { value: "CLUB_DEMO", label: "Club Demo" },
];

export const EVENT_STATUS_OPTIONS: { value: EventStatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "past", label: "Past event" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Canceled" },
];

export const EVENT_STATUS_LABELS: Record<EventDisplayStatus, string> = {
  past: "Past event",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Canceled",
};

export const EVENT_STATUS_BADGE_STYLES: Record<EventDisplayStatus, string> = {
  past: "bg-slate-100 text-slate-600",
  upcoming: "bg-emerald-100 text-emerald-700",
  completed: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-700",
};

export function getTodayIso(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SITE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getEventDisplayStatus(
  event: Pick<EventFilterable, "status" | "start_date" | "end_date">,
  todayIso: string,
): EventDisplayStatus {
  if (event.status === "cancelled") return "cancelled";
  if (event.status === "completed") return "completed";
  const endDate = event.end_date || event.start_date;
  if (endDate && endDate < todayIso) return "past";
  return "upcoming";
}

export function parseEventCategoryFilter(value: unknown): EventCategoryFilter {
  return value === "TOURNAMENT" || value === "CLUB_DEMO" ? value : "all";
}

export function parseEventStatusFilter(value: unknown): EventStatusFilter {
  return value === "past" ||
    value === "upcoming" ||
    value === "completed" ||
    value === "cancelled"
    ? value
    : "all";
}

export function normalizeSavedEventCategory(value: unknown): EventCategoryFilter {
  if (value === "tournaments") return "TOURNAMENT";
  if (value === "club") return "CLUB_DEMO";
  return parseEventCategoryFilter(value);
}

export function normalizeCountry(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function toUrlSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): URLSearchParams {
  if (input instanceof URLSearchParams) return input;
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(input)) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  }
  return params;
}

function cleanFilterValue(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "all";
}

export function readEventFilters(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
  fallback?: Partial<EventFilterState>,
): EventFilterState {
  const params = toUrlSearchParams(input);
  return {
    category: parseEventCategoryFilter(params.get("category") ?? fallback?.category ?? "all"),
    status: parseEventStatusFilter(params.get("status") ?? fallback?.status ?? "all"),
    region: cleanFilterValue(params.get("region") ?? fallback?.region),
    country: cleanFilterValue(params.get("country") ?? fallback?.country),
  };
}

export function normalizeEventFilters(
  filters: EventFilterState,
  regionCodes: string[],
  countries: CountryOption[],
): EventFilterState {
  const region =
    filters.region !== "all" && regionCodes.includes(filters.region) ? filters.region : "all";
  const countryKey = normalizeCountry(filters.country);
  const matchedCountry =
    countryKey && countryKey !== "all"
      ? countries.find(
          (country) =>
            normalizeCountry(country.name) === countryKey &&
            (region === "all" || country.region === region),
        )
      : undefined;
  return {
    category: parseEventCategoryFilter(filters.category),
    status: parseEventStatusFilter(filters.status),
    region,
    country: matchedCountry?.name ?? "all",
  };
}

export function filterEvents<T extends EventFilterable>(
  events: T[],
  filters: EventFilterState,
  todayIso: string,
): T[] {
  const countryKey = normalizeCountry(filters.country);
  return events.filter((event) => {
    if (filters.category !== "all" && event.category !== filters.category) return false;
    if (filters.status !== "all" && getEventDisplayStatus(event, todayIso) !== filters.status) {
      return false;
    }
    if (filters.region !== "all" && event.region !== filters.region) return false;
    if (countryKey && countryKey !== "all" && normalizeCountry(event.country) !== countryKey) {
      return false;
    }
    return true;
  });
}

export function parseScheduleView(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): "list" | "calendar" {
  return toUrlSearchParams(input).get("view") === "calendar" ? "calendar" : "list";
}

export function parseScheduleMonth(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): string | null {
  const month = toUrlSearchParams(input).get("month");
  return month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : null;
}

export function parseBrandScope(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): "all" | "mine" {
  return toUrlSearchParams(input).get("scope") === "mine" ? "mine" : "all";
}

export function buildCountryOptions(
  events: Pick<EventFilterable, "country" | "region">[],
): CountryOption[] {
  const seen = new Map<string, CountryOption>();
  for (const event of events) {
    const name = (event.country ?? "").trim();
    const region = (event.region ?? "").trim();
    if (!name || !region) continue;
    const key = `${normalizeCountry(name)}::${region}`;
    if (!seen.has(key)) seen.set(key, { name, region });
  }
  return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function buildScheduleHref(
  pathname: string,
  current: URLSearchParams | string,
  updates: Record<string, string | null | undefined>,
): string {
  const params = new URLSearchParams(typeof current === "string" ? current : current.toString());
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === undefined || value === "" || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function safeInternalReturn(
  value: unknown,
  allowedPrefixes: string[],
  fallback: string,
): string {
  if (typeof value !== "string") return fallback;
  const candidate = value.trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }
  if (!allowedPrefixes.some((prefix) => candidate === prefix || candidate.startsWith(`${prefix}?`) || candidate.startsWith(`${prefix}/`))) {
    return fallback;
  }
  return candidate;
}
