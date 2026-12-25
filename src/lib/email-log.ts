import { createAdminClient } from "@/lib/supabase/admin";
import { applyScope, scopeAllowed } from "@/lib/admin-scope";
import type { AdminContext } from "@/lib/auth";
import type {
  EmailContactSource,
  EmailMessage,
} from "@/lib/types";
import { CONTACT_EMAIL } from "@/lib/site";

export interface EmailContact {
  source: EmailContactSource;
  id: string;
}

export async function findEmailContact(email: string): Promise<EmailContact | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("admin_contacts")
    .select("source, id")
    .eq("email", normalized)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) {
    console.error("Failed to find contact for email:", error.message);
    return null;
  }
  const contact = ((data ?? []) as EmailContact[])[0];
  if (contact) return contact;
  const { data: brand } = await admin
    .from("brands")
    .select("id")
    .eq("contact_email", normalized)
    .limit(1);
  const brandRow = ((brand ?? []) as { id: string }[])[0];
  return brandRow ? { source: "brand", id: brandRow.id } : null;
}

export async function logOutboundEmail({
  to,
  subject,
  html,
  status,
  resendId,
  error,
  contact,
  createdByEmail,
}: {
  to: string;
  subject: string;
  html: string;
  status: "sent" | "failed";
  resendId?: string | null;
  error?: string | null;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
}) {
  try {
    const resolvedContact = contact ?? (await findEmailContact(to));
    const admin = createAdminClient();
    const { error: insertError } = await admin.from("email_messages").insert({
      direction: "outbound",
      status,
      resend_email_id: resendId ?? null,
      from_email: CONTACT_EMAIL,
      from_name: "Pickleball Demo Tour",
      to_emails: [to],
      subject,
      body_html: html,
      error: error ?? null,
      contact_source: resolvedContact?.source ?? null,
      contact_id: resolvedContact?.id ?? null,
      created_by_email: createdByEmail ?? null,
      created_at: new Date().toISOString(),
    });
    if (insertError) {
      console.error("Failed to log outbound email:", insertError.message);
    }
  } catch (logError) {
    console.error("Outbound email logging error:", logError);
  }
}

export async function logInboundEmail({
  resendEmailId,
  messageId,
  fromEmail,
  fromName,
  toEmails,
  subject,
  bodyText,
  bodyHtml,
  error,
  contact,
  createdAt,
}: {
  resendEmailId: string;
  messageId?: string | null;
  fromEmail: string;
  fromName?: string | null;
  toEmails: string[];
  subject: string;
  bodyText?: string | null;
  bodyHtml?: string | null;
  error?: string | null;
  contact?: EmailContact | null;
  createdAt?: string | null;
}): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("email_messages")
      .select("id, body_text, body_html")
      .eq("resend_email_id", resendEmailId)
      .maybeSingle();
    if (existing) {
      const row = existing as { id: string; body_text: string | null; body_html: string | null };
      if ((!row.body_text && !row.body_html) && (bodyText || bodyHtml)) {
        await admin
          .from("email_messages")
          .update({ body_text: bodyText ?? null, body_html: bodyHtml ?? null, error: error ?? null })
          .eq("id", row.id);
      }
      return true;
    }
    const resolvedContact = contact ?? (await findEmailContact(fromEmail));
    const { error: insertError } = await admin.from("email_messages").insert({
      direction: "inbound",
      status: "received",
      resend_email_id: resendEmailId,
      message_id: messageId ?? null,
      from_email: fromEmail,
      from_name: fromName ?? null,
      to_emails: toEmails,
      subject,
      body_text: bodyText ?? null,
      body_html: bodyHtml ?? null,
      error: error ?? null,
      contact_source: resolvedContact?.source ?? null,
      contact_id: resolvedContact?.id ?? null,
      created_at: createdAt || new Date().toISOString(),
    });
    if (insertError) {
      console.error("Failed to log inbound email:", insertError.message);
      return false;
    }
    return true;
  } catch (logError) {
    console.error("Inbound email logging error:", logError);
    return false;
  }
}

export interface EmailInboxFilters {
  direction?: "all" | "inbound" | "outbound";
  contact?: "all" | "enquiry" | "tester" | "brand" | "unassigned";
  q?: string;
  from?: string;
  to?: string;
  page?: number;
}

export const EMAIL_PAGE_SIZE = 30;

async function staffAllowedContactIds(context: AdminContext): Promise<string[]> {
  const admin = createAdminClient();
  let query = admin
    .from("admin_contacts")
    .select("id")
    .in("source", ["enquiry", "tester"]);
  query = applyScope(query, context);
  const { data, error } = await query;
  if (error) {
    console.error("Failed to resolve staff email scope:", error.message);
    return [];
  }
  return ((data ?? []) as { id: string }[]).map((row) => row.id);
}

export async function getEmailInbox(
  context: AdminContext,
  filters: EmailInboxFilters,
): Promise<{ rows: EmailMessage[]; total: number; page: number; pages: number }> {
  const admin = createAdminClient();
  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  const staffIds = context.role === "staff" ? await staffAllowedContactIds(context) : null;
  if (staffIds && staffIds.length === 0) {
    return { rows: [], total: 0, page: 1, pages: 1 };
  }

  let query = admin
    .from("email_messages")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  let queryError = false;

  if (filters.direction && filters.direction !== "all") {
    query = query.eq("direction", filters.direction);
  }
  if (filters.contact && filters.contact !== "all") {
    if (filters.contact === "unassigned") {
      if (staffIds) return { rows: [], total: 0, page: 1, pages: 1 };
      query = query.is("contact_id", null);
    } else {
      query = query.eq("contact_source", filters.contact);
    }
  }
  if (staffIds) {
    if (filters.contact === "brand" || filters.contact === "unassigned") {
      return { rows: [], total: 0, page: 1, pages: 1 };
    }
    query = query.in("contact_id", staffIds).in("contact_source", ["enquiry", "tester"]);
  }
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);
  const term = (filters.q ?? "").replace(/[,()%{}]/g, " ").trim().slice(0, 80);
  if (term) {
    query = query.or(`subject.ilike.%${term}%,from_email.ilike.%${term}%,body_text.ilike.%${term}%`);
  }
  const start = (page - 1) * EMAIL_PAGE_SIZE;
  const { data, error, count } = await query.range(start, start + EMAIL_PAGE_SIZE - 1);
  if (error) {
    console.error("Failed to load email inbox:", error.message);
    queryError = true;
  }
  if (queryError) return { rows: [], total: 0, page: 1, pages: 1 };
  const total = count ?? 0;
  return {
    rows: (data ?? []) as EmailMessage[],
    total,
    page,
    pages: Math.max(1, Math.ceil(total / EMAIL_PAGE_SIZE)),
  };
}

export async function getScopedEmailMessage(
  context: AdminContext,
  id: string,
): Promise<EmailMessage | null> {
  if (!id) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("email_messages")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const message = data as EmailMessage;
  if (context.role === "admin") return message;
  if (
    !message.contact_id ||
    (message.contact_source !== "enquiry" && message.contact_source !== "tester")
  ) {
    return null;
  }
  const { data: contact } = await admin
    .from("admin_contacts")
    .select("region, country")
    .eq("id", message.contact_id)
    .eq("source", message.contact_source)
    .maybeSingle();
  if (!contact || !scopeAllowed(context, contact as { region?: string | null; country?: string | null })) {
    return null;
  }
  return message;
}

export interface EmailContactDetails extends EmailContact {
  name: string;
  email: string;
  href: string;
  label: string;
}

export async function getEmailContactDetails(
  contact: EmailContact,
): Promise<EmailContactDetails | null> {
  const admin = createAdminClient();
  if (contact.source === "enquiry") {
    const { data } = await admin
      .from("enquiries")
      .select("contact_name, email")
      .eq("id", contact.id)
      .maybeSingle();
    const row = data as { contact_name: string; email: string } | null;
    if (!row) return null;
    return { ...contact, name: row.contact_name, email: row.email, href: `/admin/enquiries/${contact.id}`, label: "Enquiry" };
  }
  if (contact.source === "tester") {
    const { data } = await admin
      .from("testers")
      .select("full_name, email")
      .eq("id", contact.id)
      .maybeSingle();
    const row = data as { full_name: string; email: string } | null;
    if (!row) return null;
    return { ...contact, name: row.full_name, email: row.email, href: `/admin/testers/${contact.id}`, label: "Tester" };
  }
  const { data } = await admin
    .from("brands")
    .select("name, contact_email")
    .eq("id", contact.id)
    .maybeSingle();
  const row = data as { name: string; contact_email: string | null } | null;
  if (!row) return null;
  return {
    ...contact,
    name: row.name,
    email: row.contact_email ?? "",
    href: `/admin/brands/${contact.id}`,
    label: "Brand",
  };
}

export async function getContactEmails(
  source: EmailContactSource,
  id: string,
  limit = 20,
): Promise<EmailMessage[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("email_messages")
    .select("*")
    .eq("contact_source", source)
    .eq("contact_id", id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Failed to load contact emails:", error.message);
    return [];
  }
  return (data ?? []) as EmailMessage[];
}
