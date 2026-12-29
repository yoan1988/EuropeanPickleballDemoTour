import type { NextRequest } from "next/server";
import { getCurrentBrandContext } from "@/lib/brand-auth";
import { getBrandTesterCsvRows, type PurchaseFilter } from "@/lib/tester-analytics";
import { getRegions } from "@/lib/regions";
import { buildCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await getCurrentBrandContext();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const { brand } = context;
  const params = request.nextUrl.searchParams;
  const eventId = params.get("event")?.trim() || undefined;
  const month = /^\d{4}-\d{2}$/.test(params.get("month") ?? "") ? params.get("month") ?? undefined : undefined;
  const modelKey = params.get("model")?.trim() || undefined;
  const purchaseParam = params.get("purchase");
  const purchase: PurchaseFilter = purchaseParam === "yes" || purchaseParam === "no" ? purchaseParam : "all";
  const [rows, regions] = await Promise.all([
    getBrandTesterCsvRows(brand.id, brand.name, { eventId, month, modelKey, purchase }),
    getRegions(),
  ]);
  const regionNames = new Map(regions.map((region) => [region.code, region.name]));
  const csv = buildCsv([
    [
      "Date",
      "Event",
      "Event date",
      "Event venue",
      "Event city",
      "Event country",
      "Player name",
      "Email",
      "Phone",
      "Region",
      "Locale",
      "Brand",
      "Model tested",
      "Tests by player",
      "Made a purchase",
      "Marketing consent",
      "Consent at",
      "Submitted at",
    ],
    ...rows.map((row) => [
      row.date,
      row.eventTitle,
      row.eventDate,
      row.venue,
      row.city,
      row.country,
      row.fullName,
      row.email,
      row.phone,
      row.region ? regionNames.get(row.region) ?? row.region : "",
      row.locale,
      row.brandName,
      row.modelName,
      row.testCountForPlayer,
      row.purchased ? "Yes" : "No",
      row.consentMarketing ? "Yes" : "No",
      row.consentAt,
      row.submittedAt,
    ]),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="testers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
