"use server";

import { redirect } from "next/navigation";
import { requireStaffContext } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import {
  getEmailContactDetails,
  getScopedEmailMessage,
} from "@/lib/email-log";
import { getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { sendAdminReplyEmail } from "@/lib/email";
import { isEmail } from "@/lib/validation";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function replyToEmail(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const message = await getScopedEmailMessage(context, id);
  if (!message) redirect("/admin/emails");
  if (!message.contact_source || !message.contact_id) {
    redirect(`/admin/emails/${id}?error=contact`);
  }

  const details = await getEmailContactDetails({
    source: message.contact_source,
    id: message.contact_id,
  });
  if (!details || !details.email || !isEmail(details.email)) {
    redirect(`/admin/emails/${id}?error=contact`);
  }

  if (context.role === "staff") {
    if (message.contact_source === "brand") {
      redirect(`/admin/emails/${id}?error=contact`);
    }
    const scoped =
      message.contact_source === "tester"
        ? await getScopedTester(context, message.contact_id)
        : await getScopedEnquiry(context, message.contact_id);
    if (!scoped) redirect(`/admin/emails/${id}?error=contact`);
  }

  const body = value(formData, "body");
  const rawSubject = value(formData, "subject");
  if (!body || body.length > 5000) {
    redirect(`/admin/emails/${id}?error=invalid`);
  }
  if (!rawSubject || rawSubject.length > 250) {
    redirect(`/admin/emails/${id}?error=invalid`);
  }
  const subject = /^re:/i.test(rawSubject) ? rawSubject : `Re: ${rawSubject}`;

  const result = await sendAdminReplyEmail({
    to: details.email,
    subject: subject.slice(0, 250),
    body,
    contact: { source: message.contact_source, id: message.contact_id },
    createdByEmail: context.user.email ?? null,
  });
  if (!result.sent) {
    redirect(`/admin/emails/${id}?error=send`);
  }
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath(details.href);
  redirect(`/admin/emails/${id}?sent=1`);
}
