import { NextResponse } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPipelineNoteThread } from "@/lib/pipeline-notes";
import { getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { NOTE_ATTACHMENT_BUCKET, type NoteAttachmentRow } from "@/lib/note-attachments";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getCurrentAdminContext();
  if (!context) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const admin = createAdminClient();
  const { data: attachmentData } = await admin
    .from("note_attachments")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!attachmentData) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }
  const attachment = attachmentData as NoteAttachmentRow;
  let allowed = false;
  if (attachment.note_kind === "pipeline_message") {
    const { data: message } = await admin
      .from("pipeline_note_messages")
      .select("thread_id")
      .eq("id", attachment.note_id)
      .maybeSingle();
    const threadId = (message as { thread_id?: string } | null)?.thread_id;
    if (threadId) {
      const thread = await getPipelineNoteThread(context, threadId, false);
      allowed = Boolean(thread);
    }
  } else {
    const { data: note } = await admin
      .from("contact_notes")
      .select("source, record_id")
      .eq("id", attachment.note_id)
      .maybeSingle();
    const row = note as { source?: string; record_id?: string } | null;
    if (row?.record_id && (row.source === "enquiry" || row.source === "tester")) {
      const record =
        row.source === "tester"
          ? await getScopedTester(context, row.record_id)
          : await getScopedEnquiry(context, row.record_id);
      allowed = Boolean(record);
    }
  }
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { data, error } = await admin.storage
    .from(NOTE_ATTACHMENT_BUCKET)
    .createSignedUrl(attachment.storage_path, 60, { download: attachment.filename });
  if (error || !data?.signedUrl) {
    console.error("Could not sign note attachment URL:", error?.message);
    return NextResponse.json({ error: "Could not download attachment" }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl, 302);
}
