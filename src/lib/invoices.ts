import { createAdminClient } from "./supabase/admin";

const MAX_PDF_SIZE = 10 * 1024 * 1024;

export async function uploadInvoicePdf(
  file: File,
  brandId: string,
  invoiceId: string,
): Promise<{ path?: string; error?: string }> {
  if (!file || file.size === 0) return { error: "Please select a PDF invoice." };
  if (file.size > MAX_PDF_SIZE) {
    return { error: "Invoice PDF is too large (10 MB maximum)." };
  }
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { error: "Invoice must be a PDF file." };
  }
  const admin = createAdminClient();
  const path = `${brandId}/${invoiceId}-${Date.now()}.pdf`;
  const buffer = await file.arrayBuffer();
  const { error } = await admin.storage.from("invoices").upload(path, buffer, {
    contentType: "application/pdf",
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    console.error("Invoice upload failed:", error.message);
    return { error: "Could not upload the invoice PDF. Please try again." };
  }
  return { path };
}

export async function getInvoiceSignedUrl(path: string | null | undefined) {
  if (!path) return null;
  const admin = createAdminClient();
  const { data } = await admin.storage
    .from("invoices")
    .createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}
