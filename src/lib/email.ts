import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveLocale } from "@/lib/i18n";
import { makeTranslator, type Messages, type Translator } from "@/lib/i18n-shared";
import type { Enquiry } from "@/lib/types";
import { CONTACT_EMAIL, EMAIL_FROM, SITE_URL } from "@/lib/site";
import { logOutboundEmail, type EmailContact } from "@/lib/email-log";
import { logSystemEmail } from "@/lib/system-emails";
import type { StagedEmailAttachment } from "@/lib/email-attachments";
import type { EmailSignature } from "@/lib/email-signatures";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const getEmailMessages = cache(async (locale: string): Promise<Messages> => {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("ui_translations")
    .select("key, locale, value")
    .like("key", "email.%")
    .in("locale", Array.from(new Set(["en", locale])));
  if (error) {
    console.error("Failed to load email translations:", error.message);
    return {};
  }
  const messages: Messages = {};
  for (const row of data ?? []) if (row.locale === "en") messages[row.key] = row.value;
  for (const row of data ?? []) if (row.locale === locale) messages[row.key] = row.value;
  return messages;
});

async function emailT(locale: string): Promise<Translator> {
  const validLocale = await resolveLocale(locale);
  return makeTranslator(await getEmailMessages(validLocale));
}

export interface MailResult {
  sent: boolean;
  error?: string;
  resendId?: string | null;
}

async function sendMail({
  to,
  subject,
  html,
  replyTo,
  contact,
  createdByEmail,
  assignedStaffId,
  attachments,
  system = true,
}: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
  assignedStaffId?: string | null;
  attachments?: StagedEmailAttachment[];
  system?: boolean;
}): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info("[email] RESEND_API_KEY not configured - email skipped:", subject);
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }
  if (!to) return { sent: false, error: "No recipient" };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "PickleballDemoTour/1.0",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        reply_to: replyTo || CONTACT_EMAIL,
        subject,
        html,
        ...(attachments && attachments.length > 0
          ? {
              attachments: attachments.map((item) => ({
                filename: item.filename,
                content: item.contentBase64,
              })),
            }
          : {}),
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      console.error("[email] Resend error:", response.status, text.slice(0, 300));
      const error = `Resend HTTP ${response.status}`;
      if (system) {
        await logSystemEmail({ to, subject, status: "failed", error });
      } else {
        await logOutboundEmail({
          to, subject, html, status: "failed", error, contact, createdByEmail, assignedStaffId,
          attachments: attachments?.map((item) => ({ filename: item.filename, contentType: item.contentType, size: item.size, storagePath: item.storagePath })),
        });
      }
      return { sent: false, error };
    }
    let resendId: string | null = null;
    try {
      const payload = (await response.json()) as { id?: string };
      if (typeof payload.id === "string") resendId = payload.id;
    } catch {
      resendId = null;
    }
    if (system) {
      await logSystemEmail({ to, subject, status: "sent", resendEmailId: resendId });
    } else {
      await logOutboundEmail({
        to,
        subject,
        html,
        status: "sent",
        resendId,
        contact,
        createdByEmail,
        assignedStaffId,
        attachments: attachments?.map((item) => ({ filename: item.filename, contentType: item.contentType, size: item.size, storagePath: item.storagePath })),
      });
    }
    return { sent: true, resendId };
  } catch (error) {
    console.error("[email] Failed to send:", error);
    const message = "Network error";
    if (system) {
      await logSystemEmail({ to, subject, status: "failed", error: message });
    } else {
      await logOutboundEmail({
        to, subject, html, status: "failed", error: message, contact, createdByEmail, assignedStaffId,
        attachments: attachments?.map((item) => ({ filename: item.filename, contentType: item.contentType, size: item.size, storagePath: item.storagePath })),
      });
    }
    return { sent: false, error: message };
  }
}

function layout({
  title,
  preheader,
  content,
}: {
  title: string;
  preheader?: string;
  content: string;
}) {
  return `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#f6f7f9">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader ?? title)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#142038">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e4e8ef;border-radius:14px;overflow:hidden">
<tr><td style="height:4px;background:#285fbf;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:20px 28px;border-bottom:1px solid #eef1f5">
<img src="${SITE_URL}/images/logo-pickleball-demo-tour.webp" alt="Pickleball Demo Tour" height="30" style="display:block;height:30px;width:auto">
</td></tr>
<tr><td style="padding:26px 28px 6px">
<h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#142038">${escapeHtml(title)}</h1>
</td></tr>
<tr><td style="padding:18px 28px 28px">
${content}
</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #eef1f5;color:#6b7788;font-size:12px;line-height:1.6">
<p style="margin:0">Pickleball Demo Tour</p>
<p style="margin:4px 0 0"><a href="${SITE_URL}/en/privacy" style="color:#285fbf;text-decoration:none">Privacy Policy</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:#285fbf;text-decoration:none">${CONTACT_EMAIL}</a></p>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function localizedLayout({
  t,
  locale,
  title,
  content,
}: {
  t: Translator;
  locale: string;
  title: string;
  content: string;
}) {
  const privateUrl = `${SITE_URL}/${locale}/privacy`;
  const rtl = /^(ar|he|fa|ur)(-|$)/i.test(locale);
  const direction = rtl ? "rtl" : "ltr";
  return `<!doctype html><html lang="${escapeHtml(locale)}" dir="${direction}"><body style="margin:0;padding:0;background:#f6f7f9" dir="${direction}">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(title)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#142038" dir="${direction}">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e4e8ef;border-radius:14px;overflow:hidden">
<tr><td style="height:4px;background:#285fbf;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:20px 28px;border-bottom:1px solid #eef1f5">
<img src="${SITE_URL}/images/logo-pickleball-demo-tour.webp" alt="${escapeHtml(t("email.brand"))}" height="30" style="display:block;height:30px;width:auto">
</td></tr>
<tr><td style="padding:26px 28px 6px">
<h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#142038">${escapeHtml(title)}</h1>
</td></tr>
<tr><td style="padding:18px 28px 28px">
${content}
</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #eef1f5;color:#6b7788;font-size:12px;line-height:1.6">
<p style="margin:0">${escapeHtml(t("email.footer"))}</p>
<p style="margin:4px 0 0">${escapeHtml(t("email.automated"))}</p>
<p style="margin:4px 0 0"><a href="${privateUrl}" style="color:#285fbf;text-decoration:none">${escapeHtml(t("email.privacy"))}</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:#285fbf;text-decoration:none">${escapeHtml(t("email.contact"))}</a></p>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function p(text: string) {
  return `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#334155">${escapeHtml(text)}</p>`;
}

function button(label: string, href: string) {
  return `<p style="margin:22px 0 8px"><a href="${escapeHtml(href)}" style="display:inline-block;background:#285fbf;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 20px;border-radius:10px">${escapeHtml(label)}</a></p>`;
}

function rows(items: [string, string | null | undefined][]) {
  const filtered = items.filter(([, value]) => value && String(value).trim().length > 0);
  if (filtered.length === 0) return "";
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;border:1px solid #e2e5ea;border-radius:12px;border-collapse:separate;overflow:hidden;font-size:14px">${filtered
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 14px;background:#f4f5f6;color:#5b6675;width:36%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:10px 14px;color:#142038;font-weight:600">${escapeHtml(String(value))}</td></tr>`,
    )
    .join("")}</table>`;
}

export async function getBrandEmailContext(brandId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("brands")
    .select("name, contact_email, locale")
    .eq("id", brandId)
    .maybeSingle();
  const row = data as { name: string; contact_email: string | null; locale: string | null } | null;
  return {
    name: row?.name ?? "Brand",
    email: row?.contact_email ?? "",
    locale: row?.locale ?? "en",
  };
}

// ---------- Admin notifications (English) ----------

export async function sendEnquiryNotification(
  enquiry: Enquiry,
  recipient: string,
): Promise<MailResult> {
  const labels: Record<string, string> = {
    brand: "Brand enquiry",
    club: "Club & organizer enquiry",
    player: "Player enquiry",
  };
  const label = labels[enquiry.type] ?? enquiry.type;
  const content = `${rows([
    ["Type", label],
    ["Name", enquiry.contact_name],
    ["Email", enquiry.email],
    ["Phone", enquiry.phone],
    ["WhatsApp", enquiry.whatsapp],
    ["WeChat", enquiry.wechat],
    ["Zalo", enquiry.zalo],
    ["Organization", enquiry.organization],
    ["Region", enquiry.region],
    ["Country", enquiry.country],
    ["City", enquiry.city],
    ["Website", enquiry.website],
    ["Instagram", enquiry.instagram],
    ["TikTok", enquiry.tiktok],
    ["Preferred dates", enquiry.preferred_dates],
    ["Message", enquiry.message],
    ["Submitted", enquiry.created_at],
  ])}${button("Open admin enquiries", `${SITE_URL}/admin/enquiries`)}`;
  return sendMail({
    to: recipient,
    replyTo: enquiry.email,
    subject: `New ${label} — ${enquiry.contact_name}${enquiry.organization ? ` (${enquiry.organization})` : ""}`,
    html: layout({ title: `New ${label}`, content }),
    contact: { source: "enquiry", id: enquiry.id },
  });
}

export async function sendAdminNewTester(
  tester: { full_name: string; email: string; country: string; region?: string | null; city: string; brands: string[]; eventTitle?: string | null },
  recipient: string,
  contactId?: string,
): Promise<MailResult> {
  const content = `${rows([
    ["Name", tester.full_name],
    ["Email", tester.email],
    ["Region", tester.region],
    ["Country", tester.country],
    ["City", tester.city],
    ["Brands", tester.brands.join(", ")],
    ["Event", tester.eventTitle || "Not specified"],
  ])}${button("Open admin testers", `${SITE_URL}/admin/testers`)}`;
  return sendMail({
    to: recipient,
    replyTo: tester.email,
    subject: `New tester — ${tester.full_name}`,
    html: layout({ title: "New tester registration", content }),
    contact: contactId ? { source: "tester", id: contactId } : undefined,
  });
}

export async function sendAdminNewJobApplication({
  recipient,
  applicationId,
  applicantName,
  applicantEmail,
  offerTitle,
}: {
  recipient: string;
  applicationId: string;
  applicantName: string;
  applicantEmail: string;
  offerTitle: string;
}) {
  const content = `${rows([
    ["Applicant", applicantName],
    ["Email", applicantEmail],
    ["Position", offerTitle],
  ])}${button("Open application", `${SITE_URL}/admin/hiring/applications/${applicationId}`)}`;
  return sendMail({
    to: recipient,
    replyTo: applicantEmail,
    subject: `New job application — ${applicantName} (${offerTitle})`,
    html: layout({ title: "New job application", content }),
  });
}

export async function sendAdminNewSubmission({
  brandName,
  brandId,
  type,
  recipient,
}: {
  brandName: string;
  brandId?: string;
  type: string;
  recipient: string;
}) {
  const content = `${rows([
    ["Brand", brandName],
    ["Type", type.replaceAll("_", " ")],
  ])}${button("Review approvals", `${SITE_URL}/admin/approvals`)}`;
  return sendMail({
    to: recipient,
    subject: `New submission pending — ${brandName}`,
    html: layout({ title: "New submission awaiting review", content }),
    contact: brandId ? { source: "brand", id: brandId } : undefined,
  });
}

export async function sendAdminInvoiceRequest({
  brandName,
  brandId,
  titles,
  recipient,
}: {
  brandName: string;
  brandId?: string;
  titles: string[];
  recipient: string;
}) {
  const content = `${rows([
    ["Brand", brandName],
    ["Invoices", titles.join(", ")],
  ])}${button("Open admin invoices", `${SITE_URL}/admin/invoices`)}`;
  return sendMail({
    to: recipient,
    subject: `New invoice request — ${brandName}`,
    html: layout({ title: "New invoice request", content }),
    contact: brandId ? { source: "brand", id: brandId } : undefined,
  });
}

function euros(cents: number): string {
  return `EUR ${(cents / 100).toFixed(2)}`;
}

export async function sendAdminStaffPaymentRequest({
  recipient,
  staffEmail,
  eventTitle,
  requestType,
  amountCents,
  invoiceNumber,
  invoiceDate,
  requestNote,
}: {
  recipient: string;
  staffEmail: string;
  eventTitle: string;
  requestType: "reimbursement" | "commission";
  amountCents: number;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  requestNote?: string | null;
}): Promise<MailResult> {
  const typeLabel = requestType === "commission" ? "Commission invoice" : "Expense reimbursement";
  const content = `${rows([
    ["Staff", staffEmail],
    ["Event", eventTitle],
    ["Request type", typeLabel],
    ["Amount", euros(amountCents)],
    ["Invoice number", invoiceNumber],
    ["Invoice date", invoiceDate],
    ["Staff note", requestNote],
  ])}${button("Open staff payment requests", `${SITE_URL}/admin/accounting?tab=payments#staff-payment-requests`)}`;
  return sendMail({
    to: recipient,
    replyTo: staffEmail,
    subject: `New ${typeLabel.toLowerCase()} request — ${eventTitle}`,
    html: layout({ title: "Staff payment request", content }),
  });
}

export async function sendStaffPaymentRequestStatus({
  to,
  staffEmail,
  eventTitle,
  requestType,
  amountCents,
  status,
  paymentReference,
  paidDate,
  rejectionReason,
}: {
  to: string;
  staffEmail: string;
  eventTitle: string;
  requestType: "reimbursement" | "commission";
  amountCents: number;
  status: "paid" | "rejected";
  paymentReference?: string | null;
  paidDate?: string | null;
  rejectionReason?: string | null;
}): Promise<MailResult> {
  const typeLabel = requestType === "commission" ? "Commission invoice" : "Expense reimbursement";
  const content = `${p(
    status === "paid"
      ? "Your payment request has been paid offline by the admin team."
      : "Your payment request was not approved. Review the reason below and submit a corrected request if appropriate.",
  )}${rows([
    ["Staff", staffEmail],
    ["Event", eventTitle],
    ["Request type", typeLabel],
    ["Amount", euros(amountCents)],
    ["Status", status === "paid" ? "Paid" : "Rejected"],
    ["Payment date", paidDate],
    ["Payment reference", paymentReference],
    ["Reason", rejectionReason],
  ])}${button("Open accounting", `${SITE_URL}/admin/accounting?tab=payments#payments`)}`;
  return sendMail({
    to,
    subject: `${status === "paid" ? "Payment request paid" : "Payment request rejected"} — ${eventTitle}`,
    html: layout({ title: status === "paid" ? "Payment request paid" : "Payment request rejected", content }),
  });
}

export async function sendAdminEventProposal({
  recipient,
  staffEmail,
  title,
  category,
  city,
  country,
  startDate,
  endDate,
  budgetCents,
  venue,
  estimatedPlayers,
}: {
  recipient: string;
  staffEmail: string;
  title: string;
  category: string;
  city: string;
  country: string;
  startDate: string;
  endDate?: string | null;
  budgetCents: number;
  venue?: string | null;
  estimatedPlayers?: number | null;
}): Promise<MailResult> {
  const content = `${rows([
    ["Proposed by", staffEmail],
    ["Event", title],
    ["Category", category],
    ["Location", `${city}, ${country}`],
    ["Venue", venue],
    ["Dates", endDate ? `${startDate} to ${endDate}` : startDate],
    ["Estimated players", estimatedPlayers ? String(estimatedPlayers) : null],
    ["Approved direct budget", euros(budgetCents)],
  ])}${button("Review event proposals", `${SITE_URL}/admin/event-proposals`)}`;
  return sendMail({
    to: recipient,
    replyTo: staffEmail,
    subject: `New event proposal — ${title}`,
    html: layout({ title: "New staff event proposal", content }),
  });
}

export async function sendStaffEventProposalStatus({
  to,
  staffEmail,
  title,
  status,
  adminNote,
  eventId,
}: {
  to: string;
  staffEmail: string;
  title: string;
  status: "approved" | "rejected";
  adminNote?: string | null;
  eventId?: string | null;
}): Promise<MailResult> {
  const content = `${p(
    status === "approved"
      ? "Your event proposal has been approved and published to the tour schedule."
      : "Your event proposal was not approved. Review the admin note below.",
  )}${rows([
    ["Staff", staffEmail],
    ["Event", title],
    ["Status", status === "approved" ? "Approved" : "Rejected"],
    ["Admin note", adminNote],
  ])}${
    status === "approved" && eventId
      ? button("Open my events", `${SITE_URL}/admin/events/propose`)
      : button("Open event proposals", `${SITE_URL}/admin/events/propose`)
  }`;
  return sendMail({
    to,
    subject: `${status === "approved" ? "Event proposal approved" : "Event proposal rejected"} — ${title}`,
    html: layout({
      title: status === "approved" ? "Event proposal approved" : "Event proposal rejected",
      content,
    }),
  });
}

export async function sendAdminBrandBillingUpdated({
  recipient,
  brandName,
  brandId,
  legalName,
  vatNumber,
  billingAddress,
  billingCity,
  billingPostalCode,
  billingCountry,
  registrationNumber,
  billingContactName,
  billingEmail,
  updatedByEmail,
}: {
  recipient: string;
  brandName: string;
  brandId: string;
  legalName: string;
  vatNumber?: string | null;
  billingAddress: string;
  billingCity: string;
  billingPostalCode?: string | null;
  billingCountry: string;
  registrationNumber?: string | null;
  billingContactName?: string | null;
  billingEmail?: string | null;
  updatedByEmail?: string | null;
}): Promise<MailResult> {
  const content = `${rows([
    ["Brand", brandName],
    ["Updated by", updatedByEmail],
    ["Legal entity name", legalName],
    ["VAT / tax number", vatNumber],
    ["Billing address", billingAddress],
    ["Billing city", billingCity],
    ["Postal code", billingPostalCode],
    ["Billing country", billingCountry],
    ["Registration number", registrationNumber],
    ["Billing contact name", billingContactName],
    ["Billing email", billingEmail],
  ])}${button("Open brand in admin", `${SITE_URL}/admin/brands/${brandId}`)}`;
  return sendMail({
    to: recipient,
    replyTo: billingEmail || undefined,
    subject: `Brand invoicing information updated — ${brandName}`,
    html: layout({ title: "Brand invoicing information updated", content }),
    contact: { source: "brand", id: brandId },
  });
}

export async function sendAdminBrandPortalCreated({
  brandName,
  brandId,
  email,
  recipient,
}: {
  brandName: string;
  brandId?: string;
  email: string;
  recipient: string;
}) {
  const content = `${rows([
    ["Brand", brandName],
    ["Portal email", email],
  ])}${button("Open admin brands", `${SITE_URL}/admin/brands`)}`;
  return sendMail({
    to: recipient,
    subject: `Brand portal access created — ${brandName}`,
    html: layout({ title: "Brand portal access created", content }),
    contact: brandId ? { source: "brand", id: brandId } : undefined,
  });
}

// ---------- Player / tester emails (localized) ----------

export async function sendEnquiryConfirmation({
  to,
  name,
  locale,
  contactId,
}: {
  to: string;
  name: string;
  locale: string;
  contactId?: string;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name }))}${p(t("email.enquiry.intro"))}${button(t("email.contact"), `mailto:${CONTACT_EMAIL}`)}${p(t("email.team"))}`;
  return sendMail({
    to,
    subject: t("email.enquiry.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.enquiry.title"), content }),
    contact: contactId ? { source: "enquiry", id: contactId } : undefined,
  });
}

export async function sendTesterConfirmation({
  to,
  name,
  locale,
  brands,
  eventTitle,
  contactId,
}: {
  to: string;
  name: string;
  locale: string;
  brands: string[];
  eventTitle?: string | null;
  contactId?: string;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name }))}${p(t("email.tester.intro"))}${rows([
    [t("email.label.brands"), brands.join(", ")],
    [t("email.label.event"), eventTitle || "—"],
  ])}${p(t("email.team"))}`;
  return sendMail({
    to,
    subject: t("email.tester.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.tester.title"), content }),
    contact: contactId ? { source: "tester", id: contactId } : undefined,
  });
}

// ---------- Brand emails (localized) ----------

function portalLink(locale: string, path = "/brand-portal") {
  return `${SITE_URL}${path}`;
}

export async function sendBrandPortalInvite({
  to,
  brandName,
  email,
  password,
  locale,
}: {
  to: string;
  brandName: string;
  email: string;
  password: string;
  loginUrl?: string;
  locale?: string;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale ?? "en"), resolveLocale(locale ?? "en")]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.brandInvite.intro"))}${rows([
    [t("email.label.email"), email],
    [t("email.label.password"), password],
  ])}${button(t("email.brandInvite.cta"), portalLink(valid))}${p(t("email.brandInvite.security"))}`;
  return sendMail({
    to,
    subject: t("email.brandInvite.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.brandInvite.title"), content }),
  });
}

export async function sendBrandPasswordResetEmail({
  to,
  brandName,
  password,
  locale,
}: {
  to: string;
  brandName: string;
  password: string;
  locale?: string;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale ?? "en"), resolveLocale(locale ?? "en")]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.brandReset.intro"))}${rows([
    [t("email.label.email"), to],
    [t("email.label.password"), password],
  ])}${button(t("email.brandInvite.cta"), portalLink(valid))}${p(t("email.brandInvite.security"))}`;
  return sendMail({
    to,
    subject: t("email.brandReset.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.brandReset.title"), content }),
  });
}

export async function sendSubmissionReceived({
  to,
  brandName,
  locale,
}: {
  to: string;
  brandName: string;
  locale: string;
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.submission.intro"))}${button(t("email.viewPortal"), portalLink(valid))}`;
  return sendMail({
    to,
    subject: t("email.submission.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.submission.title"), content }),
  });
}

export async function sendSubmissionDecision({
  to,
  brandName,
  locale,
  approved,
  note,
}: {
  to: string;
  brandName: string;
  locale: string;
  approved: boolean;
  note?: string | null;
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const key = approved ? "submissionApproved" : "submissionRejected";
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t(`email.${key}.intro`))}${rows([
    [t("email.submissionNote"), note],
  ])}${button(t("email.viewPortal"), portalLink(valid))}`;
  return sendMail({
    to,
    subject: t(`email.${key}.subject`),
    html: localizedLayout({ t, locale: valid, title: t(`email.${key}.title`), content }),
  });
}

export async function sendEventRequestConfirmation({
  to,
  brandName,
  locale,
  events,
}: {
  to: string;
  brandName: string;
  locale: string;
  events: { title: string; regionLabel?: string }[];
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.eventRequest.intro"))}${rows(events.map((event) => [t("email.label.event"), event.regionLabel ? `${event.title} — ${event.regionLabel}` : event.title]))}${p(t("email.regionNote"))}${button(t("email.viewPortal"), portalLink(valid, "/brand-portal/schedule"))}`;
  return sendMail({
    to,
    subject: t("email.eventRequest.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.eventRequest.title"), content }),
  });
}

export async function sendInvoiceRequestReceived({
  to,
  brandName,
  locale,
  invoiceTitles,
}: {
  to: string;
  brandName: string;
  locale: string;
  invoiceTitles: string[];
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.invoiceRequest.intro"))}${rows(invoiceTitles.map((title) => [t("email.label.invoice"), title]))}${button(t("email.viewPortal"), portalLink(valid, "/brand-portal/schedule"))}`;
  return sendMail({
    to,
    subject: t("email.invoiceRequest.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.invoiceRequest.title"), content }),
  });
}

export async function sendInvoiceAvailable({
  to,
  brandName,
  locale,
  invoiceTitle,
}: {
  to: string;
  brandName: string;
  locale: string;
  invoiceTitle: string;
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.invoiceAvailable.intro"))}${rows([[t("email.label.invoice"), invoiceTitle]])}${button(t("email.invoiceAvailable.cta"), portalLink(valid, "/brand-portal/billing"))}`;
  return sendMail({
    to,
    subject: t("email.invoiceAvailable.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.invoiceAvailable.title"), content }),
  });
}

export async function sendPaymentConfirmed({
  to,
  brandName,
  locale,
  invoiceTitle,
}: {
  to: string;
  brandName: string;
  locale: string;
  invoiceTitle: string;
}) {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.paymentConfirmed.intro"))}${rows([[t("email.label.invoice"), invoiceTitle]])}${button(t("email.invoiceAvailable.cta"), portalLink(valid, "/brand-portal/billing"))}`;
  return sendMail({
    to,
    subject: t("email.paymentConfirmed.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.paymentConfirmed.title"), content }),
  });
}

export async function sendBrandRefundNotification({
  to,
  brandName,
  locale,
  refundNumber,
  eventTitle,
  amountCents,
  refunded,
}: {
  to: string;
  brandName: string;
  locale: string;
  refundNumber: string;
  eventTitle: string;
  amountCents: number;
  refunded: boolean;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const intro = refunded ? t("email.refund.introCompleted") : t("email.refund.introPending");
  const content = `${p(t("email.greeting", { name: brandName }))}${p(intro)}${rows([
    [t("email.label.event"), eventTitle],
    [t("email.refund.document"), refundNumber],
    [t("email.label.amount"), `EUR ${(amountCents / 100).toFixed(2)}`],
  ])}${button(t("email.refund.cta"), portalLink(valid, "/brand-portal/billing"))}`;
  return sendMail({
    to,
    subject: t("email.refund.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.refund.title"), content }),
  });
}

export async function sendStaffInvite({
  to,
  password,
  reset = false,
}: {
  to: string;
  password: string;
  reset?: boolean;
}): Promise<MailResult> {
  const content = `${p(`Hello,`)}${p(
    reset
      ? "Your Pickleball Demo Tour staff password has been reset. Use the credentials below to sign in to the admin dashboard."
      : "A staff account has been created for you on Pickleball Demo Tour. Use the credentials below to sign in to the admin dashboard.",
  )}${rows([
    ["Email", to],
    ["Temporary password", password],
  ])}${button("Open staff dashboard", `${SITE_URL}/admin/login`)}${p(
    "Keep these credentials private. Your access is limited to the regions and countries assigned by the administrator.",
  )}`;
  return sendMail({
    to,
    subject: reset ? "Your staff password has been reset" : "Your Pickleball Demo Tour staff access",
    html: layout({
      title: reset ? "Staff password reset" : "Staff access",
      content,
    }),
  });
}


// ---------- Admin/staff manual reply ----------

export async function sendAdminReplyEmail({
  to,
  subject,
  body,
  contact,
  createdByEmail,
  assignedStaffId,
  attachments,
  signature,
}: {
  to: string;
  subject: string;
  body: string;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
  assignedStaffId?: string | null;
  attachments?: StagedEmailAttachment[];
  signature?: EmailSignature | null;
}): Promise<MailResult> {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#334155">${escapeHtml(item).replaceAll("\n", "<br>")}</p>`)
    .join("");
  const whatsappDigits = signature?.whatsapp ? signature.whatsapp.replace(/[^\d]/g, "") : "";
  const zaloId = signature?.zalo ? signature.zalo.replace(/[\s+()\-.]/g, "") : "";
  const contactLines = signature
    ? [
        signature.email ? `<a href="mailto:${escapeHtml(signature.email)}" style="color:#5b6675;text-decoration:none">${escapeHtml(signature.email)}</a>` : "",
        signature.whatsapp && whatsappDigits
          ? `WhatsApp: <a href="https://wa.me/${whatsappDigits}" style="color:#285fbf;text-decoration:none">${escapeHtml(signature.whatsapp)}</a>`
          : signature.whatsapp
            ? `WhatsApp: ${escapeHtml(signature.whatsapp)}`
            : "",
        signature.zalo && zaloId
          ? `Zalo: <a href="https://zalo.me/${encodeURIComponent(zaloId)}" style="color:#285fbf;text-decoration:none">${escapeHtml(signature.zalo)}</a>`
          : signature.zalo
            ? `Zalo: ${escapeHtml(signature.zalo)}`
            : "",
        signature.wechat ? `WeChat: ${escapeHtml(signature.wechat)}` : "",
      ].filter(Boolean)
    : [];
  const signatureHtml =
    signature && signature.enabled && signature.displayName
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 0;border-top:1px solid #e2e5ea;padding-top:14px;font-size:13px;line-height:1.55;color:#334155"><tr><td><p style="margin:0 0 4px">Kind regards,</p><p style="margin:0;font-size:15px;font-weight:700;color:#142038">${escapeHtml(signature.displayName)}</p>${signature.roleTitle ? `<p style="margin:0;color:#5b6675">${escapeHtml(signature.roleTitle)}</p>` : ""}${contactLines.length ? `<p style="margin:2px 0 0;color:#5b6675">${contactLines.join(" &nbsp;·&nbsp; ")}</p>` : ""}</td></tr></table>`
      : "";
  const html = layout({
    title: subject,
    content: `${paragraphs}${signatureHtml}<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#5b6675">Pickleball Demo Tour · <a href="mailto:${CONTACT_EMAIL}" style="color:#285fbf">${CONTACT_EMAIL}</a></p>`,
  });
  return sendMail({
    to,
    subject,
    html,
    replyTo: CONTACT_EMAIL,
    contact,
    createdByEmail,
    assignedStaffId,
    attachments,
    system: false,
  });
}
