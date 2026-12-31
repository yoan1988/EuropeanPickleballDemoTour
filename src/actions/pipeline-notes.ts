"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPipelineNoteThread } from "@/lib/pipeline-notes";
import { isValidNextActionTime } from "@/lib/next-action";
import { isValidDateString } from "@/lib/validation";
import {
  deleteStoredNoteAttachments,
  stageNoteAttachments,
  type StagedNoteAttachment,
} from "@/lib/note-attachments";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function filesFromForm(formData: FormData): File[] {
  return formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

async function linkNoteAttachments(
  admin: ReturnType<typeof createAdminClient>,
  noteId: string,
  attachments: StagedNoteAttachment[],
  uploadedByEmail: string | null,
): Promise<{ error?: string }> {
  if (attachments.length === 0) return {};
  const { error } = await admin.from("note_attachments").insert(
    attachments.map((attachment) => ({
      note_kind: "pipeline_message",
      note_id: noteId,
      filename: attachment.filename,
      content_type: attachment.contentType,
      size_bytes: attachment.size,
      storage_path: attachment.storagePath,
      uploaded_by_email: uploadedByEmail,
    })),
  );
  if (error) {
    console.error("Failed to link note attachments:", error.message);
    return { error: error.message };
  }
  return {};
}

function revalidateNotes() {
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
}

export async function createNoteThread(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const subject = value(formData, "subject");
  const body = value(formData, "body");
  if (subject.length < 2 || subject.length > 200) redirect("/admin/team-notes?note_error=subject");
  if (body.length < 2 || body.length > 5000) redirect("/admin/team-notes?note_error=body");
  const admin = createAdminClient();
  let toStaffId: string | null = null;
  if (context.role === "admin") {
    const requested = value(formData, "to_staff_id");
    if (!requested) redirect("/admin/team-notes?note_error=recipient");
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", requested)
      .eq("active", true)
      .maybeSingle();
    if (!staff) redirect("/admin/team-notes?note_error=recipient");
    toStaffId = requested;
  } else if (!context.staff?.id) {
    redirect("/admin/team-notes?note_error=recipient");
  }
  const staged = await stageNoteAttachments(filesFromForm(formData));
  if (staged.error) {
    redirect(`/admin/team-notes?note_error=${staged.error.includes("type") || staged.error.includes("large") || staged.error.includes("Maximum") || staged.error.includes("total") ? "attachment" : "save"}`);
  }
  const now = new Date().toISOString();
  const { data: thread, error } = await admin
    .from("pipeline_note_threads")
    .insert({
      subject: subject.slice(0, 200),
      status: "new",
      to_staff_id: toStaffId,
      created_by_role: context.role,
      created_by_email: context.user.email ?? null,
      created_by_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
      admin_unread: context.role === "staff",
      staff_unread: context.role === "admin",
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !thread) {
    console.error("Failed to create note thread:", error?.message);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect("/admin/team-notes?note_error=save");
  }
  const threadId = (thread as { id: string }).id;
  const { data: message, error: messageError } = await admin
    .from("pipeline_note_messages")
    .insert({
      thread_id: threadId,
      from_role: context.role,
      from_email: context.user.email ?? null,
      from_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
      body: body.slice(0, 5000),
    })
    .select("id")
    .single();
  if (messageError || !message) {
    console.error("Failed to create note message:", messageError?.message);
    await admin.from("pipeline_note_threads").delete().eq("id", threadId);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect("/admin/team-notes?note_error=save");
  }
  const messageId = (message as { id: string }).id;
  const linked = await linkNoteAttachments(
    admin,
    messageId,
    staged.attachments,
    context.user.email ?? null,
  );
  if (linked.error) {
    await admin.from("pipeline_note_messages").delete().eq("id", messageId);
    await admin.from("pipeline_note_threads").delete().eq("id", threadId);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect("/admin/team-notes?note_error=save");
  }
  revalidateNotes();
  redirect(`/admin/pipeline/notes/${threadId}`);
}

export async function replyToNoteThread(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const threadId = value(formData, "thread_id");
  const body = value(formData, "body");
  const thread = await getPipelineNoteThread(context, threadId);
  if (!thread) redirect("/admin/team-notes");
  if (body.length < 1 || body.length > 5000) {
    redirect(`/admin/pipeline/notes/${threadId}?note_error=body`);
  }
  const staged = await stageNoteAttachments(filesFromForm(formData));
  if (staged.error) {
    redirect(`/admin/pipeline/notes/${threadId}?note_error=${staged.error.includes("type") || staged.error.includes("large") || staged.error.includes("Maximum") || staged.error.includes("total") ? "attachment" : "save"}`);
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: message, error } = await admin
    .from("pipeline_note_messages")
    .insert({
      thread_id: threadId,
      from_role: context.role,
      from_email: context.user.email ?? null,
      from_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
      body: body.slice(0, 5000),
    })
    .select("id")
    .single();
  if (error || !message) {
    console.error("Failed to reply to note:", error?.message);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect(`/admin/pipeline/notes/${threadId}?note_error=save`);
  }
  const messageId = (message as { id: string }).id;
  const linked = await linkNoteAttachments(
    admin,
    messageId,
    staged.attachments,
    context.user.email ?? null,
  );
  if (linked.error) {
    await admin.from("pipeline_note_messages").delete().eq("id", messageId);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect(`/admin/pipeline/notes/${threadId}?note_error=save`);
  }
  await admin
    .from("pipeline_note_threads")
    .update({
      admin_unread: context.role === "staff",
      staff_unread: context.role === "admin",
      updated_at: now,
    })
    .eq("id", threadId);
  revalidateNotes();
  revalidatePath(`/admin/pipeline/notes/${threadId}`);
  revalidatePath("/admin", "layout");
  redirect(`/admin/pipeline/notes/${threadId}?replied=1`);
}

export async function updateNoteThread(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const threadId = value(formData, "thread_id");
  const thread = await getPipelineNoteThread(context, threadId);
  if (!thread) redirect("/admin/team-notes");
  const status = value(formData, "status");
  if (!["new", "in_progress", "done"].includes(status)) {
    redirect(`/admin/pipeline/notes/${threadId}?note_error=status`);
  }
  const rawDate = value(formData, "next_action_date");
  const rawTime = value(formData, "next_action_time");
  if (
    (rawDate && !isValidDateString(rawDate)) ||
    (rawTime && !isValidNextActionTime(rawTime))
  ) {
    redirect(`/admin/pipeline/notes/${threadId}?note_error=date`);
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("pipeline_note_threads")
    .update({
      status,
      next_action_date: rawDate || null,
      next_action_time: rawDate && rawTime ? rawTime : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", threadId);
  if (error) console.error("Failed to update note thread:", error.message);
  revalidateNotes();
  revalidatePath(`/admin/pipeline/notes/${threadId}`);
  revalidatePath("/admin", "layout");
  redirect(`/admin/pipeline/notes/${threadId}?saved=1`);
}

export async function deleteNoteThread(formData: FormData): Promise<void> {
  await requireAdmin();
  const threadId = value(formData, "thread_id");
  const admin = createAdminClient();
  const { data: messages } = await admin
    .from("pipeline_note_messages")
    .select("id")
    .eq("thread_id", threadId);
  const messageIds = ((messages ?? []) as { id: string }[]).map((message) => message.id);
  if (messageIds.length > 0) {
    const { data: attachments } = await admin
      .from("note_attachments")
      .select("id, storage_path")
      .eq("note_kind", "pipeline_message")
      .in("note_id", messageIds);
    const rows = (attachments ?? []) as { id: string; storage_path: string }[];
    if (rows.length > 0) {
      await deleteStoredNoteAttachments(rows.map((row) => row.storage_path));
      await admin
        .from("note_attachments")
        .delete()
        .eq("note_kind", "pipeline_message")
        .in("note_id", messageIds);
    }
  }
  const { error: deleteError } = await admin.from("pipeline_note_threads").delete().eq("id", threadId);
  if (deleteError) {
    console.error("Failed to delete note thread:", deleteError.message);
    redirect("/admin/team-notes?note_error=save");
  }
  revalidateNotes();
  redirect("/admin/team-notes?note_deleted=1");
}
