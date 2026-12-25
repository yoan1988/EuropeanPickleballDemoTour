"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import {
  getEmailContactDetails,
  getScopedEmailMessage,
  type EmailContact,
} from "@/lib/email-log";
import { getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { sendAdminReplyEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validation";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function staffCanUseContact(
  context: Awaited<ReturnType<typeof requireStaffContext>>,
  contact: EmailContact,
): Promise<boolean> {
  if (context.role === "admin") return true;
  if (contact.source === "brand") return false;
  const scoped =
    contact.source === "tester"
      ? await getScopedTester(context, contact.id)
      : await getScopedEnquiry(context, contact.id);
  return Boolean(scoped);
}

export async function replyToEmail(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const message = await getScopedEmailMessage(context, id);
  if (!message) redirect("/admin/emails");

  const contact: EmailContact | null =
    message.contact_source && message.contact_id
      ? { source: message.contact_source, id: message.contact_id }
      : null;
  let to = "";
  let contactHref = "/admin/emails";

  if (message.direction === "inbound") {
    // Replying to an assigned incoming email goes to its sender.
    to = message.from_email;
    if (!isEmail(to)) redirect(`/admin/emails/${id}?error=contact`);
    if (contact) {
      const details = await getEmailContactDetails(contact);
      if (details) contactHref = details.href;
    }
  } else {
    if (!contact) redirect(`/admin/emails/${id}?error=contact`);
    const details = await getEmailContactDetails(contact);
    if (!details || !details.email || !isEmail(details.email)) {
      redirect(`/admin/emails/${id}?error=contact`);
    }
    if (
      message.assigned_staff_id !== context.staff?.id &&
      !(await staffCanUseContact(context, contact))
    ) {
      redirect(`/admin/emails/${id}?error=contact`);
    }
    to = details.email;
    contactHref = details.href;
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
    to,
    subject: subject.slice(0, 250),
    body,
    contact,
    createdByEmail: context.user.email ?? null,
    assignedStaffId: message.assigned_staff_id ?? null,
  });
  if (!result.sent) {
    redirect(`/admin/emails/${id}?error=send`);
  }
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath(contactHref);
  redirect(`/admin/emails/${id}?sent=1`);
}

export async function sendNewContactEmail(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const rawContact = value(formData, "contact");
  const separator = rawContact.indexOf(":");
  const source = separator > 0 ? rawContact.slice(0, separator) : "";
  const contactId = separator > 0 ? rawContact.slice(separator + 1) : "";
  const subject = value(formData, "subject");
  const body = value(formData, "body");
  const back = `/admin/emails/new?contact=${encodeURIComponent(rawContact)}`;

  if (
    !contactId ||
    (source !== "enquiry" && source !== "tester" && source !== "brand")
  ) {
    redirect("/admin/emails/new?error=contact");
  }
  const contact: EmailContact = { source, id: contactId };
  if (!(await staffCanUseContact(context, contact))) {
    redirect(`${back}&error=contact`);
  }
  const details = await getEmailContactDetails(contact);
  const to = details?.email ?? "";
  if (!details || !isEmail(to)) {
    redirect(`${back}&error=contact`);
  }
  if (!subject || subject.length > 250 || !body || body.length > 5000) {
    redirect(`${back}&error=invalid`);
  }

  const result = await sendAdminReplyEmail({
    to,
    subject,
    body,
    contact,
    createdByEmail: context.user.email ?? null,
  });
  if (!result.sent) {
    redirect(`${back}&error=send`);
  }
  revalidatePath("/admin/emails");
  revalidatePath(details.href);
  redirect("/admin/emails?sent=1");
}

export async function assignIncomingEmail(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  const staffId = value(formData, "staff_id");
  const admin = createAdminClient();
  const { data: message } = await admin
    .from("email_messages")
    .select("id, direction")
    .eq("id", id)
    .maybeSingle();
  if (!message || (message as { direction?: string }).direction !== "inbound") {
    redirect("/admin/emails");
  }
  if (staffId) {
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", staffId)
      .eq("active", true)
      .maybeSingle();
    if (!staff) redirect(`/admin/emails/${id}?error=assign`);
  }
  const { error } = await admin
    .from("email_messages")
    .update({
      assigned_staff_id: staffId || null,
      assigned_at: staffId ? new Date().toISOString() : null,
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to assign email:", error.message);
    redirect(`/admin/emails/${id}?error=assign`);
  }
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath("/admin/contacts");
  redirect(`/admin/emails/${id}?assigned=1`);
}

export async function deleteEmailMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return;
  const admin = createAdminClient();
  const { error } = await admin.from("email_messages").delete().eq("id", id);
  if (error) console.error("Failed to delete email message:", error.message);
  revalidatePath("/admin/emails");
  redirect("/admin/emails?deleted=1");
}
