import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getIntegrationSecret } from "@/lib/integration-secrets";

export const EMAIL_ATTACHMENT_BUCKET = "email-attachments";
export const EMAIL_ATTACHMENT_MAX_FILES = 5;
export const EMAIL_ATTACHMENT_MAX_TOTAL_BYTES = 15 * 1024 * 1024;
export const EMAIL_ATTACHMENT_MAX_SINGLE_BYTES = 20 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/x-zip-compressed",
]);

export interface StagedEmailAttachment {
  filename: string;
  contentType: string;
  size: number;
  storagePath: string;
  contentBase64: string;
}

export interface EmailAttachmentMeta {
  filename: string;
  contentType: string;
  size: number;
  storagePath: string;
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "attachment";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
  return (cleaned || "attachment").slice(0, 140);
}

export async function stageOutboundEmailAttachments(
  files: File[],
): Promise<{ attachments: StagedEmailAttachment[]; error?: string }> {
  if (files.length === 0) return { attachments: [] };
  if (files.length > EMAIL_ATTACHMENT_MAX_FILES) {
    return { attachments: [], error: `Maximum ${EMAIL_ATTACHMENT_MAX_FILES} attachments per email.` };
  }
  let total = 0;
  const stagedInput: { file: File; filename: string; contentType: string; buffer: Buffer }[] = [];
  for (const file of files) {
    const filename = sanitizeFilename(file.name);
    const contentType = file.type || "application/octet-stream";
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return { attachments: [], error: `File type not allowed: ${filename}.` };
    }
    if (file.size <= 0 || file.size > EMAIL_ATTACHMENT_MAX_SINGLE_BYTES) {
      return { attachments: [], error: `${filename} is too large (max 20 MB per file).` };
    }
    total += file.size;
    if (total > EMAIL_ATTACHMENT_MAX_TOTAL_BYTES) {
      return { attachments: [], error: "Attachments total exceeds 15 MB." };
    }
    stagedInput.push({ file, filename, contentType, buffer: Buffer.from(await file.arrayBuffer()) });
  }

  const admin = createAdminClient();
  const attachments: StagedEmailAttachment[] = [];
  for (const item of stagedInput) {
    const storagePath = `outbound/${randomUUID()}/${item.filename}`;
    const { error } = await admin.storage
      .from(EMAIL_ATTACHMENT_BUCKET)
      .upload(storagePath, item.buffer, { contentType: item.contentType, upsert: false });
    if (error) {
      console.error("Failed to store outbound attachment:", error.message);
      if (attachments.length > 0) {
        await admin.storage
          .from(EMAIL_ATTACHMENT_BUCKET)
          .remove(attachments.map((item) => item.storagePath));
      }
      return { attachments: [], error: "Could not store an attachment. Please try again." };
    }
    attachments.push({
      filename: item.filename,
      contentType: item.contentType,
      size: item.buffer.length,
      storagePath,
      contentBase64: item.buffer.toString("base64"),
    });
  }
  return { attachments };
}

interface ResendReceivedAttachment {
  id: string;
  filename: string;
  content_type?: string | null;
  content_disposition?: string | null;
  content_id?: string | null;
  size?: number | null;
}

interface ResendAttachmentResponse {
  object?: string;
  id?: string;
  filename?: string;
  content_type?: string | null;
  size?: number | null;
  download_url?: string;
}

async function getFullAccessKey(): Promise<string> {
  return (
    process.env.RESEND_FULL_API_KEY?.trim() ||
    (await getIntegrationSecret("resend_full_api_key")) ||
    process.env.RESEND_API_KEY?.trim() ||
    ""
  );
}

export async function storeInboundEmailAttachments({
  messageId,
  emailId,
  attachments,
}: {
  messageId: string;
  emailId: string;
  attachments: ResendReceivedAttachment[];
}): Promise<void> {
  if (!attachments.length) return;
  const admin = createAdminClient();
  const apiKey = await getFullAccessKey();
  const processable = attachments.filter(
    (item) => item.content_disposition !== "inline" && !item.content_id,
  );

  for (const item of processable) {
    const { data: existing } = await admin
      .from("email_attachments")
      .select("id, storage_path")
      .eq("email_message_id", messageId)
      .eq("resend_attachment_id", item.id)
      .maybeSingle();
    const existingRow = existing as { id: string; storage_path: string | null } | null;
    if (existingRow?.storage_path) continue;
    const existingId = existingRow?.id ?? null;
    const saveRow = async (values: Record<string, unknown>) => {
      if (existingId) {
        await admin.from("email_attachments").update(values).eq("id", existingId);
      } else {
        await admin.from("email_attachments").insert(values);
      }
    };

    const filename = sanitizeFilename(item.filename || "attachment");
    const size = typeof item.size === "number" ? item.size : null;
    const rowBase = {
      email_message_id: messageId,
      direction: "inbound",
      resend_attachment_id: item.id,
      filename,
      content_type: item.content_type ?? null,
      size_bytes: size,
    };

    if (size !== null && size > EMAIL_ATTACHMENT_MAX_SINGLE_BYTES) {
      await saveRow({
        ...rowBase,
        storage_path: null,
        fetch_error: "Attachment exceeds the 20 MB download limit.",
      });
      continue;
    }
    if (!apiKey) {
      await saveRow({
        ...rowBase,
        storage_path: null,
        fetch_error: "Email content access is not configured.",
      });
      continue;
    }

    try {
      const metaResponse = await fetch(
        `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(item.id)}`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "User-Agent": "PickleballDemoTour/1.0",
          },
          cache: "no-store",
        },
      );
      if (!metaResponse.ok) {
        throw new Error(`Resend attachment metadata HTTP ${metaResponse.status}`);
      }
      const meta = (await metaResponse.json()) as ResendAttachmentResponse;
      if (!meta.download_url) throw new Error("Resend attachment download URL missing");
      const downloadResponse = await fetch(meta.download_url, { cache: "no-store" });
      if (!downloadResponse.ok) {
        throw new Error(`Resend attachment download HTTP ${downloadResponse.status}`);
      }
      const buffer = Buffer.from(await downloadResponse.arrayBuffer());
      if (buffer.length > EMAIL_ATTACHMENT_MAX_SINGLE_BYTES) {
        throw new Error("Attachment exceeds the 20 MB download limit");
      }
      const filenameFinal = sanitizeFilename(meta.filename ?? filename);
      const storagePath = `inbound/${messageId}/${randomUUID()}-${filenameFinal}`;
      const { error: uploadError } = await admin.storage
        .from(EMAIL_ATTACHMENT_BUCKET)
        .upload(storagePath, buffer, {
          contentType: meta.content_type ?? item.content_type ?? "application/octet-stream",
          upsert: false,
        });
      if (uploadError) throw new Error(uploadError.message);
      await saveRow({
        ...rowBase,
        filename: filenameFinal,
        size_bytes: buffer.length,
        content_type: meta.content_type ?? item.content_type ?? null,
        storage_path: storagePath,
        fetch_error: null,
      });
    } catch (error) {
      console.error("Failed to store inbound attachment:", error);
      await saveRow({
        ...rowBase,
        storage_path: null,
        fetch_error: error instanceof Error ? error.message.slice(0, 300) : "Attachment download failed",
      });
    }
  }
}

export async function retryInboundEmailAttachment(
  attachmentId: string,
): Promise<boolean> {
  const admin = createAdminClient();
  const { data: attachment } = await admin
    .from("email_attachments")
    .select("id, email_message_id, resend_attachment_id, filename, content_type, direction, email_messages(resend_email_id)")
    .eq("id", attachmentId)
    .maybeSingle();
  if (!attachment) return false;
  const row = attachment as unknown as {
    id: string;
    email_message_id: string;
    resend_attachment_id: string | null;
    filename: string;
    content_type: string | null;
    direction: string;
    email_messages: { resend_email_id: string | null } | { resend_email_id: string | null }[] | null;
  };
  if (row.direction !== "inbound" || !row.resend_attachment_id) return false;
  const message = Array.isArray(row.email_messages) ? row.email_messages[0] : row.email_messages;
  if (!message?.resend_email_id) return false;
  await storeInboundEmailAttachments({
    messageId: row.email_message_id,
    emailId: message.resend_email_id,
    attachments: [
      {
        id: row.resend_attachment_id,
        filename: row.filename,
        content_type: row.content_type,
      },
    ],
  });
  return true;
}
