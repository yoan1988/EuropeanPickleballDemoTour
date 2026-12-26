"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEventSettlements } from "@/lib/settlements";
import { generateRefundPdfForRecord } from "@/lib/refund-pdf";
import { sendBrandRefundNotification } from "@/lib/email";
import { releaseStockForEvent } from "@/lib/stock-ledger";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateRefundFlow(eventId?: string) {
  revalidatePath("/");
  revalidatePath("/admin/events");
  if (eventId) revalidatePath(`/admin/events/${eventId}`);
  revalidatePath("/admin/accounting");
  revalidatePath("/admin/invoices");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  revalidatePath("/brand-portal/billing");
  revalidatePath("/brand-portal/schedule");
}

async function notifyRefund(
  refundId: string,
  refunded: boolean,
): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("brand_refunds")
      .select("*, brands(name, contact_email, billing_email, locale), events(title), brand_invoices(title)")
      .eq("id", refundId)
      .maybeSingle();
    if (!data) return;
    const row = data as {
      refund_number: string;
      amount_cents: number;
      brand_id: string;
      brands?: { name?: string; contact_email?: string | null; billing_email?: string | null; locale?: string | null } | { name?: string; contact_email?: string | null; billing_email?: string | null; locale?: string | null }[] | null;
      events?: { title?: string } | { title?: string }[] | null;
      brand_invoices?: { title?: string } | { title?: string }[] | null;
    };
    const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
    const brand = one(row.brands);
    const event = one(row.events);
    const invoice = one(row.brand_invoices);
    const to = brand?.billing_email || brand?.contact_email;
    if (!to) return;
    await sendBrandRefundNotification({
      to,
      brandName: brand?.name ?? "Brand",
      locale: brand?.locale ?? "en",
      refundNumber: row.refund_number,
      eventTitle: event?.title ?? invoice?.title ?? "Event participation",
      amountCents: row.amount_cents,
      refunded,
    });
  } catch (error) {
    console.error("Refund notification email error:", error);
  }
}

export async function markEventFinanciallyCleared(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const eventId = value(formData, "event_id");
  const returnTo = value(formData, "return");
  if (!eventId) redirect("/admin/events");
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement) redirect("/admin/events");
  const back = returnTo === "accounting"
    ? `/admin/accounting?tab=settlements&event=${eventId}`
    : `/admin/events/${eventId}`;
  if (!settlement.clearanceReady) {
    redirect(`${back}${back.includes("?") ? "&" : "?"}settlement_error=not_clearable`);
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("events")
    .update({
      financial_status: "cleared",
      cleared_by_email: adminUser.email ?? null,
      cleared_at: now,
      updated_at: now,
    })
    .eq("id", eventId);
  if (error) {
    console.error("Failed to clear event financially:", error.message);
    redirect(`${back}${back.includes("?") ? "&" : "?"}settlement_error=save`);
  }
  revalidateRefundFlow(eventId);
  redirect(
    returnTo === "accounting"
      ? `/admin/accounting?tab=settlements&event=${eventId}&cleared=1`
      : `/admin/events/${eventId}?cleared=1`,
  );
}

export async function cancelEventWithRefunds(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const eventId = value(formData, "event_id");
  const reason = value(formData, "reason");
  if (!eventId) redirect("/admin/events");
  const back = `/admin/events/${eventId}`;
  if (reason.length < 5) redirect(`${back}?error=reason`);
  const admin = createAdminClient();
  const { data: eventRow } = await admin
    .from("events")
    .select("id, title, status, settlement_status")
    .eq("id", eventId)
    .maybeSingle();
  const event = eventRow as { id: string; title: string; status: string; settlement_status: string | null } | null;
  if (!event) redirect("/admin/events");
  if (event.status === "completed") redirect(`${back}?error=completed`);
  if (event.settlement_status === "paid") redirect(`${back}?error=settled`);

  const now = new Date().toISOString();
  if (event.status !== "cancelled") {
    const { error: cancelError } = await admin
      .from("events")
      .update({
        status: "cancelled",
        financial_status: "blocked",
        settlement_status: "pending",
        cancellation_reason: reason.slice(0, 1000),
        cancelled_at: now,
        cancelled_by_email: adminUser.email ?? null,
        updated_at: now,
      })
      .eq("id", eventId);
    if (cancelError) redirect(`${back}?error=save`);
  }
  await admin
    .from("brand_event_requests")
    .update({ status: "cancelled", updated_at: now })
    .eq("event_id", eventId)
    .in("status", ["requested", "invoiced"]);
  await admin
    .from("staff_payment_requests")
    .update({
      status: "rejected",
      rejection_reason: "Event cancelled by admin.",
      updated_at: now,
    })
    .eq("event_id", eventId)
    .eq("status", "pending");
  await releaseStockForEvent(eventId, `Event cancelled: ${reason.slice(0, 200)}`);

  await admin
    .from("expenses")
    .update({ status: "rejected", updated_at: now })
    .eq("event_id", eventId)
    .eq("expense_type", "direct_event")
    .in("status", ["recorded", "submitted"]);
  await admin
    .from("brand_invoices")
    .update({ status: "cancelled", updated_at: now })
    .eq("event_id", eventId)
    .in("status", ["requested", "sent"]);

  const { data: paidInvoices } = await admin
    .from("brand_invoices")
    .select("id, brand_id, amount_cents")
    .eq("event_id", eventId)
    .eq("status", "paid");
  const year = new Date().getFullYear();
  let failures = 0;
  const cancelledPaidInvoiceIds: string[] = [];
  for (const invoice of (paidInvoices ?? []) as { id: string; brand_id: string; amount_cents: number }[]) {
    const { data: existing } = await admin
      .from("brand_refunds")
      .select("id")
      .eq("invoice_id", invoice.id)
      .maybeSingle();
    if (existing) {
      cancelledPaidInvoiceIds.push(invoice.id);
      continue;
    }
    const { data: seq, error: seqError } = await admin.rpc("next_document_number", {
      p_series: "refund",
      p_year: year,
    });
    if (seqError || typeof seq !== "number") {
      console.error("Failed to allocate refund number:", seqError?.message);
      failures += 1;
      continue;
    }
    const refundNumber = `PDT-REF-${year}-${String(seq).padStart(4, "0")}`;
    const { data: inserted, error: insertError } = await admin
      .from("brand_refunds")
      .insert({
        refund_number: refundNumber,
        invoice_id: invoice.id,
        brand_id: invoice.brand_id,
        event_id: eventId,
        amount_cents: invoice.amount_cents,
        currency: "EUR",
        status: "pending",
        reason: reason.slice(0, 1000),
        issue_date: new Date().toISOString().slice(0, 10),
        created_at: now,
        updated_at: now,
      })
      .select("id")
      .single();
    if (insertError || !inserted) {
      console.error("Failed to create refund:", insertError?.message);
      failures += 1;
      continue;
    }
    const refundId = (inserted as { id: string }).id;
    const generated = await generateRefundPdfForRecord(refundId);
    if (generated.error) {
      console.error("Refund PDF generation error:", generated.error);
      failures += 1;
    }
    await notifyRefund(refundId, false);
    cancelledPaidInvoiceIds.push(invoice.id);
  }
  if (cancelledPaidInvoiceIds.length > 0) {
    const { data: refundedInvoices } = await admin
      .from("brand_invoices")
      .select("id, amount_cents")
      .in("id", cancelledPaidInvoiceIds);
    await Promise.all(
      ((refundedInvoices ?? []) as { id: string; amount_cents: number }[]).map((invoice) =>
        admin
          .from("brand_invoices")
          .update({
            status: "refunded",
            refunded_amount_cents: invoice.amount_cents,
            updated_at: now,
          })
          .eq("id", invoice.id)
          .eq("status", "paid"),
      ),
    );
  }

  revalidateRefundFlow(eventId);
  redirect(`${back}?cancelled=1${failures > 0 ? `&refund_warnings=${failures}` : ""}`);
}

export async function markRefundRefunded(formData: FormData): Promise<void> {
  await requireAdmin();
  const refundId = value(formData, "refund_id");
  if (!refundId) redirect("/admin/invoices?tab=refunds");
  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_refunds")
    .select("id, status, pdf_path")
    .eq("id", refundId)
    .maybeSingle();
  const refund = data as { id: string; status: string; pdf_path: string | null } | null;
  if (!refund) redirect("/admin/invoices?tab=refunds");
  if (refund.status !== "pending") redirect("/admin/invoices?tab=refunds");
  const now = new Date().toISOString();
  const { data: updatedRows, error } = await admin
    .from("brand_refunds")
    .update({ status: "refunded", refunded_at: now, updated_at: now })
    .eq("id", refundId)
    .eq("status", "pending")
    .select("id");
  if (error || !updatedRows || updatedRows.length === 0) {
    console.error("Failed to mark refund refunded:", error?.message);
    redirect("/admin/invoices?tab=refunds&error=refund_save");
  }
  const generated = await generateRefundPdfForRecord(refundId);
  if (generated.error) {
    await admin
      .from("brand_refunds")
      .update({ status: "pending", refunded_at: null, updated_at: new Date().toISOString() })
      .eq("id", refundId);
    redirect("/admin/invoices?tab=refunds&error=refund_pdf");
  }
  await notifyRefund(refundId, true);
  revalidateRefundFlow();
  redirect("/admin/invoices?tab=refunds&refunded=1");
}

export async function generateRefundDocument(formData: FormData): Promise<void> {
  await requireAdmin();
  const refundId = value(formData, "refund_id");
  if (!refundId) redirect("/admin/invoices?tab=refunds");
  const generated = await generateRefundPdfForRecord(refundId);
  if (generated.error) redirect("/admin/invoices?tab=refunds&error=refund_pdf");
  revalidateRefundFlow();
  redirect("/admin/invoices?tab=refunds&generated=1");
}
