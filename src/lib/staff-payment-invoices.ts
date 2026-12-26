import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeFilename } from "@/lib/email-attachments";

export const STAFF_PAYMENT_INVOICE_BUCKET = "staff-payment-invoices";
export const STAFF_PAYMENT_INVOICE_MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);

export interface StagedStaffPaymentInvoice {
  storagePath: string;
  filename: string;
  contentType: string;
  size: number;
}

export async function stageStaffPaymentInvoice(
  file: File | null,
): Promise<{ invoice?: StagedStaffPaymentInvoice; error?: string }> {
  if (!file || file.size <= 0) return { error: "Upload your invoice (PDF, JPG or PNG)." };
  const filename = sanitizeFilename(file.name || "invoice");
  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED_TYPES.has(contentType)) {
    return { error: `Invoice type not allowed: ${filename}. Upload a PDF, JPG or PNG file.` };
  }
  if (file.size > STAFF_PAYMENT_INVOICE_MAX_BYTES) {
    return { error: `${filename} is too large (max 10 MB).` };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = `invoices/${randomUUID()}/${filename}`;
  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(STAFF_PAYMENT_INVOICE_BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: false });
  if (error) {
    console.error("Failed to upload staff payment invoice:", error.message);
    return { error: "Could not store the invoice. Please try again." };
  }
  return {
    invoice: { storagePath, filename, contentType, size: buffer.length },
  };
}

export async function deleteStoredStaffPaymentInvoice(storagePath: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.storage.from(STAFF_PAYMENT_INVOICE_BUCKET).remove([storagePath]);
  if (error) console.error("Failed to remove staff payment invoice:", error.message);
}
