import type { NextRequest } from "next/server";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters } from "@/lib/brand-portal";
import { getRegions } from "@/lib/regions";
import {
  buildTestersCsv,
  filterTesters,
  testerFiltersFromURLSearchParams,
} from "@/lib/tester-filters";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const filters = testerFiltersFromURLSearchParams(request.nextUrl.searchParams);
  const [testers, brands, regions] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
    getRegions(),
  ]);
  const rows = filterTesters(testers, brands, filters);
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
