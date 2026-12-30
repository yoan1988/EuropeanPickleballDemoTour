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

function linkifyEscapedText(value: string): string {
  return value.replace(/https?:\/\/[^\s<]+/g, (raw) => {
    const match = raw.match(/^([\s\S]*?)([.,;:!?)\]]*)$/);
    const url = match?.[1] ?? raw;
    const trailing = match?.[2] ?? "";
    if (!url) return raw;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#52b1e8;text-decoration:underline">${url}</a>${trailing}`;
  });
}

const getEmailMessages = cache(async (locale: string): Promise<Messages> => {
  const admin = createAdminClient();
  const locales = Array.from(new Set(["en", locale]));
  const rows: { key: string; locale: string; value: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("ui_translations")
      .select("key, locale, value")
      .like("key", "email.%")
      .in("locale", locales)
      .order("key", { ascending: true })
      .order("locale", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("Failed to load email translations:", error.message);
      return {};
    }
    const chunk = (data ?? []) as { key: string; locale: string; value: string }[];
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  const messages: Messages = {};
  for (const row of rows) if (row.locale === "en") messages[row.key] = row.value;
  for (const row of rows) if (row.locale === locale) messages[row.key] = row.value;
  return messages;
});

async function emailT(locale: string): Promise<Translator> {
  const validLocale = await resolveLocale(locale);
  return makeTranslator(await getEmailMessages(validLocale));
}

export async function getEmailTranslator(locale = "en"): Promise<{ t: Translator; locale: string }> {
  const [t, validLocale] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  return { t, locale: validLocale };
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
  return `<!doctype html><html lang="${escapeHtml(locale)}" dir="${direction}"><body style="margin:0;padding:0;background:#f4f5f6" dir="${direction}">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(title)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f6;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0d2650" dir="${direction}">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e5ea;border-radius:14px;overflow:hidden">
<tr><td style="height:4px;background:#52b1e8;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:20px 28px;border-bottom:1px solid #e2e5ea">
<img src="${SITE_URL}/images/pickleball-demo-tour-logo.webp" alt="${escapeHtml(t("email.brand"))}" height="30" style="display:block;height:30px;width:auto">
</td></tr>
<tr><td style="padding:26px 28px 6px">
<h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#0d2650">${escapeHtml(title)}</h1>
</td></tr>
<tr><td style="padding:18px 28px 28px">
${content}
</td></tr>
<tr><td style="padding:16px 28px;background:#f4f5f6;border-top:1px solid #e2e5ea;color:#5b6675;font-size:12px;line-height:1.6">
<p style="margin:0">${escapeHtml(t("email.footer"))}</p>
<p style="margin:4px 0 0">${escapeHtml(t("email.automated"))}</p>
<p style="margin:4px 0 0"><a href="${privateUrl}" style="color:#52b1e8;text-decoration:none">${escapeHtml(t("email.privacy"))}</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:#52b1e8;text-decoration:none">${escapeHtml(t("email.contact"))}</a></p>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function p(text: string) {
  return `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0d2650">${escapeHtml(text)}</p>`;
}

function button(label: string, href: string) {
  return `<p style="margin:22px 0 8px"><a href="${escapeHtml(href)}" style="display:inline-block;background:#52b1e8;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 20px;border-radius:10px">${escapeHtml(label)}</a></p>`;
}

function rows(items: [string, string | null | undefined][]) {
  const filtered = items.filter(([, value]) => value && String(value).trim().length > 0);
  if (filtered.length === 0) return "";
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;border:1px solid #e2e5ea;border-radius:12px;border-collapse:separate;overflow:hidden;font-size:14px">${filtered
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 14px;background:#f4f5f6;color:#5b6675;width:36%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:10px 14px;color:#0d2650;font-weight:600">${escapeHtml(String(value))}</td></tr>`,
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

// ---------- Internal notifications (locale defaults to English) ----------

export async function sendEnquiryNotification(
  enquiry: Enquiry,
  recipient: string,
  locale = "en",
): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const typeLabel = t(`email.enquiryType.${enquiry.type}`);
  const content = `${rows([
    [t("email.label.type"), typeLabel],
    [t("email.label.name"), enquiry.contact_name],
    [t("email.label.email"), enquiry.email],
    [t("email.label.phone"), enquiry.phone],
    [t("email.label.whatsapp"), enquiry.whatsapp],
    [t("email.label.wechat"), enquiry.wechat],
    [t("email.label.zalo"), enquiry.zalo],
    [t("email.label.organization"), enquiry.organization],
    [t("email.label.region"), enquiry.region],
    [t("email.label.country"), enquiry.country],
    [t("email.label.city"), enquiry.city],
    [t("email.label.website"), enquiry.website],
    [t("email.label.instagram"), enquiry.instagram],
    [t("email.label.tiktok"), enquiry.tiktok],
    [t("email.label.preferredDates"), enquiry.preferred_dates],
    [t("email.label.message"), enquiry.message],
    [t("email.label.submitted"), enquiry.created_at],
  ])}${button(t("email.enquiryNotification.open"), `${SITE_URL}/admin/enquiries`)}`;
  return sendMail({
    to: recipient,
    replyTo: enquiry.email,
    subject: `${t("email.enquiryNotification.subject", { type: typeLabel, name: enquiry.contact_name })}${enquiry.organization ? ` (${enquiry.organization})` : ""}`,
    html: localizedLayout({
      t,
      locale: validLocale,
      title: t("email.enquiryNotification.title", { type: typeLabel }),
      content,
    }),
    contact: { source: "enquiry", id: enquiry.id },
  });
}

export async function sendAdminNewTester(
  tester: { full_name: string; email: string; country: string; region?: string | null; city: string; brands: string[]; eventTitle?: string | null },
  recipient: string,
  contactId?: string,
  locale = "en",
): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.name"), tester.full_name],
    [t("email.label.email"), tester.email],
    [t("email.label.region"), tester.region],
    [t("email.label.country"), tester.country],
    [t("email.label.city"), tester.city],
    [t("email.label.brands"), tester.brands.join(", ")],
    [t("email.label.event"), tester.eventTitle || t("email.label.notSpecified")],
  ])}${button(t("email.testerNotification.open"), `${SITE_URL}/admin/testers`)}`;
  return sendMail({
    to: recipient,
    replyTo: tester.email,
    subject: t("email.testerNotification.subject", { name: tester.full_name }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.testerNotification.title"), content }),
    contact: contactId ? { source: "tester", id: contactId } : undefined,
  });
}

export async function sendAdminNewJobApplication({
  recipient,
  applicationId,
  applicantName,
  applicantEmail,
  offerTitle,
  locale = "en",
}: {
  recipient: string;
  applicationId: string;
  applicantName: string;
  applicantEmail: string;
  offerTitle: string;
  locale?: string;
}) {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.applicant"), applicantName],
    [t("email.label.email"), applicantEmail],
    [t("email.label.position"), offerTitle],
  ])}${button(t("email.jobApplicationNotification.open"), `${SITE_URL}/admin/hiring/applications/${applicationId}`)}`;
  return sendMail({
    to: recipient,
    replyTo: applicantEmail,
    subject: t("email.jobApplicationNotification.subject", { name: applicantName, offer: offerTitle }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.jobApplicationNotification.title"), content }),
  });
}

export async function sendAdminNewSubmission({
  brandName,
  brandId,
  type,
  recipient,
  locale = "en",
}: {
  brandName: string;
  brandId?: string;
  type: string;
  recipient: string;
  locale?: string;
}) {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.brand"), brandName],
    [t("email.label.type"), type.replaceAll("_", " ")],
  ])}${button(t("email.submissionNotification.open"), `${SITE_URL}/admin/approvals`)}`;
  return sendMail({
    to: recipient,
    subject: t("email.submissionNotification.subject", { brand: brandName }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.submissionNotification.title"), content }),
    contact: brandId ? { source: "brand", id: brandId } : undefined,
  });
}

export async function sendAdminInvoiceRequest({
  brandName,
  brandId,
  titles,
  recipient,
  locale = "en",
}: {
  brandName: string;
  brandId?: string;
  titles: string[];
  recipient: string;
  locale?: string;
}) {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.brand"), brandName],
    [t("email.label.invoice"), titles.join(", ")],
  ])}${button(t("email.invoiceRequestNotification.open"), `${SITE_URL}/admin/invoices`)}`;
  return sendMail({
    to: recipient,
    subject: t("email.invoiceRequestNotification.subject", { brand: brandName }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.invoiceRequestNotification.title"), content }),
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
  locale = "en",
}: {
  recipient: string;
  staffEmail: string;
  eventTitle: string;
  requestType: "reimbursement" | "commission";
  amountCents: number;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  requestNote?: string | null;
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const typeLabel = t(requestType === "commission" ? "email.staffPaymentNotification.typeCommission" : "email.staffPaymentNotification.typeReimbursement");
  const content = `${rows([
    [t("email.label.staff"), staffEmail],
    [t("email.label.event"), eventTitle],
    [t("email.label.requestType"), typeLabel],
    [t("email.label.amount"), euros(amountCents)],
    [t("email.label.invoiceNumber"), invoiceNumber],
    [t("email.label.invoiceDate"), invoiceDate],
    [t("email.label.note"), requestNote],
  ])}${button(t("email.staffPaymentNotification.open"), `${SITE_URL}/admin/accounting?tab=payments#staff-payment-requests`)}`;
  return sendMail({
    to: recipient,
    replyTo: staffEmail,
    subject: t("email.staffPaymentNotification.subject", { type: typeLabel, event: eventTitle }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.staffPaymentNotification.title"), content }),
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
  locale = "en",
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
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const typeLabel = t(requestType === "commission" ? "email.staffPaymentNotification.typeCommission" : "email.staffPaymentNotification.typeReimbursement");
  const content = `${p(t(status === "paid" ? "email.staffPaymentStatus.paidIntro" : "email.staffPaymentStatus.rejectedIntro"))}${rows([
    [t("email.label.staff"), staffEmail],
    [t("email.label.event"), eventTitle],
    [t("email.label.requestType"), typeLabel],
    [t("email.label.amount"), euros(amountCents)],
    [t("email.label.status"), t(status === "paid" ? "email.staffPaymentStatus.statusPaid" : "email.staffPaymentStatus.statusRejected")],
    [t("email.label.paymentDate"), paidDate],
    [t("email.label.paymentReference"), paymentReference],
    [t("email.label.reason"), rejectionReason],
  ])}${button(t("email.staffPaymentStatus.open"), `${SITE_URL}/admin/accounting?tab=payments#payments`)}`;
  return sendMail({
    to,
    subject: t(status === "paid" ? "email.staffPaymentStatus.paidSubject" : "email.staffPaymentStatus.rejectedSubject", { event: eventTitle }),
    html: localizedLayout({
      t,
      locale: validLocale,
      title: t(status === "paid" ? "email.staffPaymentStatus.paidTitle" : "email.staffPaymentStatus.rejectedTitle"),
      content,
    }),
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
  locale = "en",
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
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.proposedBy"), staffEmail],
    [t("email.label.event"), title],
    [t("email.label.category"), category],
    [t("email.label.location"), `${city}, ${country}`],
    [t("email.label.venue"), venue],
    [t("email.label.dates"), endDate ? t("email.label.dateRange", { start: startDate, end: endDate }) : startDate],
    [t("email.label.estimatedPlayers"), estimatedPlayers ? String(estimatedPlayers) : null],
    [t("email.label.budget"), euros(budgetCents)],
  ])}${button(t("email.eventProposalNotification.open"), `${SITE_URL}/admin/event-proposals`)}`;
  return sendMail({
    to: recipient,
    replyTo: staffEmail,
    subject: t("email.eventProposalNotification.subject", { title }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.eventProposalNotification.title"), content }),
  });
}

export async function sendStaffEventProposalStatus({
  to,
  staffEmail,
  title,
  status,
  adminNote,
  locale = "en",
}: {
  to: string;
  staffEmail: string;
  title: string;
  status: "approved" | "rejected";
  adminNote?: string | null;
  eventId?: string | null;
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${p(t(status === "approved" ? "email.proposalStatus.approvedIntro" : "email.proposalStatus.rejectedIntro"))}${rows([
    [t("email.label.staff"), staffEmail],
    [t("email.label.event"), title],
    [t("email.label.status"), t(status === "approved" ? "email.proposalStatus.statusApproved" : "email.proposalStatus.statusRejected")],
    [t("email.label.adminNote"), adminNote],
  ])}${
    status === "approved"
      ? button(t("email.proposalStatus.openEvents"), `${SITE_URL}/admin/events/propose`)
      : button(t("email.proposalStatus.openProposals"), `${SITE_URL}/admin/events/propose`)
  }`;
  return sendMail({
    to,
    subject: t(status === "approved" ? "email.proposalStatus.approvedSubject" : "email.proposalStatus.rejectedSubject", { title }),
    html: localizedLayout({
      t,
      locale: validLocale,
      title: t(status === "approved" ? "email.proposalStatus.approvedTitle" : "email.proposalStatus.rejectedTitle"),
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
  locale = "en",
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
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.brand"), brandName],
    [t("email.label.updatedBy"), updatedByEmail],
    [t("email.label.legalName"), legalName],
    [t("email.label.vatNumber"), vatNumber],
    [t("email.label.billingAddress"), billingAddress],
    [t("email.label.billingCity"), billingCity],
    [t("email.label.postalCode"), billingPostalCode],
    [t("email.label.billingCountry"), billingCountry],
    [t("email.label.registrationNumber"), registrationNumber],
    [t("email.label.billingContactName"), billingContactName],
    [t("email.label.billingEmail"), billingEmail],
  ])}${button(t("email.brandBillingNotification.open"), `${SITE_URL}/admin/brands/${brandId}`)}`;
  return sendMail({
    to: recipient,
    replyTo: billingEmail || undefined,
    subject: t("email.brandBillingNotification.subject", { brand: brandName }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.brandBillingNotification.title"), content }),
    contact: { source: "brand", id: brandId },
  });
}

export async function sendAdminBrandPortalCreated({
  brandName,
  brandId,
  email,
  recipient,
  locale = "en",
}: {
  brandName: string;
  brandId?: string;
  email: string;
  recipient: string;
  locale?: string;
}) {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${rows([
    [t("email.label.brand"), brandName],
    [t("email.label.portalEmail"), email],
  ])}${button(t("email.brandPortalCreatedNotification.open"), `${SITE_URL}/admin/brands`)}`;
  return sendMail({
    to: recipient,
    subject: t("email.brandPortalCreatedNotification.subject", { brand: brandName }),
    html: localizedLayout({ t, locale: validLocale, title: t("email.brandPortalCreatedNotification.title"), content }),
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
  brands: {
    id: string;
    name: string;
    logoUrl?: string | null;
    models: { name: string; url: string | null }[];
    offers: { title: string; code: string; expires_at: string | null }[];
  }[];
  eventTitle?: string | null;
  contactId?: string;
}): Promise<MailResult> {
  const [t, valid] = await Promise.all([emailT(locale), resolveLocale(locale)]);
  const fmtDate = (value: string | null | undefined) => {
    if (!value) return "";
    const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  };
  const brandBlocks = brands
    .map((brand) => {
      const logo = brand.logoUrl
        ? `<img src="${escapeHtml(brand.logoUrl)}" alt="${escapeHtml(brand.name)}" height="28" style="display:block;height:28px;max-width:120px;width:auto;margin:0 0 8px">`
        : "";
      const modelItems = brand.models
        .map((model) => {
          if (!model.url) return `<li style="margin:0 0 6px">${escapeHtml(model.name)}</li>`;
          return `<li style="margin:0 0 6px"><strong>${escapeHtml(model.name)}</strong> · <a href="${escapeHtml(model.url)}" style="color:#52b1e8;text-decoration:underline">${escapeHtml(t("email.tester.viewProduct"))}</a></li>`;
        })
        .join("");
      const offerBlock =
        brand.offers.length > 0
          ? `<p style="margin:12px 0 4px;font-size:14px;font-weight:700;color:#0d2650">${escapeHtml(t("email.tester.offers"))}</p><ul style="margin:0;padding-left:18px">${brand.offers
              .map((offer) => {
                const until = offer.expires_at
                  ? ` — ${escapeHtml(t("email.tester.validUntil"))} ${escapeHtml(fmtDate(offer.expires_at))}`
                  : "";
                return `<li style="margin:0 0 5px;color:#0d2650"><strong>${escapeHtml(offer.title)}</strong> — <strong>${escapeHtml(offer.code)}</strong>${until}</li>`;
              })
              .join("")}</ul>`
          : "";
      return `<div style="margin:16px 0;padding:14px 16px;border:1px solid #e2e5ea;border-radius:10px;background:#ffffff">${logo}<p style="margin:0 0 8px;font-size:16px;font-weight:700;color:#0d2650">${escapeHtml(brand.name)}</p><p style="margin:0 0 4px;font-size:14px;font-weight:700;color:#0d2650">${escapeHtml(t("email.tester.models"))}</p><ul style="margin:0;padding-left:18px;color:#0d2650">${modelItems}</ul>${offerBlock}</div>`;
    })
    .join("");
  const content = `${p(t("email.greeting", { name }))}${p(t("email.tester.intro"))}${rows([
    [t("email.label.event"), eventTitle || "—"],
  ])}${brandBlocks}${p(t("email.team"))}`;
  return sendMail({
    to,
    subject: t("email.tester.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.tester.title"), content }),
    contact: contactId ? { source: "tester", id: contactId } : undefined,
    system: false,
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
  locale = "en",
}: {
  to: string;
  password: string;
  reset?: boolean;
  locale?: string;
}): Promise<MailResult> {
  const { t, locale: validLocale } = await getEmailTranslator(locale);
  const content = `${p(t("email.staffInvite.hello"))}${p(
    t(reset ? "email.staffInvite.resetIntro" : "email.staffInvite.intro"),
  )}${rows([
    [t("email.label.email"), to],
    [t("email.label.password"), password],
  ])}${button(t("email.staffInvite.open"), `${SITE_URL}/admin/login`)}${p(
    t("email.staffInvite.security"),
  )}`;
  return sendMail({
    to,
    subject: t(reset ? "email.staffInvite.resetSubject" : "email.staffInvite.subject"),
    html: localizedLayout({
      t,
      locale: validLocale,
      title: t(reset ? "email.staffInvite.resetTitle" : "email.staffInvite.title"),
      content,
    }),
  });
}


// ---------- Admin/staff manual reply ----------

async function getContactEmailLocale(contact?: EmailContact | null): Promise<string> {
  if (!contact) return "en";
  const admin = createAdminClient();
  if (contact.source === "brand") {
    const { data } = await admin.from("brands").select("locale").eq("id", contact.id).maybeSingle();
    return (data as { locale?: string | null } | null)?.locale || "en";
  }
  if (contact.source === "enquiry") {
    const { data } = await admin.from("enquiries").select("locale").eq("id", contact.id).maybeSingle();
    return (data as { locale?: string | null } | null)?.locale || "en";
  }
  if (contact.source === "tester") {
    const { data } = await admin.from("testers").select("locale").eq("id", contact.id).maybeSingle();
    return (data as { locale?: string | null } | null)?.locale || "en";
  }
  return "en";
}

export async function sendAdminReplyEmail({
  to,
  subject,
  body,
  contact,
  createdByEmail,
  assignedStaffId,
  attachments,
  signature,
  locale,
}: {
  to: string;
  subject: string;
  body: string;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
  assignedStaffId?: string | null;
  attachments?: StagedEmailAttachment[];
  signature?: EmailSignature | null;
  locale?: string;
}): Promise<MailResult> {
  const resolvedLocale = locale || (await getContactEmailLocale(contact));
  const { t, locale: validLocale } = await getEmailTranslator(resolvedLocale);
  const paragraphs = body
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#0d2650">${linkifyEscapedText(escapeHtml(item)).replaceAll("\n", "<br>")}</p>`)
    .join("");
  const whatsappDigits = signature?.whatsapp ? signature.whatsapp.replace(/[^\d]/g, "") : "";
  const zaloId = signature?.zalo ? signature.zalo.replace(/[\s+()\-.]/g, "") : "";
  const contactLines = signature
    ? [
        signature.email ? `<a href="mailto:${escapeHtml(signature.email)}" style="color:#5b6675;text-decoration:none">${escapeHtml(signature.email)}</a>` : "",
        signature.whatsapp && whatsappDigits
          ? `WhatsApp: <a href="https://wa.me/${whatsappDigits}" style="color:#52b1e8;text-decoration:none">${escapeHtml(signature.whatsapp)}</a>`
          : signature.whatsapp
            ? `WhatsApp: ${escapeHtml(signature.whatsapp)}`
            : "",
        signature.zalo && zaloId
          ? `Zalo: <a href="https://zalo.me/${encodeURIComponent(zaloId)}" style="color:#52b1e8;text-decoration:none">${escapeHtml(signature.zalo)}</a>`
          : signature.zalo
            ? `Zalo: ${escapeHtml(signature.zalo)}`
            : "",
        signature.wechat ? `WeChat: ${escapeHtml(signature.wechat)}` : "",
      ].filter(Boolean)
    : [];
  const signatureHtml =
    signature && signature.enabled && signature.displayName
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 0;border-top:1px solid #e2e5ea;padding-top:14px;font-size:13px;line-height:1.55;color:#0d2650"><tr><td><p style="margin:0 0 4px">${escapeHtml(t("email.signatureRegards"))}</p><p style="margin:0;font-size:15px;font-weight:700;color:#0d2650">${escapeHtml(signature.displayName)}</p>${signature.roleTitle ? `<p style="margin:0;color:#5b6675">${escapeHtml(signature.roleTitle)}</p>` : ""}${contactLines.length ? `<p style="margin:2px 0 0;color:#5b6675">${contactLines.join(" &nbsp;·&nbsp; ")}</p>` : ""}</td></tr></table>`
      : "";
  const html = localizedLayout({
    t,
    locale: validLocale,
    title: subject,
    content: `${paragraphs}${signatureHtml}<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#5b6675">${escapeHtml(t("email.brand"))} · <a href="mailto:${CONTACT_EMAIL}" style="color:#52b1e8">${escapeHtml(t("email.contact"))}</a></p>`,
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
