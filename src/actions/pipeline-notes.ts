"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPipelineNoteThread } from "@/lib/pipeline-notes";
import { isValidNextActionTime } from "@/lib/next-action";
import { isValidDateString } from "@/lib/validation";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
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
  if (subject.length < 2 || subject.length > 200) redirect("/admin/pipeline?note_error=subject");
  if (body.length < 2 || body.length > 5000) redirect("/admin/pipeline?note_error=body");
  const admin = createAdminClient();
  let toStaffId: string | null = null;
  if (context.role === "admin") {
    const requested = value(formData, "to_staff_id");
    if (!requested) redirect("/admin/pipeline?note_error=recipient");
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", requested)
      .eq("active", true)
      .maybeSingle();
    if (!staff) redirect("/admin/pipeline?note_error=recipient");
    toStaffId = requested;
  } else if (!context.staff?.id) {
    redirect("/admin/pipeline?note_error=recipient");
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
    redirect("/admin/pipeline?note_error=save");
  }
  const threadId = (thread as { id: string }).id;
  const { error: messageError } = await admin.from("pipeline_note_messages").insert({
    thread_id: threadId,
    from_role: context.role,
    from_email: context.user.email ?? null,
    from_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
    body: body.slice(0, 5000),
  });
  if (messageError) {
    console.error("Failed to create note message:", messageError.message);
    redirect("/admin/pipeline?note_error=save");
  }
  revalidateNotes();
  redirect(`/admin/pipeline/notes/${threadId}`);
}

export async function replyToNoteThread(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const threadId = value(formData, "thread_id");
  const body = value(formData, "body");
  const thread = await getPipelineNoteThread(context, threadId);
  if (!thread) redirect("/admin/pipeline");
  if (body.length < 1 || body.length > 5000) {
    redirect(`/admin/pipeline/notes/${threadId}?note_error=body`);
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin.from("pipeline_note_messages").insert({
    thread_id: threadId,
    from_role: context.role,
    from_email: context.user.email ?? null,
    from_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
    body: body.slice(0, 5000),
  });
  if (error) {
    console.error("Failed to reply to note:", error.message);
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
  if (!thread) redirect("/admin/pipeline");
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
  await admin.from("pipeline_note_threads").delete().eq("id", threadId);
  revalidateNotes();
  redirect("/admin/pipeline?note_deleted=1");
}
