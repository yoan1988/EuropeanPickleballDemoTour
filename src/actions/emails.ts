"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import {
  getEmailAttachment,
  getEmailContactDetails,
  getScopedEmailMessage,
  type EmailContact,
} from "@/lib/email-log";
import {
  retryInboundEmailAttachment,
  stageOutboundEmailAttachments,
} from "@/lib/email-attachments";
import { getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { sendAdminReplyEmail } from "@/lib/email";
import { resolveSignatureForContext } from "@/lib/email-signatures";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRegions } from "@/lib/regions";
import { isEmail } from "@/lib/validation";
import { readContactFormValues, validateContactCore } from "@/lib/contact-fields";
import { resolveContactLocation } from "@/lib/contact-location";
import { getStaffEffectiveScope, staffScopeAllowsWithScope } from "@/lib/admin-scope";
import { EMAIL_ATTACHMENT_BUCKET } from "@/lib/email-attachments";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function attachmentsFromForm(formData: FormData) {
  const files = formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  return stageOutboundEmailAttachments(files);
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
  if (contact && context.role === "staff" && !(await staffCanUseContact(context, contact))) {
    redirect(`/admin/emails/${id}?error=contact`);
  }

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
  const staged = await attachmentsFromForm(formData);
  if (staged.error) redirect(`/admin/emails/${id}?error=attachment`);
  const signature = await resolveSignatureForContext(context);
  const messageIdHeader = message.message_id_header ?? message.message_id ?? null;
  const referencesHeader = [message.references_header, messageIdHeader]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" ") || null;

  const result = await sendAdminReplyEmail({
    to,
    subject: subject.slice(0, 250),
    body,
    contact,
    createdByEmail: context.user.email ?? null,
    assignedStaffId: message.assigned_staff_id ?? null,
    attachments: staged.attachments,
    signature,
    inReplyTo: messageIdHeader,
    referencesHeader,
  });
  if (!result.sent) {
    redirect(`/admin/emails/${id}?error=send`);
  }
  if (message.direction === "inbound") {
    const admin = createAdminClient();
    await admin
      .from("email_messages")
      .update({
        handled_at: new Date().toISOString(),
        handled_by_email: context.user.email ?? null,
      })
      .eq("id", message.id);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath("/admin");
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

  const staged = await attachmentsFromForm(formData);
  if (staged.error) redirect(`${back}&error=attachment`);
  const signature = await resolveSignatureForContext(context);

  const result = await sendAdminReplyEmail({
    to,
    subject,
    body,
    contact,
    createdByEmail: context.user.email ?? null,
    attachments: staged.attachments,
    signature,
  });
  if (!result.sent) {
    redirect(`${back}&error=send`);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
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
      handled_at: null,
      handled_by_email: null,
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to assign email:", error.message);
    redirect(`/admin/emails/${id}?error=assign`);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath("/admin/contacts");
  revalidatePath("/admin");
  redirect(`/admin/emails/${id}?assigned=1`);
}

export async function markEmailHandled(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const message = await getScopedEmailMessage(context, id);
  if (!message || message.direction !== "inbound") redirect("/admin/emails");
  const markHandled = value(formData, "handled") !== "0";
  const admin = createAdminClient();
  const { error } = await admin
    .from("email_messages")
    .update({
      handled_at: markHandled ? new Date().toISOString() : null,
      handled_by_email: markHandled ? context.user.email ?? null : null,
    })
    .eq("id", message.id);
  if (error) {
    console.error("Failed to update email handled state:", error.message);
    redirect(`/admin/emails/${id}?error=handled`);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/emails/${id}`);
  revalidatePath("/admin");
  redirect(`/admin/emails/${id}?handled=${markHandled ? "1" : "0"}`);
}

export async function retryEmailAttachment(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const attachmentId = value(formData, "attachment_id");
  const emailId = value(formData, "email_id");
  const attachment = await getEmailAttachment(attachmentId);
  const message = await getScopedEmailMessage(context, emailId);
  if (!attachment || !message || attachment.email_message_id !== message.id) {
    redirect("/admin/emails");
  }
  await retryInboundEmailAttachment(attachmentId);
  revalidatePath(`/admin/emails/${emailId}`);
  redirect(`/admin/emails/${emailId}?attachment_retry=1`);
}

export async function deleteEmailMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return;
  const admin = createAdminClient();
  const { data: attachments } = await admin
    .from("email_attachments")
    .select("storage_path")
    .eq("email_message_id", id);
  const { error } = await admin.from("email_messages").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete email message:", error.message);
    redirect("/admin/emails?error=delete");
  }
  const paths = ((attachments ?? []) as { storage_path: string | null }[])
    .map((row) => row.storage_path)
    .filter((path): path is string => Boolean(path));
  if (paths.length > 0) {
    await admin.storage.from(EMAIL_ATTACHMENT_BUCKET).remove(paths).catch(() => undefined);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  redirect("/admin/emails?deleted=1");
}



export async function attachEmailToContact(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const emailId = value(formData, "email_id");
  const rawContact = value(formData, "contact");
  const message = await getScopedEmailMessage(context, emailId);
  if (!message) redirect("/admin/emails");
  if (message.contact_id) redirect(`/admin/emails/${emailId}?error=has_contact`);

  const separator = rawContact.indexOf(":");
  const source = separator > 0 ? rawContact.slice(0, separator) : "";
  const contactId = separator > 0 ? rawContact.slice(separator + 1) : "";
  if (
    !contactId ||
    (source !== "enquiry" && source !== "tester" && source !== "brand")
  ) {
    redirect(`/admin/emails/${emailId}?error=contact`);
  }
  const contact: EmailContact = { source, id: contactId };
  if (!(await staffCanUseContact(context, contact))) {
    redirect(`/admin/emails/${emailId}?error=contact`);
  }
  const details = await getEmailContactDetails(contact);
  if (!details) redirect(`/admin/emails/${emailId}?error=contact`);
  if (context.role !== "admin") {
    const addresses = [message.from_email, ...(message.to_emails ?? [])].map((item) => item.trim().toLowerCase());
    if (!addresses.includes(details.email.trim().toLowerCase())) {
      redirect(`/admin/emails/${emailId}?error=contact_mismatch`);
    }
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("email_messages")
    .update({ contact_source: contact.source, contact_id: contact.id })
    .eq("id", emailId);
  if (error) {
    console.error("Failed to attach email to contact:", error.message);
    redirect(`/admin/emails/${emailId}?error=attach`);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/emails/${emailId}`);
  revalidatePath(details.href);
  redirect(`/admin/emails/${emailId}?attached=1`);
}

export async function createContactFromEmail(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const emailId = value(formData, "email_id");
  const message = await getScopedEmailMessage(context, emailId);
  if (!message) redirect("/admin/emails");
  if (message.contact_id) redirect(`/admin/emails/${emailId}?error=has_contact`);

  const values = readContactFormValues(formData);
  const regions = await getRegions();
  if (Object.keys(validateContactCore(values, regions)).length > 0) {
    redirect(`/admin/emails/${emailId}?error=contact_invalid`);
  }
  const location = await resolveContactLocation({
    region: values.region,
    country: values.country,
    requireCountry: context.role === "staff",
  });
  if (location.error) redirect(`/admin/emails/${emailId}?error=contact_invalid`);
  values.region = location.region ?? "";
  values.country = location.country ?? "";
  if (context.role === "staff") {
    const staff = context.staff;
    const scope = await getStaffEffectiveScope(staff);
    if (!values.region || !values.country || !staffScopeAllowsWithScope(scope, { region: values.region, country: values.country })) {
      redirect(`/admin/emails/${emailId}?error=contact_scope`);
    }
  }

  const admin = createAdminClient();
  let assignedStaffId: string | null = null;
  if (context.role === "staff") {
    if (!context.staff?.id) redirect(`/admin/emails/${emailId}?error=contact_save`);
    assignedStaffId = context.staff.id;
  } else if (message.assigned_staff_id) {
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", message.assigned_staff_id)
      .eq("active", true)
      .maybeSingle();
    assignedStaffId = staff ? message.assigned_staff_id : null;
  }

  const now = new Date().toISOString();
  const { data: inserted, error } = await admin
    .from("enquiries")
    .insert({
      type: values.type,
      contact_name: values.contact_name.slice(0, 200),
      email: values.email.slice(0, 254),
      phone: values.phone ? values.phone.slice(0, 50) : null,
      whatsapp: values.whatsapp ? values.whatsapp.slice(0, 50) : null,
      wechat: values.wechat ? values.wechat.slice(0, 100) : null,
      zalo: values.zalo ? values.zalo.slice(0, 100) : null,
      organization: values.organization ? values.organization.slice(0, 200) : null,
      role_title: values.role_title ? values.role_title.slice(0, 160) : null,
      region: values.region || null,
      country: values.country ? values.country.slice(0, 120) : null,
      city: values.city ? values.city.slice(0, 120) : null,
      website: values.website ? values.website.slice(0, 300) : null,
      instagram: values.instagram ? values.instagram.slice(0, 200) : null,
      tiktok: values.tiktok ? values.tiktok.slice(0, 200) : null,
      message: `Email from ${message.from_email}${message.subject ? ` — ${message.subject}` : ""}`.slice(0, 5000),
      estimated_participants: null,
      next_action_date: null,
      next_action_time: null,
      status: "new",
      locale: "en",
      consent: false,
      consent_at: null,
      ip_hash: "email-inbound",
      user_agent: "email-contact",
      entry_source: context.role === "admin" ? "admin" : "staff",
      created_by_email: context.user.email ?? null,
      assigned_staff_id: assignedStaffId,
      assigned_at: assignedStaffId ? now : null,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create contact from email:", error?.message);
    redirect(`/admin/emails/${emailId}?error=contact_save`);
  }
  const newId = (inserted as { id: string }).id;
  const { error: attachError } = await admin
    .from("email_messages")
    .update({ contact_source: "enquiry", contact_id: newId })
    .eq("id", emailId);
  if (attachError) {
    console.error("Failed to attach new contact to email:", attachError.message);
    await admin.from("enquiries").delete().eq("id", newId);
    redirect(`/admin/emails/${emailId}?error=attach`);
  }
  revalidatePath("/admin/emails");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/emails/${emailId}`);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath(`/admin/enquiries/${newId}`);
  redirect(`/admin/emails/${emailId}?attached=1`);
}
