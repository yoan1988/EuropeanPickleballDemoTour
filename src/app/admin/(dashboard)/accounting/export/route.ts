import { NextResponse } from "next/server";
import JSZip from "jszip";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXPENSE_CATEGORY_LABELS, EXPENSE_STATUS_LABELS, EXPENSE_TYPE_LABELS, expenseEvent, type ExpenseCategory, type ExpenseRow, type ExpenseStatus } from "@/lib/accounting";
import { EXPENSE_RECEIPT_BUCKET } from "@/lib/expense-receipts";
import { csvCell } from "@/lib/csv";

export const dynamic = "force-dynamic";

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "export";
}

export async function GET(request: Request) {
  const context = await getCurrentAdminContext();
  if (!context || context.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") ?? "";
  const value = (url.searchParams.get("value") ?? "").trim();
  if (!["event", "country", "month"].includes(scope) || !value) {
    return NextResponse.json({ error: "Invalid export scope." }, { status: 400 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("expenses")
    .select("*, events(id, title, country, city, start_date, manager_staff_id), expense_attachments(*)")
    .order("expense_date", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load expenses." }, { status: 500 });
  let rows = (data ?? []) as ExpenseRow[];
  if (scope === "event") {
    rows = rows.filter((expense) => expense.event_id === value);
  } else if (scope === "country") {
    rows = rows.filter((expense) => {
      const event = expenseEvent(expense);
      const country = event?.country ?? expense.country ?? "";
      return country.toLowerCase() === value.toLowerCase();
    });
  } else {
    if (!/^\d{4}-\d{2}$/.test(value)) {
      return NextResponse.json({ error: "Month must use YYYY-MM." }, { status: 400 });
    }
    rows = rows.filter((expense) => expense.expense_date.slice(0, 7) === value);
  }

  const zip = new JSZip();
  const manifest = [
    ["expense_id", "date", "event", "country", "expense_type", "category", "vendor", "description", "amount_eur", "status", "paid_by", "justification", "pre_approved", "created_by", "missing_receipt_reason", "receipt_files"],
  ];
  const folder = new JSZip();
  for (const expense of rows) {
    const event = expenseEvent(expense);
    const attachments = expense.expense_attachments ?? [];
    const files: string[] = [];
    for (const attachment of attachments) {
      if (!attachment.storage_path) continue;
      const path = `receipts/${expense.expense_date}-${expense.category}-${expense.id.slice(0, 8)}/${attachment.filename}`;
      try {
        const { data: blob, error: downloadError } = await admin.storage.from(EXPENSE_RECEIPT_BUCKET).download(attachment.storage_path);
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
      event?.title ?? "General",
      event?.country ?? expense.country ?? "",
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
      expense.missing_receipt_reason ?? "",
      files.join(" | "),
    ]);
  }
  zip.file("expenses.csv", manifest.map((row) => row.map(csvCell).join(",")).join("\r\n"));
  for (const name of Object.keys(folder.files)) {
    const entry = folder.files[name];
    if (!entry.dir) zip.file(name, await entry.async("nodebuffer"));
  }
  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const baseName = scope === "event" ? `event-${value}` : scope === "country" ? `country-${slug(value)}` : `month-${value}`;
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${baseName}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
