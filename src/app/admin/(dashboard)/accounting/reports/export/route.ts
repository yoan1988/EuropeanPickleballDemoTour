import { NextResponse } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFinanceReport } from "@/lib/finance-reports";
import { csvCell } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const context = await getCurrentAdminContext();
  if (!context) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (context.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const report = await getFinanceReport();
  const rows: (string | number)[][] = [
    ["Finance report", "Pickleball Demo Tour"],
    ["Generated", new Date().toISOString()],
    [],
    ["Metric", "Amount EUR"],
    ["Gross paid invoices", (report.totals.grossPaidCents / 100).toFixed(2)],
    ["Refunds / credit notes", (report.totals.refundedCents / 100).toFixed(2)],
    ["Net revenue", (report.totals.netRevenueCents / 100).toFixed(2)],
    ["Approved direct event expenses", (report.totals.directApprovedCents / 100).toFixed(2)],
    ["Pending direct event expenses", (report.totals.directPendingCents / 100).toFixed(2)],
    ["Approved company expenses", (report.totals.companyExpensesCents / 100).toFixed(2)],
    ["Pending company expenses", (report.totals.pendingExpensesCents / 100).toFixed(2)],
    ["Staff payouts paid", (report.totals.staffPaidCents / 100).toFixed(2)],
    ["  Commission paid", (report.totals.staffCommissionPaidCents / 100).toFixed(2)],
    ["  Reimbursements paid", (report.totals.staffReimbursementPaidCents / 100).toFixed(2)],
    ["Staff payouts pending", (report.totals.staffPendingCents / 100).toFixed(2)],
    ["Net company position", (report.totals.netCompanyCents / 100).toFixed(2)],
    [],
    ["Region", "Net revenue", "Approved direct", "Pending direct", "Company expenses", "Staff paid", "Net company position"],
    ...report.regions.map((row) => [
      row.region,
      (row.netRevenueCents / 100).toFixed(2),
      (row.directApprovedCents / 100).toFixed(2),
      (row.directPendingCents / 100).toFixed(2),
      (row.companyExpensesCents / 100).toFixed(2),
      (row.staffPaidCents / 100).toFixed(2),
      (row.netCompanyCents / 100).toFixed(2),
    ]),
    [],
    ["Month", "Net revenue", "Direct expenses", "Company expenses", "Staff paid", "Net company position"],
    ...report.months.map((row) => [
      row.month,
      (row.netRevenueCents / 100).toFixed(2),
      (row.directExpensesCents / 100).toFixed(2),
      (row.companyExpensesCents / 100).toFixed(2),
      (row.staffPaidCents / 100).toFixed(2),
      (row.netCompanyCents / 100).toFixed(2),
    ]),
  ];
  const admin = createAdminClient();
  const { error: logError } = await admin.from("export_logs").insert({
    export_type: "finance_report",
    filters: {},
    row_count: report.regions.length + report.months.length,
    created_by_email: context.user.email ?? null,
  });
  if (logError) console.error("Failed to log finance export:", logError.message);
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="finance-report-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
