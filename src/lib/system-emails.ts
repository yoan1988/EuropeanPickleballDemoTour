import { createAdminClient } from "@/lib/supabase/admin";

export async function logSystemEmail({
  to,
  subject,
  status,
  error,
  resendEmailId,
}: {
  to: string;
  subject: string;
  status: "sent" | "failed";
  error?: string | null;
  resendEmailId?: string | null;
}) {
  try {
    const admin = createAdminClient();
    const { error: insertError } = await admin.from("system_emails").insert({
      to_email: to,
      subject,
      status,
      error: error ?? null,
      resend_email_id: resendEmailId ?? null,
    });
    if (insertError) console.error("Failed to log system email:", insertError.message);
  } catch (logError) {
    console.error("System email logging error:", logError);
  }
}
