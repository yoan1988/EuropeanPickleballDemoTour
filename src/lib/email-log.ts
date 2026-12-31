import { createAdminClient } from "@/lib/supabase/admin";
import {
  applyScope,
  getStaffEffectiveScope,
  scopeAllowed,
} from "@/lib/admin-scope";
import type { AdminContext } from "@/lib/auth";
import type {
  EmailContactSource,
  EmailMessage,
} from "@/lib/types";
import { CONTACT_EMAIL } from "@/lib/site";
import type { EmailAttachment } from "@/lib/types";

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


function normalizeSubject(subject: string | null | undefined): string {
  return (subject ?? "")
    .replace(/^(re|fwd|fw)\s*:\s*/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

async function resolveOrCreateEmailThread({
  contact,
  subject,
  assignedStaffId,
  inReplyTo,
  referencesHeader,
}: {
  contact?: EmailContact | null;
  subject: string;
  assignedStaffId?: string | null;
  inReplyTo?: string | null;
  referencesHeader?: string | null;
}): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const refIds = [inReplyTo, ...(referencesHeader ?? "").split(/\s+/)]
      .map((item) => item?.trim())
      .filter((item): item is string => Boolean(item));
    if (refIds.length > 0) {
      const { data: linked } = await admin
        .from("email_messages")
        .select("thread_id")
        .in("message_id", refIds)
        .not("thread_id", "is", null)
        .limit(1);
      const linkedThread = ((linked ?? []) as { thread_id: string | null }[])[0]?.thread_id;
      if (linkedThread) return linkedThread;
    }
    if (contact) {
      const { data: existing } = await admin
        .from("email_threads")
        .select("id")
        .eq("contact_source", contact.source)
        .eq("contact_id", contact.id)
        .order("last_message_at", { ascending: false })
        .limit(1);
      const existingThread = ((existing ?? []) as { id: string }[])[0]?.id;
      if (existingThread) return existingThread;
    }
    const normalized = normalizeSubject(subject);
    if (!contact && normalized) {
      const { data: existing } = await admin
        .from("email_threads")
        .select("id")
        .is("contact_id", null)
        .eq("subject", normalized)
        .order("last_message_at", { ascending: false })
        .limit(1);
      const existingThread = ((existing ?? []) as { id: string }[])[0]?.id;
      if (existingThread) return existingThread;
    }
    const now = new Date().toISOString();
    const { data: created, error } = await admin
      .from("email_threads")
      .insert({
        subject: normalized || subject || null,
        contact_source: contact?.source ?? null,
        contact_id: contact?.id ?? null,
        assigned_staff_id: assignedStaffId ?? null,
        last_message_at: now,
        created_at: now,
        updated_at: now,
      })
      .select("id")
      .single();
    if (error || !created) {
      console.error("Failed to create email thread:", error?.message);
      return null;
    }
    return (created as { id: string }).id;
  } catch (threadError) {
    console.error("Email thread resolution error:", threadError);
    return null;
  }
}

async function touchEmailThread(threadId: string | null, at: string) {
  if (!threadId) return;
  try {
    const admin = createAdminClient();
    await admin
      .from("email_threads")
      .update({ last_message_at: at, updated_at: new Date().toISOString() })
      .eq("id", threadId);
  } catch {}
}

export async function logOutboundEmail({
  to,
  subject,
  fromName = "Pickleball Demo Tour",
  text,
  html,
  status,
  resendId,
  error,
  contact,
  createdByEmail,
  assignedStaffId,
  attachments,
}: {
  to: string;
  subject: string;
  fromName?: string;
  text?: string | null;
  html?: string | null;
  status: "sent" | "failed";
  resendId?: string | null;
  error?: string | null;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
  assignedStaffId?: string | null;
  attachments?: { filename: string; contentType: string; size: number; storagePath: string }[];
}) {
  try {
    const resolvedContact = contact ?? (await findEmailContact(to));
    const admin = createAdminClient();
    const threadId = await resolveOrCreateEmailThread({
      contact: resolvedContact,
      subject,
      assignedStaffId,
    });
    const { data: inserted, error: insertError } = await admin
      .from("email_messages")
      .insert({
        thread_id: threadId,
        direction: "outbound",
        status,
        resend_email_id: resendId ?? null,
        from_email: CONTACT_EMAIL,
        from_name: fromName,
        to_emails: [to],
        subject,
        body_text: text ?? null,
        body_html: html ?? null,
        error: error ?? null,
        contact_source: resolvedContact?.source ?? null,
        contact_id: resolvedContact?.id ?? null,
        assigned_staff_id: assignedStaffId ?? null,
        assigned_at: assignedStaffId ? new Date().toISOString() : null,
        created_by_email: createdByEmail ?? null,
        created_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (insertError) {
      console.error("Failed to log outbound email:", insertError.message);
    } else if (inserted) {
      await touchEmailThread(threadId, new Date().toISOString());
      if (attachments?.length) {
      const messageId = (inserted as { id: string }).id;
      const { error: attachmentError } = await admin.from("email_attachments").insert(
        attachments.map((item) => ({
          email_message_id: messageId,
          direction: "outbound",
          filename: item.filename,
          content_type: item.contentType,
          size_bytes: item.size,
          storage_path: item.storagePath,
          fetch_error: null,
        })),
      );
        if (attachmentError) console.error("Failed to log outbound attachments:", attachmentError.message);
      }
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
  inReplyTo,
  referencesHeader,
  messageIdHeader,
}: {
  resendEmailId: string;
  messageId?: string | null;
  inReplyTo?: string | null;
  referencesHeader?: string | null;
  messageIdHeader?: string | null;
  fromEmail: string;
  fromName?: string | null;
  toEmails: string[];
  subject: string;
  bodyText?: string | null;
  bodyHtml?: string | null;
  error?: string | null;
  contact?: EmailContact | null;
  createdAt?: string | null;
}): Promise<string | null> {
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
      return row.id;
    }
    const resolvedContact = contact ?? (await findEmailContact(fromEmail));
    const threadId = await resolveOrCreateEmailThread({
      contact: resolvedContact,
      subject,
      inReplyTo,
      referencesHeader,
    });
    const { data: inserted, error: insertError } = await admin
      .from("email_messages")
      .insert({
        thread_id: threadId,
        direction: "inbound",
        status: "received",
        resend_email_id: resendEmailId,
        message_id: messageId ?? null,
        message_id_header: messageIdHeader ?? messageId ?? null,
        in_reply_to: inReplyTo ?? null,
        references_header: referencesHeader ?? null,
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
      })
      .select("id")
      .single();
    if (insertError || !inserted) {
      console.error("Failed to log inbound email:", insertError?.message);
      return null;
    }
    await touchEmailThread(threadId, createdAt || new Date().toISOString());
    return (inserted as { id: string }).id;
  } catch (logError) {
    console.error("Inbound email logging error:", logError);
    return null;
  }
}

export interface EmailInboxFilters {
  direction?: "all" | "inbound" | "outbound";
  contact?: "all" | "enquiry" | "tester" | "brand" | "no_contact";
  visibility?: string;
  q?: string;
  status?: "all" | "failed" | "sent" | "received";
  handled?: "all" | "unhandled" | "handled";
  from?: string;
  to?: string;
  page?: number;
}

export const EMAIL_PAGE_SIZE = 30;

async function staffAllowedContactIds(context: AdminContext): Promise<string[]> {
  const staffId = context.staff?.id;
  if (!staffId) return [];
  const admin = createAdminClient();
  const staffScope = await getStaffEffectiveScope(context.staff);
  let testerQuery = admin.from("testers").select("id");
  testerQuery = applyScope(testerQuery, context, staffScope.excludedCountries);
  const [enquiryResult, testerResult] = await Promise.all([
    admin.from("enquiries").select("id").eq("assigned_staff_id", staffId),
    testerQuery,
  ]);
  if (enquiryResult.error) {
    console.error("Failed to resolve staff enquiry email scope:", enquiryResult.error.message);
  }
  if (testerResult.error) {
    console.error("Failed to resolve staff tester email scope:", testerResult.error.message);
  }
  return [
    ...((enquiryResult.data ?? []) as { id: string }[]),
    ...((testerResult.data ?? []) as { id: string }[]),
  ].map((row) => row.id);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyInboxFilters(query: any, filters: EmailInboxFilters): any {
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);
  const term = (filters.q ?? "").replace(/[,()%{}]/g, " ").trim().slice(0, 80);
  if (term) {
    query = query.or(`subject.ilike.%${term}%,from_email.ilike.%${term}%,body_text.ilike.%${term}%`);
  }
  return query;
}

function emptyInbox() {
  return { rows: [] as EmailMessage[], total: 0, page: 1, pages: 1 };
}

async function getStaffEmailInbox(
  context: AdminContext,
  filters: EmailInboxFilters,
): Promise<{ rows: EmailMessage[]; total: number; page: number; pages: number }> {
  const staff = context.staff;
  if (!staff) return emptyInbox();
  const admin = createAdminClient();
  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  const direction = filters.direction ?? "all";
  const contactFilter = filters.contact ?? "all";
  const allowedIds = await staffAllowedContactIds(context);
  const rows: EmailMessage[] = [];

  if (direction !== "inbound" && contactFilter !== "brand" && contactFilter !== "no_contact") {
    const sentById = new Map<string, EmailMessage>();
    if (allowedIds.length > 0) {
      let query = admin
        .from("email_messages")
        .select("*")
        .eq("direction", "outbound")
        .in("contact_source", ["enquiry", "tester"])
        .in("contact_id", allowedIds);
      if (contactFilter !== "all") query = query.eq("contact_source", contactFilter);
      query = applyInboxFilters(query, filters);
      const { data, error } = await query;
      if (error) console.error("Failed to load staff sent emails:", error.message);
      for (const row of (data ?? []) as EmailMessage[]) {
        if (!row.assigned_staff_id || row.assigned_staff_id === staff.id) {
          sentById.set(row.id, row);
        }
      }
    }
    let assignedQuery = admin
      .from("email_messages")
      .select("*")
      .eq("direction", "outbound")
      .eq("assigned_staff_id", staff.id);
    if (contactFilter !== "all") assignedQuery = assignedQuery.eq("contact_source", contactFilter);
    assignedQuery = applyInboxFilters(assignedQuery, filters);
    const { data: assignedRows, error: assignedError } = await assignedQuery;
    if (assignedError) console.error("Failed to load assigned staff sent emails:", assignedError.message);
    for (const row of (assignedRows ?? []) as EmailMessage[]) sentById.set(row.id, row);
    rows.push(...sentById.values());
  }

  if (direction !== "outbound") {
    let query = admin
      .from("email_messages")
      .select("*")
      .eq("direction", "inbound")
      .eq("assigned_staff_id", staff.id);
    if (contactFilter !== "all" && contactFilter !== "no_contact") {
      query = query.eq("contact_source", contactFilter);
    }
    query = applyInboxFilters(query, filters);
    const { data, error } = await query;
    if (error) console.error("Failed to load staff assigned emails:", error.message);
    else rows.push(...((data ?? []) as EmailMessage[]));
  }

  let filteredRows = filters.status && filters.status !== "all"
    ? rows.filter((row) => row.status === filters.status)
    : rows;
  if (filters.handled && filters.handled !== "all") {
    filteredRows = filteredRows.filter(
      (row) =>
        row.direction === "inbound" &&
        (filters.handled === "handled" ? Boolean(row.handled_at) : !row.handled_at),
    );
  }
  filteredRows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const total = filteredRows.length;
  const start = (page - 1) * EMAIL_PAGE_SIZE;
  return {
    rows: filteredRows.slice(start, start + EMAIL_PAGE_SIZE),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / EMAIL_PAGE_SIZE)),
  };
}

export async function getEmailInbox(
  context: AdminContext,
  filters: EmailInboxFilters,
): Promise<{ rows: EmailMessage[]; total: number; page: number; pages: number }> {
  if (context.role === "staff") return getStaffEmailInbox(context, filters);
  const admin = createAdminClient();
  const page = Math.max(1, Number(filters.page ?? 1) || 1);

  let query = admin
    .from("email_messages")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (filters.direction && filters.direction !== "all") {
    query = query.eq("direction", filters.direction);
  }
  if (filters.contact && filters.contact !== "all") {
    if (filters.contact === "no_contact") {
      query = query.is("contact_id", null);
    } else {
      query = query.eq("contact_source", filters.contact);
    }
  }
  if (filters.visibility && filters.visibility !== "all") {
    if (filters.visibility === "admin_only") {
      query = query.is("assigned_staff_id", null);
    } else {
      query = query.eq("assigned_staff_id", filters.visibility);
    }
  }
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.handled && filters.handled !== "all") {
    query = query.eq("direction", "inbound");
    if (filters.handled === "unhandled") query = query.is("handled_at", null);
    else query = query.not("handled_at", "is", null);
  }
  query = applyInboxFilters(query, filters);
  const start = (page - 1) * EMAIL_PAGE_SIZE;
  const { data, error, count } = await query.range(start, start + EMAIL_PAGE_SIZE - 1);
  if (error) {
    console.error("Failed to load email inbox:", error.message);
    return emptyInbox();
  }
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
  const staff = context.staff;
  if (!staff) return null;
  if (message.assigned_staff_id) {
    return message.assigned_staff_id === staff.id ? message : null;
  }
  if (message.direction === "inbound") return null;
  if (!message.contact_id) return null;
  if (message.contact_source === "enquiry") {
    const { data: enquiry } = await admin
      .from("enquiries")
      .select("id")
      .eq("id", message.contact_id)
      .eq("assigned_staff_id", staff.id)
      .maybeSingle();
    return enquiry ? message : null;
  }
  if (message.contact_source === "tester") {
    const { data: contact } = await admin
      .from("admin_contacts")
      .select("region, country")
      .eq("id", message.contact_id)
      .eq("source", "tester")
      .maybeSingle();
    if (!contact) return null;
    const staffScope = await getStaffEffectiveScope(staff);
    if (
      !scopeAllowed(
        context,
        contact as { region?: string | null; country?: string | null },
        staffScope.excludedCountries,
      )
    ) {
      return null;
    }
    return message;
  }
  return null;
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
    return { ...contact, name: row.contact_name, email: row.email, href: `/admin/contacts/enquiry/${contact.id}`, label: "Enquiry" };
  }
  if (contact.source === "tester") {
    const { data } = await admin
      .from("testers")
      .select("full_name, email")
      .eq("id", contact.id)
      .maybeSingle();
    const row = data as { full_name: string; email: string } | null;
    if (!row) return null;
    return { ...contact, name: row.full_name, email: row.email, href: `/admin/contacts/tester/${contact.id}`, label: "Tester" };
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
  context?: AdminContext,
): Promise<EmailMessage[]> {
  const admin = createAdminClient();
  const base = () =>
    admin
      .from("email_messages")
      .select("*")
      .eq("contact_source", source)
      .eq("contact_id", id);

  if (context?.role === "staff") {
    const staff = context.staff;
    if (!staff) return [];
    const [sentResult, receivedResult] = await Promise.all([
      base().eq("direction", "outbound").order("created_at", { ascending: false }).limit(limit * 2),
      base()
        .eq("direction", "inbound")
        .eq("assigned_staff_id", staff.id)
        .order("created_at", { ascending: false })
        .limit(limit),
    ]);
    if (sentResult.error) console.error("Failed to load sent contact emails:", sentResult.error.message);
    if (receivedResult.error) console.error("Failed to load received contact emails:", receivedResult.error.message);
    const visibleSent = ((sentResult.data ?? []) as EmailMessage[]).filter(
      (row) => !row.assigned_staff_id || row.assigned_staff_id === staff.id,
    );
    return [...visibleSent, ...((receivedResult.data ?? []) as EmailMessage[])]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);
  }

  const { data, error } = await base()
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Failed to load contact emails:", error.message);
    return [];
  }
  return (data ?? []) as EmailMessage[];
}

export interface ComposeContactOption {
  value: string;
  label: string;
  source: EmailContactSource;
  id: string;
  name: string;
  email: string;
}

export async function getComposeContacts(context: AdminContext): Promise<ComposeContactOption[]> {
  const admin = createAdminClient();

  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId) return [];
    const staffScope = await getStaffEffectiveScope(context.staff);
    let testerQuery = admin
      .from("testers")
      .select("id, full_name, email")
      .not("email", "is", null)
      .order("full_name", { ascending: true })
      .limit(1000);
    testerQuery = applyScope(testerQuery, context, staffScope.excludedCountries);
    const [enquiryResult, testerResult] = await Promise.all([
      admin
        .from("enquiries")
        .select("id, contact_name, email, organization")
        .eq("assigned_staff_id", staffId)
        .not("email", "is", null)
        .order("contact_name", { ascending: true })
        .limit(1000),
      testerQuery,
    ]);
    if (enquiryResult.error) console.error("Failed to load staff compose enquiries:", enquiryResult.error.message);
    if (testerResult.error) console.error("Failed to load staff compose testers:", testerResult.error.message);
    const options: ComposeContactOption[] = ((enquiryResult.data ?? []) as {
      id: string;
      contact_name: string;
      email: string | null;
      organization: string | null;
    }[])
      .filter((row) => row.email)
      .map((row) => ({
        value: `enquiry:${row.id}`,
        label: `${row.contact_name}${row.organization ? ` (${row.organization})` : ""} — ${row.email} · Enquiry`,
        source: "enquiry" as const,
        id: row.id,
        name: row.contact_name,
        email: row.email ?? "",
      }));
    for (const row of (testerResult.data ?? []) as { id: string; full_name: string; email: string | null }[]) {
      if (!row.email) continue;
      options.push({
        value: `tester:${row.id}`,
        label: `${row.full_name} — ${row.email} · Tester`,
        source: "tester",
        id: row.id,
        name: row.full_name,
        email: row.email,
      });
    }
    return options.sort((a, b) => a.label.localeCompare(b.label));
  }

  let query = admin
    .from("admin_contacts")
    .select("source, id, contact_name, email, organization")
    .not("email", "is", null)
    .order("contact_name", { ascending: true })
    .limit(1000);
  query = applyScope(query, context);
  const { data, error } = await query;
  if (error) console.error("Failed to load compose contacts:", error.message);
  const options: ComposeContactOption[] = ((data ?? []) as {
    source: "enquiry" | "tester";
    id: string;
    contact_name: string;
    email: string | null;
    organization: string | null;
  }[])
    .filter((row) => row.email)
    .map((row) => ({
      value: `${row.source}:${row.id}`,
      label: `${row.contact_name}${row.organization ? ` (${row.organization})` : ""} — ${row.email} · ${row.source === "tester" ? "Tester" : "Enquiry"}`,
      source: row.source,
      id: row.id,
      name: row.contact_name,
      email: row.email ?? "",
    }));

  const { data: brands, error: brandError } = await admin
    .from("brands")
    .select("id, name, contact_email")
    .not("contact_email", "is", null)
    .order("name", { ascending: true })
    .limit(1000);
  if (brandError) console.error("Failed to load brand compose contacts:", brandError.message);
  for (const brand of (brands ?? []) as { id: string; name: string; contact_email: string | null }[]) {
    if (!brand.contact_email) continue;
    options.push({
      value: `brand:${brand.id}`,
      label: `${brand.name} — ${brand.contact_email} · Brand`,
      source: "brand",
      id: brand.id,
      name: brand.name,
      email: brand.contact_email,
    });
  }
  return options.sort((a, b) => a.label.localeCompare(b.label));
}


export async function getEmailAttachments(messageId: string): Promise<EmailAttachment[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("email_attachments")
    .select("*")
    .eq("email_message_id", messageId)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Failed to load email attachments:", error.message);
    return [];
  }
  return (data ?? []) as EmailAttachment[];
}

export async function getEmailAttachment(id: string): Promise<EmailAttachment | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("email_attachments")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("Failed to load email attachment:", error.message);
    return null;
  }
  return (data as EmailAttachment | null) ?? null;
}

export async function getEmailThreadMessages(
  context: AdminContext,
  threadId: string | null,
): Promise<EmailMessage[]> {
  if (!threadId) return [];
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("email_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) {
    console.error("Failed to load email thread:", error.message);
    return [];
  }
  const rows = (data ?? []) as EmailMessage[];
  if (context.role === "admin") return rows;
  const visible: EmailMessage[] = [];
  for (const row of rows) {
    const scoped = await getScopedEmailMessage(context, row.id);
    if (scoped) visible.push(scoped);
  }
  return visible;
}
