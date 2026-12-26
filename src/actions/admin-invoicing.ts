"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validation";
import { buildInvoiceSettingsWrite } from "@/lib/invoice-settings";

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
  const built = buildInvoiceSettingsWrite(
    (key) => String(formData.get(key) ?? ""),
    isEmail,
    user.email ?? null,
  );
  if (!built.write) return { error: built.error ?? "Check the invoicing settings." };
  const admin = createAdminClient();
  const { error } = await admin.from("invoice_settings").upsert(
    { id: 1, ...built.write },
    { onConflict: "id" },
  );
  if (error) {
    console.error("Failed to save invoicing settings:", error.message);
    return { error: "Could not save invoicing settings. Please try again." };
  }
  revalidatePath("/admin/settings");
  revalidatePath("/admin/invoices");
  revalidatePath("/admin", "layout");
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
