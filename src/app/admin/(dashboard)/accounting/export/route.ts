import { NextResponse } from "next/server";
import JSZip from "jszip";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  EXPENSE_TYPE_LABELS,
  expenseEvent,
  getScopedExpenses,
  type ExpenseCategory,
  type ExpenseStatus,
} from "@/lib/accounting";
import { EXPENSE_RECEIPT_BUCKET } from "@/lib/expense-receipts";
import { csvCell } from "@/lib/csv";
import {
  expenseFiltersFromURLSearchParams,
  expenseFiltersToQuery,
  filterExpenses,
} from "@/lib/accounting-filters";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await getCurrentAdminContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const filters = expenseFiltersFromURLSearchParams(url.searchParams);
  const scopedExpenses = await getScopedExpenses(context);
  const rows = filterExpenses(scopedExpenses, filters);
  if (rows.length > 1000) {
    return NextResponse.json({ error: "Too many rows to export. Apply filters to narrow the export to 1000 expenses or fewer." }, { status: 400 });
  }

  const admin = createAdminClient();
  const zip = new JSZip();
  const manifest = [
    ["expense_id", "date", "event", "country", "region", "expense_type", "category", "vendor", "description", "amount_eur", "status", "paid_by", "justification", "pre_approved", "created_by", "receipt_files"],
  ];
  const folder = new JSZip();
  for (const expense of rows) {
    const event = expenseEvent(expense);
    const attachments = expense.expense_attachments ?? [];
    const files: string[] = [];
    for (const attachment of attachments) {
      if (!attachment.storage_path) continue;
      const path = `receipts/${expense.expense_date}-${expense.category}-${expense.id.slice(0, 8)}-${attachment.id.slice(0, 8)}/${attachment.filename}`;
      try {
        const { data: blob, error: downloadError } = await admin.storage
          .from(EXPENSE_RECEIPT_BUCKET)
          .download(attachment.storage_path);
        if (downloadError || !blob) {
          files.push(`${attachment.filename} (download failed)`);
          continue;
        }
        folder.file(path, Buffer.from(await blob.arrayBuffer()));
        files.push(path);
      } catch {
        files.push(`${attachment.filename} (download failed)`);
      }
    }
    manifest.push([
      expense.id,
      expense.expense_date,
      event?.title ?? "Company",
      event?.country ?? expense.country ?? "",
      event?.region ?? expense.region ?? "",
      EXPENSE_TYPE_LABELS[expense.expense_type] ?? expense.expense_type,
      EXPENSE_CATEGORY_LABELS[expense.category as ExpenseCategory] ?? expense.category,
      expense.vendor ?? "",
      expense.description,
      (expense.amount_cents / 100).toFixed(2),
      EXPENSE_STATUS_LABELS[expense.status as ExpenseStatus] ?? expense.status,
      expense.created_by_staff_id ? "Staff (reimbursable)" : "Company",
      expense.justification ?? "",
      expense.pre_approved ? "Yes" : "No",
      expense.created_by_email ?? "",
      files.join(" | "),
    ]);
  }
  zip.file("expenses.csv", manifest.map((row) => row.map(csvCell).join(",")).join("\r\n"));
  for (const name of Object.keys(folder.files)) {
    const entry = folder.files[name];
    if (!entry.dir) zip.file(name, await entry.async("nodebuffer"));
  }
  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const { error: logError } = await admin.from("export_logs").insert({
    export_type: "expenses_zip",
    filters: { ...filters },
    row_count: rows.length,
    created_by_email: context.user.email ?? null,
  });
  if (logError) console.error("Failed to log expense export:", logError.message);
  const date = new Date().toISOString().slice(0, 10);
  const query = expenseFiltersToQuery(filters);
  const suffix = query ? `-filtered` : "";
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="expenses-${date}${suffix}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
