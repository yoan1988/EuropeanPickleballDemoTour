import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";

export interface RegionRow {
  code: string;
  name: string;
  sort_order: number;
}

export const getRegions = cache(async (): Promise<RegionRow[]> => {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("regions")
    .select("code, name, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Failed to load regions:", error.message);
    return [];
  }
  return (data ?? []) as RegionRow[];
});

export function isValidRegion(
  code: string,
  regions: { code: string }[],
): boolean {
  return regions.some((region) => region.code === code);
}
