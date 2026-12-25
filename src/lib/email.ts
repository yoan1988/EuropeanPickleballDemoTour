import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveLocale } from "@/lib/i18n";
import { makeTranslator, type Messages, type Translator } from "@/lib/i18n-shared";
import type { Enquiry } from "@/lib/types";
import { CONTACT_EMAIL, EMAIL_FROM, SITE_URL } from "@/lib/site";
import { logOutboundEmail, type EmailContact } from "@/lib/email-log";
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
}: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  contact?: EmailContact | null;
  createdByEmail?: string | null;
  assignedStaffId?: string | null;
  attachments?: StagedEmailAttachment[];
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
      await logOutboundEmail({
        to, subject, html, status: "failed", error, contact, createdByEmail, assignedStaffId,
        attachments: attachments?.map((item) => ({ filename: item.filename, contentType: item.contentType, size: item.size, storagePath: item.storagePath })),
      });
      return { sent: false, error };
    }
    let resendId: string | null = null;
    try {
      const payload = (await response.json()) as { id?: string };
      if (typeof payload.id === "string") resendId = payload.id;
    } catch {
      resendId = null;
    }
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
    return { sent: true, resendId };
  } catch (error) {
    console.error("[email] Failed to send:", error);
    const message = "Network error";
    await logOutboundEmail({
      to, subject, html, status: "failed", error: message, contact, createdByEmail, assignedStaffId,
      attachments: attachments?.map((item) => ({ filename: item.filename, contentType: item.contentType, size: item.size, storagePath: item.storagePath })),
    });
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
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f4f5f6">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader ?? title)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f6;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#142038">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #e2e5ea;border-radius:16px;overflow:hidden">
<tr><td style="background:#142038;padding:22px 26px">
<img src="${SITE_URL}/images/logo-pickleball-demo-tour.webp" alt="Pickleball Demo Tour" height="34" style="display:block;height:34px;width:auto;background:#ffffff;border-radius:8px;padding:7px 10px">
</td></tr>
<tr><td style="padding:28px 26px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;color:#142038">${escapeHtml(title)}</h1>
${content}
</td></tr>
<tr><td style="padding:18px 26px;background:#f4f5f6;border-top:1px solid #e2e5ea;color:#5b6675;font-size:12px;line-height:1.6">
<p style="margin:0">${escapeHtml(title)} — Pickleball Demo Tour</p>
<p style="margin:6px 0 0"><a href="${SITE_URL}/en/privacy" style="color:#285fbf">Privacy Policy</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:#285fbf">${CONTACT_EMAIL}</a></p>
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
  return `<!doctype html><html lang="${escapeHtml(locale)}"><body style="margin:0;padding:0;background:#f4f5f6">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(title)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f6;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#142038">
<tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #e2e5ea;border-radius:16px;overflow:hidden">
<tr><td style="background:#142038;padding:22px 26px">
<img src="${SITE_URL}/images/logo-pickleball-demo-tour.webp" alt="${escapeHtml(t("email.brand"))}" height="34" style="display:block;height:34px;width:auto;background:#ffffff;border-radius:8px;padding:7px 10px">
</td></tr>
<tr><td style="padding:28px 26px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;color:#142038">${escapeHtml(title)}</h1>
${content}
</td></tr>
<tr><td style="padding:18px 26px;background:#f4f5f6;border-top:1px solid #e2e5ea;color:#5b6675;font-size:12px;line-height:1.6">
<p style="margin:0">${escapeHtml(t("email.footer"))}</p>
<p style="margin:6px 0 0">${escapeHtml(t("email.automated"))}</p>
<p style="margin:6px 0 0"><a href="${privateUrl}" style="color:#285fbf">${escapeHtml(t("email.privacy"))}</a> · <a href="mailto:${CONTACT_EMAIL}" style="color:#285fbf">${escapeHtml(t("email.contact"))}</a></p>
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
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.invoiceAvailable.intro"))}${rows([[t("email.label.invoice"), invoiceTitle]])}${button(t("email.invoiceAvailable.cta"), portalLink(valid, "/brand-portal/schedule"))}`;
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
  const content = `${p(t("email.greeting", { name: brandName }))}${p(t("email.paymentConfirmed.intro"))}${rows([[t("email.label.invoice"), invoiceTitle]])}${button(t("email.invoiceAvailable.cta"), portalLink(valid, "/brand-portal/schedule"))}`;
  return sendMail({
    to,
    subject: t("email.paymentConfirmed.subject"),
    html: localizedLayout({ t, locale: valid, title: t("email.paymentConfirmed.title"), content }),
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
  const signatureHtml =
    signature && signature.enabled && signature.displayName
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 0;border-top:1px solid #e2e5ea;padding-top:14px;font-size:13px;line-height:1.55;color:#334155"><tr><td><p style="margin:0 0 4px">Kind regards,</p><p style="margin:0;font-size:15px;font-weight:700;color:#142038">${escapeHtml(signature.displayName)}</p>${signature.roleTitle ? `<p style="margin:0;color:#5b6675">${escapeHtml(signature.roleTitle)}</p>` : ""}<p style="margin:0;color:#5b6675">${escapeHtml(signature.email)}${signature.phone ? ` · ${escapeHtml(signature.phone)}` : ""}</p></td></tr></table>`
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
  });
}
