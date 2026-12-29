import type { NextRequest } from "next/server";
import { getCurrentBrandContext } from "@/lib/brand-auth";
import {
  getBrandTesterDashboard,
  getBrandTesterReport,
  type TesterAnalyticsFilters,
} from "@/lib/tester-analytics";
import { renderTesterReportPdf } from "@/lib/tester-report-pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const GROUP_LABELS: Record<string, string> = {
  event: "By event",
  country: "By country",
  month: "By month",
  all: "All",
};

export async function GET(request: NextRequest) {
  const context = await getCurrentBrandContext();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const { brand } = context;
  const params = request.nextUrl.searchParams;
  const eventId = params.get("event")?.trim() || undefined;
  const month = /^\d{4}-\d{2}$/.test(params.get("month") ?? "") ? params.get("month") ?? undefined : undefined;
  const modelKey = params.get("model")?.trim() || undefined;
  const groupParam = params.get("group") ?? "all";
  const groupBy = ["event", "country", "month", "all"].includes(groupParam)
    ? (groupParam as "event" | "country" | "month" | "all")
    : "all";
  const filters: TesterAnalyticsFilters = { eventId, month, modelKey };

  const [dashboard, report] = await Promise.all([
    getBrandTesterDashboard(brand.id, filters),
    getBrandTesterReport(brand.id, filters, groupBy),
  ]);
  const labels: string[] = [];
  if (eventId) labels.push(`Event: ${dashboard.filterOptions.events.find((event) => event.id === eventId)?.title ?? eventId}`);
  if (month) labels.push(`Month: ${month}`);
  if (modelKey) labels.push(`Model: ${dashboard.filterOptions.models.find((model) => model.key === modelKey)?.name ?? modelKey}`);
  const buffer = await renderTesterReportPdf({
    brandName: brand.name,
    groupLabel: GROUP_LABELS[groupBy],
    filtersLabel: labels.join(" · "),
    report,
  });
  const date = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tester-report-${groupBy}-${date}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
