import type { NextRequest } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters } from "@/lib/brand-portal";
import { getRegions } from "@/lib/regions";
import { filterScopedRows, getStaffEffectiveScope } from "@/lib/admin-scope";
import {
  buildTestersCsv,
  filterTesters,
  testerFiltersFromURLSearchParams,
} from "@/lib/tester-filters";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await getCurrentAdminContext();
  if (!context) return new Response("Unauthorized", { status: 401 });

  const filters = testerFiltersFromURLSearchParams(request.nextUrl.searchParams);
  const [rawTesters, brands, regions] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
    getRegions(),
  ]);
  const staffScope = context.role === "staff" ? await getStaffEffectiveScope(context.staff) : null;
  const scopedTesters = filterScopedRows(context, rawTesters, staffScope?.excludedCountries ?? []);
  const rows = filterTesters(scopedTesters, brands, filters);
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const csv = buildTestersCsv(rows, brands, regionNames);
  const date = new Date().toISOString().slice(0, 10);

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="testers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
