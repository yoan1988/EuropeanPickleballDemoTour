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
import { getRegions } from "@/lib/regions";
import { scopeAllowed } from "@/lib/admin-scope";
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


const CONTACT_TYPES = ["brand", "club", "player", "other"] as const;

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

  const type = value(formData, "type");
  const contactName = value(formData, "contact_name");
  const email = value(formData, "email").toLowerCase();
  const organization = value(formData, "organization");
  const roleTitle = value(formData, "role_title");
  const region = value(formData, "region");
  const country = value(formData, "country");
  const city = value(formData, "city");

  if (
    !(CONTACT_TYPES as readonly string[]).includes(type) ||
    contactName.length < 2 ||
    !isEmail(email) ||
    !region ||
    !country
  ) {
    redirect(`/admin/emails/${emailId}?error=contact_invalid`);
  }
  const regions = await getRegions();
  if (!regions.some((item) => item.code === region)) {
    redirect(`/admin/emails/${emailId}?error=contact_invalid`);
  }
  if (!scopeAllowed(context, { region, country })) {
    redirect(`/admin/emails/${emailId}?error=contact_scope`);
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
      type,
      contact_name: contactName.slice(0, 200),
      email: email.slice(0, 254),
      organization: organization ? organization.slice(0, 200) : null,
      role_title: roleTitle ? roleTitle.slice(0, 160) : null,
      region,
      country: country.slice(0, 120),
      city: city ? city.slice(0, 120) : null,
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
    redirect(`/admin/emails/${emailId}?error=attach`);
  }
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${emailId}`);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath(`/admin/enquiries/${newId}`);
  redirect(`/admin/emails/${emailId}?attached=1`);
}
