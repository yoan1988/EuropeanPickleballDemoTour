import type { NextRequest } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { getAllContactDirectoryRows, getStaffList } from "@/lib/admin-crm";
import { getAdminBrands } from "@/lib/data";
import { getRegions } from "@/lib/regions";
import {
  buildContactsCsv,
  contactFiltersFromURLSearchParams,
  filterContactRows,
} from "@/lib/contact-filters";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await getCurrentAdminContext();
  if (!context) return new Response("Unauthorized", { status: 401 });

  const filters = contactFiltersFromURLSearchParams(request.nextUrl.searchParams);
  const [allRows, brands, regions, staffList] = await Promise.all([
    getAllContactDirectoryRows(context),
    getAdminBrands(),
    getRegions(),
    context.role === "admin"
      ? getStaffList()
      : Promise.resolve(context.staff ? [context.staff] : []),
  ]);
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const staffEmailById = new Map(staffList.map((member) => [member.id, member.email]));
  const rows = filterContactRows(allRows, filters, brandNameById);
  const csv = buildContactsCsv(rows, filters, { brandNameById, regionNames, staffEmailById });
  const date = new Date().toISOString().slice(0, 10);
  const prefix =
    filters.tab === "all"
      ? "contacts-all"
      : filters.tab === "player"
        ? "players"
        : filters.tab === "brand"
          ? "brands"
          : filters.tab === "club"
            ? "clubs"
            : "testers";

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${prefix}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
