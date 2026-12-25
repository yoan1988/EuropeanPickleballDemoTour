import type { AdminContext } from "@/lib/auth";

export function staffScopeAllows(
  staff: { regions?: string[] | null; countries?: string[] | null } | null | undefined,
  record: { region?: string | null; country?: string | null },
): boolean {
  if (!staff) return false;
  const regions = staff.regions ?? [];
  const countries = staff.countries ?? [];
  if (!record.region || !regions.includes(record.region)) return false;
  if (countries.length > 0 && (!record.country || !countries.includes(record.country))) {
    return false;
  }
  return true;
}

export function scopeAllowed(
  context: AdminContext,
  record: { region?: string | null; country?: string | null },
): boolean {
  if (context.role === "admin") return true;
  return staffScopeAllows(context.staff, record);
}

export function filterScopedRows<T extends { region?: string | null; country?: string | null }>(
  context: AdminContext,
  rows: T[],
): T[] {
  if (context.role === "admin") return rows;
  return rows.filter((row) => scopeAllowed(context, row));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyScope(query: any, context: AdminContext): any {
  if (context.role === "admin") return query;
  const staff = context.staff;
  const regions = staff?.regions ?? [];
  const countries = staff?.countries ?? [];
  if (regions.length === 0) return query.eq("id", "00000000-0000-0000-0000-000000000000");
  let scoped = query.in("region", regions);
  if (countries.length > 0) scoped = scoped.in("country", countries);
  return scoped;
}
