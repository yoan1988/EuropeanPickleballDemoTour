import type { AdminContext, StaffAccount } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export interface StaffEffectiveScope {
  regions: string[];
  countries: string[];
  excludedCountries: string[];
}

function normalizeCountry(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function uniqueCountries(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const countries: string[] = [];
  for (const value of values) {
    const name = (value ?? "").trim();
    if (!name) continue;
    const key = normalizeCountry(name);
    if (seen.has(key)) continue;
    seen.add(key);
    countries.push(name);
  }
  return countries;
}

export function countryAllowedByScope(
  scope: StaffEffectiveScope,
  country: { name: string; region_code: string | null },
): boolean {
  if (!country.region_code || !scope.regions.includes(country.region_code)) return false;
  const key = normalizeCountry(country.name);
  if (scope.countries.length > 0) {
    return scope.countries.some((value) => normalizeCountry(value) === key);
  }
  return !scope.excludedCountries.some((value) => normalizeCountry(value) === key);
}

export function staffScopeAllowsWithScope(
  scope: StaffEffectiveScope,
  record: { region?: string | null; country?: string | null },
): boolean {
  if (!record.region || !scope.regions.includes(record.region)) return false;
  const countryKey = normalizeCountry(record.country);
  if (scope.countries.length > 0) {
    if (!countryKey) return false;
    return scope.countries.some((value) => normalizeCountry(value) === countryKey);
  }
  if (countryKey && scope.excludedCountries.some((value) => normalizeCountry(value) === countryKey)) {
    return false;
  }
  return true;
}

type StaffScopeInput = Pick<StaffAccount, "id"> & {
  regions?: string[] | null;
  countries?: string[] | null;
};

export async function getStaffEffectiveScopes(
  staffList: StaffScopeInput[],
): Promise<Map<string, StaffEffectiveScope>> {
  const map = new Map<string, StaffEffectiveScope>();
  if (staffList.length === 0) return map;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_users")
    .select("id, countries, active")
    .eq("active", true);
  if (error) console.error("Failed to load staff country overrides:", error.message);
  const activeOverrides = ((data ?? []) as { id: string; countries: string[] | null }[]).map(
    (row) => ({ id: row.id, countries: uniqueCountries(row.countries ?? []) }),
  );
  for (const staff of staffList) {
    const regions = Array.from(new Set(staff.regions ?? []));
    const countries = uniqueCountries(staff.countries ?? []);
    if (countries.length > 0) {
      map.set(staff.id, { regions, countries, excludedCountries: [] });
      continue;
    }
    const excludedCountries = uniqueCountries(
      activeOverrides
        .filter((row) => row.id !== staff.id)
        .flatMap((row) => row.countries),
    );
    map.set(staff.id, { regions, countries: [], excludedCountries });
  }
  return map;
}

export async function getStaffEffectiveScope(
  staff: StaffScopeInput | null | undefined,
): Promise<StaffEffectiveScope> {
  if (!staff) return { regions: [], countries: [], excludedCountries: [] };
  const regions = Array.from(new Set(staff.regions ?? []));
  const countries = uniqueCountries(staff.countries ?? []);
  if (countries.length > 0) {
    return { regions, countries, excludedCountries: [] };
  }
  if (!staff.id) return { regions, countries: [], excludedCountries: [] };
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_users")
    .select("id, countries")
    .eq("active", true)
    .neq("id", staff.id);
  if (error) {
    console.error("Failed to load staff country overrides:", error.message);
    return { regions, countries: [], excludedCountries: [] };
  }
  const excluded = uniqueCountries(
    ((data ?? []) as { countries: string[] | null }[]).flatMap((row) => row.countries ?? []),
  );
  return { regions, countries: [], excludedCountries: excluded };
}

export function staffScopeAllows(
  staff: { regions?: string[] | null; countries?: string[] | null } | null | undefined,
  record: { region?: string | null; country?: string | null },
  excludedCountries: string[] = [],
): boolean {
  if (!staff) return false;
  return staffScopeAllowsWithScope(
    {
      regions: staff.regions ?? [],
      countries: uniqueCountries(staff.countries ?? []),
      excludedCountries: uniqueCountries(excludedCountries),
    },
    record,
  );
}

export function scopeAllowed(
  context: AdminContext,
  record: { region?: string | null; country?: string | null },
  excludedCountries: string[] = [],
): boolean {
  if (context.role === "admin") return true;
  return staffScopeAllows(context.staff, record, excludedCountries);
}

export function filterScopedRows<T extends { region?: string | null; country?: string | null }>(
  context: AdminContext,
  rows: T[],
  excludedCountries: string[] = [],
): T[] {
  if (context.role === "admin") return rows;
  return rows.filter((row) => scopeAllowed(context, row, excludedCountries));
}

export const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

// Enquiries are assigned explicitly to one staff member (admins see all).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyEnquiryScope(query: any, context: AdminContext): any {
  if (context.role === "admin") return query;
  const staffId = context.staff?.id;
  if (!staffId) return query.eq("id", EMPTY_UUID);
  return query.eq("assigned_staff_id", staffId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyScope(query: any, context: AdminContext, excludedCountries: string[] = []): any {
  if (context.role === "admin") return query;
  const staff = context.staff;
  const regions = staff?.regions ?? [];
  const countries = uniqueCountries(staff?.countries ?? []);
  if (regions.length === 0) return query.eq("id", EMPTY_UUID);
  let scoped = query.in("region", regions);
  if (countries.length > 0) {
    scoped = scoped.in("country", countries);
  } else if (excludedCountries.length > 0) {
    const list = uniqueCountries(excludedCountries)
      .map((country) => `"${country.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`)
      .join(",");
    scoped = scoped.not("country", "in", `(${list})`);
  }
  return scoped;
}
