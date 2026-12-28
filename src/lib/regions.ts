import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export interface RegionRow {
  code: string;
  name: string;
  sort_order: number;
}

async function loadRegions(): Promise<RegionRow[]> {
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
}

export const getRegions = unstable_cache(loadRegions, ["regions"], {
  tags: ["public", "regions"],
  revalidate: 3600,
});

export function isValidRegion(
  code: string,
  regions: { code: string }[],
): boolean {
  return regions.some((region) => region.code === code);
}
