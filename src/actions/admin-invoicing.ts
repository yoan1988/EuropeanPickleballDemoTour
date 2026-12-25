"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validation";

export interface InvoiceSettingsFormState {
  success?: boolean;
  error?: string;
  message?: string;
}

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveInvoiceSettings(
  _prevState: InvoiceSettingsFormState,
  formData: FormData,
): Promise<InvoiceSettingsFormState> {
  const user = await requireAdmin();
  const text = (key: string, max = 300) => value(formData, key).slice(0, max);
  const email = value(formData, "contact_email").toLowerCase();
  if (email && !isEmail(email)) return { error: "Enter a valid contact email." };
  const terms = Number(value(formData, "payment_terms_days"));
  const validDays = Number(value(formData, "quote_valid_days"));
  if (!Number.isInteger(terms) || terms < 0 || terms > 365) {
    return { error: "Payment terms must be between 0 and 365 days." };
  }
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 365) {
    return { error: "Quote validity must be between 1 and 365 days." };
  }
  const admin = createAdminClient();
  const { error } = await admin.from("invoice_settings").upsert(
    {
      id: 1,
      legal_name: text("legal_name", 200) || null,
      trading_name: text("trading_name", 200) || null,
      address_line1: text("address_line1", 200) || null,
      address_line2: text("address_line2", 200) || null,
      city: text("city", 120) || null,
      postal_code: text("postal_code", 40) || null,
      country: text("country", 120) || null,
      vat_number: text("vat_number", 80) || null,
      registration_number: text("registration_number", 80) || null,
      contact_email: email || null,
      contact_phone: text("contact_phone", 60) || null,
      website: text("website", 300) || null,
      bank_account_holder: text("bank_account_holder", 160) || null,
      bank_name: text("bank_name", 160) || null,
      iban: text("iban", 80) || null,
      bic: text("bic", 40) || null,
      payment_terms_days: terms,
      quote_valid_days: validDays,
      legal_notes: text("legal_notes", 2000) || null,
      payment_instructions: text("payment_instructions", 2000) || null,
      updated_at: new Date().toISOString(),
      updated_by_email: user.email ?? null,
    },
    { onConflict: "id" },
  );
  if (error) {
    console.error("Failed to save invoicing settings:", error.message);
    return { error: "Could not save invoicing settings. Please try again." };
  }
  revalidatePath("/admin/settings");
  revalidatePath("/admin/invoices");
  return { success: true, message: "Invoicing settings saved." };
}

export async function saveBrandBilling(formData: FormData): Promise<void> {
  await requireAdmin();
  const brandId = value(formData, "brand_id");
  if (!brandId) redirect("/admin/brands");
  const billingEmail = value(formData, "billing_email").toLowerCase();
  if (billingEmail && !isEmail(billingEmail)) {
    redirect(`/admin/brands/${brandId}?error=billing_email`);
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("brands")
    .update({
      legal_name: value(formData, "legal_name").slice(0, 200) || null,
      billing_address: value(formData, "billing_address").slice(0, 300) || null,
      billing_city: value(formData, "billing_city").slice(0, 120) || null,
      billing_postal_code: value(formData, "billing_postal_code").slice(0, 40) || null,
      billing_country: value(formData, "billing_country").slice(0, 120) || null,
      vat_number: value(formData, "vat_number").slice(0, 80) || null,
      registration_number: value(formData, "registration_number").slice(0, 80) || null,
      billing_contact_name: value(formData, "billing_contact_name").slice(0, 160) || null,
      billing_email: billingEmail || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", brandId);
  if (error) {
    console.error("Failed to save brand billing:", error.message);
    redirect(`/admin/brands/${brandId}?error=billing_save`);
  }
  revalidatePath(`/admin/brands/${brandId}`);
  revalidatePath("/admin/invoices");
  redirect(`/admin/brands/${brandId}?billing_saved=1`);
}

export async function generateInvoiceDocument(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const invoiceId = value(formData, "invoice_id");
  if (!invoiceId) redirect("/admin/invoices");
  const { generateInvoicePdfForRecord } = await import("@/lib/invoice-pdf");
  const result = await generateInvoicePdfForRecord(invoiceId, user.email ?? null);
  if (result.error) {
    redirect(`/admin/invoices?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/admin/invoices?generated=1`);
}

export async function sendInvoiceDocument(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  if (context.role !== "admin") redirect("/admin/enquiries");
  const invoiceId = value(formData, "invoice_id");
  if (!invoiceId) redirect("/admin/invoices");
  const { sendInvoicePdfToBrand } = await import("@/lib/invoice-pdf");
  const result = await sendInvoicePdfToBrand(invoiceId, context);
  if (result.error) {
    redirect(`/admin/invoices?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/admin/invoices?sent_doc=1`);
}
