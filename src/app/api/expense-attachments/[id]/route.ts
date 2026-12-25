import { NextResponse } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExpenseAttachmentForDownload, getScopedExpense } from "@/lib/accounting";
import { EXPENSE_RECEIPT_BUCKET } from "@/lib/expense-receipts";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getCurrentAdminContext();
  if (!context) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const record = await getExpenseAttachmentForDownload(id);
  if (!record || !record.attachment.storage_path) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }
  const expense = await getScopedExpense(context, record.expense.id);
  if (!expense) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(EXPENSE_RECEIPT_BUCKET)
    .createSignedUrl(record.attachment.storage_path, 60, { download: record.attachment.filename });
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Could not download receipt" }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl, 302);
}
