import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeFilename } from "@/lib/email-attachments";

export const NOTE_ATTACHMENT_BUCKET = "note-attachments";
export const NOTE_ATTACHMENT_MAX_FILES = 5;
export const NOTE_ATTACHMENT_MAX_TOTAL_BYTES = 10 * 1024 * 1024;

export type NoteAttachmentKind = "pipeline_message" | "contact_note";

const ALLOWED_TYPES = new Set([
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

export interface NoteAttachmentRow {
  id: string;
  note_kind: NoteAttachmentKind;
  note_id: string;
  filename: string;
  content_type: string | null;
  size_bytes: number | null;
  storage_path: string;
  uploaded_by_email: string | null;
  created_at: string;
}

export interface StagedNoteAttachment {
  storagePath: string;
  filename: string;
  contentType: string;
  size: number;
}

export async function stageNoteAttachments(
  files: File[],
): Promise<{ attachments: StagedNoteAttachment[]; error?: string }> {
  if (files.length === 0) return { attachments: [] };
  if (files.length > NOTE_ATTACHMENT_MAX_FILES) {
    return { attachments: [], error: `Maximum ${NOTE_ATTACHMENT_MAX_FILES} files per note.` };
  }
  let total = 0;
  const prepared: { filename: string; contentType: string; buffer: Buffer }[] = [];
  for (const file of files) {
    const filename = sanitizeFilename(file.name || "attachment");
    const contentType = file.type || "application/octet-stream";
    if (!ALLOWED_TYPES.has(contentType)) {
      return { attachments: [], error: `File type not allowed: ${filename}.` };
    }
    if (file.size <= 0 || file.size > NOTE_ATTACHMENT_MAX_TOTAL_BYTES) {
      return { attachments: [], error: `${filename} is too large (max 10 MB).` };
    }
    total += file.size;
    if (total > NOTE_ATTACHMENT_MAX_TOTAL_BYTES) {
      return { attachments: [], error: "Attachments total exceeds 10 MB per note." };
    }
    prepared.push({ filename, contentType, buffer: Buffer.from(await file.arrayBuffer()) });
  }
  const admin = createAdminClient();
  const attachments: StagedNoteAttachment[] = [];
  for (const item of prepared) {
    const storagePath = `notes/${randomUUID()}/${item.filename}`;
    const { error } = await admin.storage
      .from(NOTE_ATTACHMENT_BUCKET)
      .upload(storagePath, item.buffer, { contentType: item.contentType, upsert: false });
    if (error) {
      console.error("Failed to upload note attachment:", error.message);
      if (attachments.length > 0) {
        await admin.storage.from(NOTE_ATTACHMENT_BUCKET).remove(attachments.map((a) => a.storagePath));
      }
      return { attachments: [], error: "Could not store an attachment. Please try again." };
    }
    attachments.push({
      storagePath,
      filename: item.filename,
      contentType: item.contentType,
      size: item.buffer.length,
    });
  }
  return { attachments };
}

export async function deleteStoredNoteAttachments(storagePaths: string[]): Promise<void> {
  if (storagePaths.length === 0) return;
  const admin = createAdminClient();
  const { error } = await admin.storage.from(NOTE_ATTACHMENT_BUCKET).remove(storagePaths);
  if (error) console.error("Failed to remove note attachments:", error.message);
}

export async function deleteContactNoteAttachmentsForRecord(
  source: "enquiry" | "tester",
  recordId: string,
): Promise<void> {
  const admin = createAdminClient();
  const { data: notes } = await admin
    .from("contact_notes")
    .select("id")
    .eq("source", source)
    .eq("record_id", recordId);
  const noteIds = ((notes ?? []) as { id: string }[]).map((note) => note.id);
  if (noteIds.length === 0) return;
  const { data: attachments } = await admin
    .from("note_attachments")
    .select("id, storage_path")
    .eq("note_kind", "contact_note")
    .in("note_id", noteIds);
  const rows = (attachments ?? []) as { id: string; storage_path: string }[];
  if (rows.length === 0) return;
  await deleteStoredNoteAttachments(rows.map((row) => row.storage_path));
  await admin
    .from("note_attachments")
    .delete()
    .eq("note_kind", "contact_note")
    .in("note_id", noteIds);
}

export async function getNoteAttachmentsForNotes(
  noteKind: NoteAttachmentKind,
  noteIds: string[],
): Promise<Map<string, NoteAttachmentRow[]>> {
  const map = new Map<string, NoteAttachmentRow[]>();
  if (noteIds.length === 0) return map;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("note_attachments")
    .select("*")
    .eq("note_kind", noteKind)
    .in("note_id", noteIds)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Failed to load note attachments:", error.message);
    return map;
  }
  for (const row of (data ?? []) as NoteAttachmentRow[]) {
    const list = map.get(row.note_id) ?? [];
    list.push(row);
    map.set(row.note_id, list);
  }
  return map;
}
