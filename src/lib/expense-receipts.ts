import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeFilename } from "@/lib/email-attachments";

export const EXPENSE_RECEIPT_BUCKET = "expense-receipts";
export const EXPENSE_RECEIPT_MAX_FILES = 8;
export const EXPENSE_RECEIPT_MAX_TOTAL_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export interface StagedExpenseReceipt {
  storagePath: string;
  filename: string;
  contentType: string;
  size: number;
}

export async function stageExpenseReceipts(files: File[]): Promise<{ receipts: StagedExpenseReceipt[]; error?: string }> {
  if (files.length === 0) return { receipts: [] };
  if (files.length > EXPENSE_RECEIPT_MAX_FILES) {
    return { receipts: [], error: `Maximum ${EXPENSE_RECEIPT_MAX_FILES} receipt files at once.` };
  }
  let total = 0;
  const prepared: { filename: string; contentType: string; buffer: Buffer }[] = [];
  for (const file of files) {
    const filename = sanitizeFilename(file.name || "receipt");
    const contentType = file.type || "application/octet-stream";
    if (!ALLOWED_TYPES.has(contentType)) return { receipts: [], error: `Receipt type not allowed: ${filename}.` };
    if (file.size <= 0 || file.size > EXPENSE_RECEIPT_MAX_TOTAL_BYTES) {
      return { receipts: [], error: `${filename} is too large (max 15 MB).` };
    }
    total += file.size;
    if (total > EXPENSE_RECEIPT_MAX_TOTAL_BYTES) return { receipts: [], error: "Receipts total exceeds 15 MB." };
    prepared.push({ filename, contentType, buffer: Buffer.from(await file.arrayBuffer()) });
  }
  const admin = createAdminClient();
  const receipts: StagedExpenseReceipt[] = [];
  for (const item of prepared) {
    const storagePath = `receipts/${randomUUID()}/${item.filename}`;
    const { error } = await admin.storage
      .from(EXPENSE_RECEIPT_BUCKET)
      .upload(storagePath, item.buffer, { contentType: item.contentType, upsert: false });
    if (error) {
      console.error("Failed to upload expense receipt:", error.message);
      if (receipts.length > 0) {
        await admin.storage
          .from(EXPENSE_RECEIPT_BUCKET)
          .remove(receipts.map((receipt) => receipt.storagePath));
      }
      return { receipts: [], error: "Could not store the receipt. Please try again." };
    }
    receipts.push({ storagePath, filename: item.filename, contentType: item.contentType, size: item.buffer.length });
  }
  return { receipts };
}
