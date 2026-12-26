import { NextResponse } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStaffPaymentRequest } from "@/lib/staff-payments";
import { STAFF_PAYMENT_INVOICE_BUCKET } from "@/lib/staff-payment-invoices";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getCurrentAdminContext();
  if (!context) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const request = await getStaffPaymentRequest(id);
  if (!request || !request.invoice_file_path) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
  if (context.role === "staff" && context.staff?.id !== request.staff_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(STAFF_PAYMENT_INVOICE_BUCKET)
    .createSignedUrl(request.invoice_file_path, 60, {
      download: request.invoice_file_name ?? "invoice",
    });
  if (error || !data?.signedUrl) {
    console.error("Could not sign staff invoice URL:", error?.message);
    return NextResponse.json({ error: "Could not download invoice" }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl, 302);
}
