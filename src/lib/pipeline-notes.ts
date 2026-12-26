import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminContext } from "@/lib/auth";
import {
  getNoteAttachmentsForNotes,
  type NoteAttachmentRow,
} from "@/lib/note-attachments";

export type NoteStatus = "new" | "in_progress" | "done";

export interface PipelineNoteMessage {
  id: string;
  thread_id: string;
  from_role: "admin" | "staff";
  from_email: string | null;
  from_staff_id: string | null;
  body: string;
  created_at: string;
  attachments?: NoteAttachmentRow[];
}

export interface PipelineNoteThread {
  id: string;
  subject: string;
  status: NoteStatus;
  next_action_date: string | null;
  next_action_time: string | null;
  to_staff_id: string | null;
  created_by_role: "admin" | "staff";
  created_by_email: string | null;
  created_by_staff_id: string | null;
  admin_unread: boolean;
  staff_unread: boolean;
  created_at: string;
  updated_at: string;
  messages: PipelineNoteMessage[];
  to_staff_email?: string | null;
}

async function withStaffEmails(threads: PipelineNoteThread[]): Promise<PipelineNoteThread[]> {
  const staffIds = Array.from(new Set(threads.map((thread) => thread.to_staff_id).filter((id): id is string => Boolean(id))));
  if (staffIds.length === 0) return threads.map((thread) => ({ ...thread, to_staff_email: null }));
  const admin = createAdminClient();
  const { data } = await admin.from("staff_users").select("id, email").in("id", staffIds);
  const map = new Map(((data ?? []) as { id: string; email: string }[]).map((row) => [row.id, row.email]));
  return threads.map((thread) => ({
    ...thread,
    to_staff_email: thread.to_staff_id ? map.get(thread.to_staff_id) ?? null : null,
  }));
}

async function attachMessages(threads: PipelineNoteThread[]): Promise<PipelineNoteThread[]> {
  if (threads.length === 0) return [];
  const admin = createAdminClient();
  const { data } = await admin
    .from("pipeline_note_messages")
    .select("*")
    .in("thread_id", threads.map((thread) => thread.id))
    .order("created_at", { ascending: true });
  const messages = (data ?? []) as PipelineNoteMessage[];
  const attachmentMap = await getNoteAttachmentsForNotes(
    "pipeline_message",
    messages.map((message) => message.id),
  );
  const withAttachments = messages.map((message) => ({
    ...message,
    attachments: attachmentMap.get(message.id) ?? [],
  }));
  const byThread = new Map<string, PipelineNoteMessage[]>();
  for (const message of withAttachments) {
    const list = byThread.get(message.thread_id) ?? [];
    list.push(message);
    byThread.set(message.thread_id, list);
  }
  return threads.map((thread) => ({ ...thread, messages: byThread.get(thread.id) ?? [] }));
}

export async function getPipelineNotes(context: AdminContext): Promise<PipelineNoteThread[]> {
  const admin = createAdminClient();
  let query = admin
    .from("pipeline_note_threads")
    .select("*")
    .order("updated_at", { ascending: false });
  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId) return [];
    query = query.or(`to_staff_id.eq.${staffId},created_by_staff_id.eq.${staffId}`);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load pipeline notes:", error.message);
    return [];
  }
  const threads = (data ?? []) as Omit<PipelineNoteThread, "messages">[];
  return withStaffEmails(await attachMessages(threads as PipelineNoteThread[]));
}

export async function getPipelineNoteThread(
  context: AdminContext,
  id: string,
  markRead = false,
): Promise<PipelineNoteThread | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("pipeline_note_threads")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const thread = data as Omit<PipelineNoteThread, "messages">;
  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId || (thread.to_staff_id !== staffId && thread.created_by_staff_id !== staffId)) {
      return null;
    }
  }
  if (markRead) {
    const update = context.role === "admin"
      ? { admin_unread: false }
      : { staff_unread: false };
    await admin.from("pipeline_note_threads").update(update).eq("id", id);
  }
  const [withMessages] = await withStaffEmails(await attachMessages([thread as PipelineNoteThread]));
  return withMessages ?? null;
}
