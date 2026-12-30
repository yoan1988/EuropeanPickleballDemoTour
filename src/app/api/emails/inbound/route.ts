import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { findEmailContact, logInboundEmail } from "@/lib/email-log";
import { getIntegrationSecret } from "@/lib/integration-secrets";
import { storeInboundEmailAttachments } from "@/lib/email-attachments";
import { CONTACT_EMAIL } from "@/lib/site";

export const dynamic = "force-dynamic";

interface ReceivedAttachment {
  id: string;
  filename: string;
  content_type?: string | null;
  content_disposition?: string | null;
  content_id?: string | null;
  size?: number | null;
}

interface ReceivedPayload {
  from?: string;
  from_name?: string | null;
  to?: string[] | string;
  subject?: string;
  html?: string | null;
  text?: string | null;
  message_id?: string | null;
  in_reply_to?: string | null;
  references?: string | null;
  created_at?: string | null;
  headers?: Record<string, string> | null;
  attachments?: ReceivedAttachment[];
}

function headerValue(headers: Record<string, string> | null | undefined, name: string): string | null {
  if (!headers) return null;
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase());
  return found?.[1] ?? null;
}

function inboundSenderAllowed(email: string): boolean {
  const configured = (process.env.INBOUND_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length === 0) return true;
  return configured.some((rule) =>
    rule.startsWith("@") ? email.endsWith(rule) : email === rule,
  );
}

function bareEmail(value: string | null | undefined): string {
  if (!value) return "";
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim().toLowerCase();
}

function displayName(value: string | undefined, headers?: Record<string, string> | null): string | null {
  const headerFrom = headers?.from ?? headers?.From;
  if (headerFrom) {
    const match = headerFrom.match(/^\s*(.*?)\s*<[^>]+>\s*$/);
    if (match?.[1]) return match[1].replace(/^"|"$/g, "").trim() || null;
  }
  if (value) {
    const match = value.match(/^\s*(.*?)\s*<[^>]+>\s*$/);
    if (match?.[1]) return match[1].replace(/^"|"$/g, "").trim() || null;
  }
  return null;
}

function verifySvix(payload: string, headers: Headers, secret: string): boolean {
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signature = headers.get("svix-signature");
  if (!id || !timestamp || !signature) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;
  const rawSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  let key: Buffer;
  try {
    key = Buffer.from(rawSecret, "base64");
  } catch {
    return false;
  }
  if (key.length === 0) return false;
  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64");
  const expectedBuffer = Buffer.from(expected);
  return signature.split(" ").some((part) => {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) return false;
    const candidate = Buffer.from(sig);
    return candidate.length === expectedBuffer.length && timingSafeEqual(candidate, expectedBuffer);
  });
}

async function fetchReceivedEmail(emailId: string): Promise<{ data?: ReceivedPayload; error?: string }> {
  const apiKey =
    process.env.RESEND_FULL_API_KEY?.trim() ||
    (await getIntegrationSecret("resend_full_api_key")) ||
    process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { error: "Resend API key is not configured" };
  try {
    const response = await fetch(
      `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "User-Agent": "PickleballDemoTour/1.0",
        },
        cache: "no-store",
      },
    );
    if (!response.ok) {
      const text = await response.text();
      console.error("[email-inbound] Resend content error:", response.status, text.slice(0, 300));
      return {
        error:
          response.status === 401 || response.status === 403
            ? "Resend API key cannot read received email content (Full access key required)"
            : `Resend HTTP ${response.status}`,
      };
    }
    const json = (await response.json()) as { data?: ReceivedPayload } & ReceivedPayload;
    return { data: json.data ?? json };
  } catch (error) {
    console.error("[email-inbound] Failed to fetch received email:", error);
    return { error: "Network error while loading email content" };
  }
}

export async function POST(request: Request) {
  const secret =
    process.env.RESEND_WEBHOOK_SECRET?.trim() ||
    (await getIntegrationSecret("resend_webhook_secret"));
  if (!secret) {
    console.error("[email-inbound] RESEND_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }
  const payload = await request.text();
  if (!verifySvix(payload, request.headers, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: {
    type?: string;
    data?: {
      email_id?: string;
      from?: string;
      to?: string[];
      subject?: string;
      message_id?: string;
      created_at?: string;
      attachments?: ReceivedAttachment[];
    };
  };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (event.type !== "email.received") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const emailId = event.data?.email_id;
  const eventFrom = event.data?.from ?? "";
  if (!emailId || !eventFrom) {
    return NextResponse.json({ error: "Missing email metadata" }, { status: 400 });
  }

  // Admin notification copies sent from hello@ to hello@ are already logged as
  // outbound emails; do not duplicate them as incoming messages.
  if (bareEmail(eventFrom) === CONTACT_EMAIL.toLowerCase()) {
    return NextResponse.json({ received: true, ignored: "self" });
  }

  const eventFromEmail = bareEmail(eventFrom);
  if (!inboundSenderAllowed(eventFromEmail)) {
    return NextResponse.json({ received: true, ignored: "sender_not_allowlisted" });
  }
  const eventRecipients = (Array.isArray(event.data?.to) ? event.data?.to : event.data?.to ? [event.data.to] : [])
    .map((item) => bareEmail(String(item)));
  const isDmarcReportInbox = eventRecipients.includes("dmarc@pickleballdemotour.com");
  const knownContact = await findEmailContact(eventFromEmail);
  if (!knownContact && !isDmarcReportInbox && !(process.env.INBOUND_EMAIL_ALLOWLIST ?? "").trim()) {
    return NextResponse.json({ received: true, ignored: "unknown_sender" });
  }

  const content = await fetchReceivedEmail(emailId);
  const email = content.data;
  const rawFrom = email?.from ?? eventFrom;
  const fromEmail = bareEmail(rawFrom);
  const fromName = displayName(rawFrom, email?.headers ?? null);
  const toList = email?.to ?? event.data?.to ?? [];
  const toEmails = (Array.isArray(toList) ? toList : [toList])
    .map((item) => bareEmail(String(item)))
    .filter(Boolean);
  const subject = email?.subject ?? event.data?.subject ?? "";
  const bodyText = email?.text ?? null;
  const bodyHtml = email?.html ?? null;
  const error = content.error
    ? `${content.error}. Received message is recorded, but its body could not be loaded.`
    : null;

  const storedMessageId = await logInboundEmail({
    resendEmailId: emailId,
    messageId: email?.message_id ?? event.data?.message_id ?? null,
    fromEmail: fromEmail || eventFrom.toLowerCase(),
    fromName,
    toEmails: toEmails.length > 0 ? toEmails : ["hello@pickleballdemotour.com"],
    subject,
    bodyText,
    bodyHtml,
    error,
    contact: knownContact,
    createdAt: email?.created_at ?? event.data?.created_at ?? null,
    inReplyTo: headerValue(email?.headers, "in-reply-to") ?? email?.in_reply_to ?? null,
    referencesHeader: headerValue(email?.headers, "references") ?? email?.references ?? null,
    messageIdHeader: headerValue(email?.headers, "message-id") ?? email?.message_id ?? null,
  });
  if (!storedMessageId) {
    return NextResponse.json({ error: "Could not store received email" }, { status: 500 });
  }
  const attachments = email?.attachments ?? event.data?.attachments ?? [];
  if (attachments.length > 0) {
    await storeInboundEmailAttachments({
      messageId: storedMessageId,
      emailId,
      attachments,
    });
  }
  return NextResponse.json({ received: true });
}
