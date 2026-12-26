"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateCreditNotePdfForRecord } from "@/lib/credit-note-pdf";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateCredits() {
  revalidatePath("/admin/invoices");
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath("/brand-portal/billing");
  revalidatePath("/brand-portal", "layout");
}

async function allocateCreditNoteNumber(): Promise<string | null> {
  const admin = createAdminClient();
  const year = new Date().getFullYear();
  const { data, error } = await admin.rpc("next_document_number", {
    p_series: "credit_note",
    p_year: year,
  });
  if (error || typeof data !== "number") {
    console.error("Failed to allocate credit note number:", error?.message);
    return null;
  }
  return `PDT-CN-${year}-${String(data).padStart(4, "0")}`;
}

export async function createCreditNote(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const invoiceId = value(formData, "invoice_id");
  const amountEuros = Number(value(formData, "amount").replace(",", "."));
  const reason = value(formData, "reason");
  if (!invoiceId || !Number.isFinite(amountEuros) || amountEuros <= 0) {
    redirect("/admin/invoices?error=Enter%20a%20valid%20credit%20note%20amount.");
  }
  const amountCents = Math.round(amountEuros * 100);
  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_invoices")
    .select("id, brand_id, event_id, title, amount_cents, refunded_amount_cents, status, issue_date")
    .eq("id", invoiceId)
    .maybeSingle();
  const invoice = data as {
    id: string;
    brand_id: string;
    event_id: string | null;
    title: string;
    amount_cents: number;
    refunded_amount_cents: number | null;
    status: string;
    issue_date: string | null;
  } | null;
  if (!invoice) redirect("/admin/invoices?error=Invoice%20not%20found.");
  if (invoice.status !== "paid" && invoice.status !== "partially_refunded") {
    redirect("/admin/invoices?error=Credit%20notes%20can%20only%20be%20issued%20for%20paid%20invoices.");
  }
  const previouslyRefunded = invoice.refunded_amount_cents ?? 0;
  const remaining = invoice.amount_cents - previouslyRefunded;
  if (amountCents > remaining) {
    redirect(`/admin/invoices?error=${encodeURIComponent(`Credit note exceeds the remaining refundable amount (${(remaining / 100).toFixed(2)} EUR).`)}`);
  }
  const number = await allocateCreditNoteNumber();
  if (!number) redirect("/admin/invoices?error=Could%20not%20allocate%20a%20credit%20note%20number.");
  const now = new Date().toISOString();
  const { data: inserted, error } = await admin
    .from("credit_notes")
    .insert({
      credit_note_number: number,
      brand_id: invoice.brand_id,
      event_id: invoice.event_id,
      invoice_id: invoice.id,
      amount_cents: amountCents,
      currency: "EUR",
      status: "pending",
      reason: reason ? reason.slice(0, 1000) : null,
      issue_date: now.slice(0, 10),
      created_by_email: user.email ?? null,
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create credit note:", error?.message);
    redirect("/admin/invoices?error=Could%20not%20create%20credit%20note.");
  }
  const nextRefunded = previouslyRefunded + amountCents;
  const nextStatus = nextRefunded >= invoice.amount_cents ? "refunded" : "partially_refunded";
  const { error: updateError } = await admin
    .from("brand_invoices")
    .update({
      refunded_amount_cents: nextRefunded,
      status: nextStatus,
      updated_at: now,
    })
    .eq("id", invoice.id)
    .eq("refunded_amount_cents", previouslyRefunded);
  if (updateError) {
    await admin.from("credit_notes").delete().eq("id", (inserted as { id: string }).id);
    redirect("/admin/invoices?error=Invoice%20changed.%20Refresh%20and%20try%20again.");
  }
  const generated = await generateCreditNotePdfForRecord((inserted as { id: string }).id);
  if (generated.error) console.error("Credit note PDF error:", generated.error);
  revalidateCredits();
  redirect("/admin/invoices?credit_note=1");
}

export async function markCreditNoteRefunded(formData: FormData): Promise<void> {
  await requireAdmin();
  const creditNoteId = value(formData, "credit_note_id");
  if (!creditNoteId) redirect("/admin/invoices?tab=credit_notes");
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: updated, error } = await admin
    .from("credit_notes")
    .update({ status: "refunded", refunded_at: now, updated_at: now })
    .eq("id", creditNoteId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error || !updated) redirect("/admin/invoices?tab=credit_notes&error=Credit%20note%20not%20found%20or%20already%20processed.");
  revalidateCredits();
  redirect("/admin/invoices?tab=credit_notes&credit_refunded=1");
}

export async function generateCreditNoteDocument(formData: FormData): Promise<void> {
  await requireAdmin();
  const creditNoteId = value(formData, "credit_note_id");
  if (!creditNoteId) redirect("/admin/invoices?tab=credit_notes");
  const generated = await generateCreditNotePdfForRecord(creditNoteId);
  if (generated.error) redirect(`/admin/invoices?tab=credit_notes&error=${encodeURIComponent(generated.error)}`);
  revalidateCredits();
  redirect("/admin/invoices?tab=credit_notes&generated=1");
}
