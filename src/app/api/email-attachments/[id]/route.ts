import { NextResponse } from "next/server";
import { getCurrentAdminContext } from "@/lib/auth";
import { getEmailAttachment, getScopedEmailMessage } from "@/lib/email-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMAIL_ATTACHMENT_BUCKET } from "@/lib/email-attachments";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getCurrentAdminContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const attachment = await getEmailAttachment(id);
  if (!attachment || !attachment.storage_path) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }
  const message = await getScopedEmailMessage(context, attachment.email_message_id);
  if (!message) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(EMAIL_ATTACHMENT_BUCKET)
    .createSignedUrl(attachment.storage_path, 60, { download: attachment.filename });
  if (error || !data?.signedUrl) {
    console.error("Failed to sign attachment URL:", error?.message);
    return NextResponse.json({ error: "Could not download attachment" }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl, 302);
}
