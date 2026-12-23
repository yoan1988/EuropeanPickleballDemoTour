import type { Enquiry } from "./types";
import { ENQUIRY_TYPE_LABELS } from "./data";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function sendEnquiryNotification(
  enquiry: Enquiry,
  recipient: string,
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

  if (!apiKey) {
    console.info(
      "[email] RESEND_API_KEY not configured-notification skipped for enquiry",
      enquiry.id,
    );
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }
  if (!recipient) {
    console.info("[email] No notification email configured-skipped");
    return { sent: false, error: "No notification email configured" };
  }

  const label = ENQUIRY_TYPE_LABELS[enquiry.type] ?? enquiry.type;
  const rows: [string, string | null][] = [
    ["Type", label],
    ["Name", enquiry.contact_name],
    ["Email", enquiry.email],
    ["Organization", enquiry.organization],
    ["Country", enquiry.country],
    ["City", enquiry.city],
    ["Website", enquiry.website],
    ["Instagram", enquiry.instagram],
    ["Preferred dates", enquiry.preferred_dates],
    ["Submitted", enquiry.created_at],
  ];

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0A1F3C;max-width:620px;margin:0 auto">
      <div style="background:#0A1F3C;padding:20px 24px;border-radius:12px 12px 0 0">
        <p style="margin:0;color:#8FC0FF;font-size:12px;letter-spacing:2px;text-transform:uppercase">European Pickleball Demo Tour</p>
        <h1 style="margin:6px 0 0;color:#ffffff;font-size:22px">New ${escapeHtml(label)}</h1>
      </div>
      <div style="border:1px solid #E2E8F0;border-top:none;border-radius:0 0 12px 12px;padding:24px">
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          ${rows
            .filter(([, value]) => value && value.trim().length > 0)
            .map(
              ([key, value]) =>
                `<tr><td style="padding:8px 12px 8px 0;color:#5B6B80;white-space:nowrap;vertical-align:top">${escapeHtml(key)}</td><td style="padding:8px 0;font-weight:600">${escapeHtml(value ?? "")}</td></tr>`,
            )
            .join("")}
        </table>
        <div style="margin-top:20px;padding:16px;background:#F4F8FF;border-radius:10px">
          <p style="margin:0 0 8px;color:#5B6B80;font-size:12px;text-transform:uppercase;letter-spacing:1px">Message</p>
          <p style="margin:0;white-space:pre-wrap;line-height:1.6">${escapeHtml(enquiry.message)}</p>
        </div>
      </div>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject: `New ${label}-${enquiry.contact_name}${
          enquiry.organization ? ` (${enquiry.organization})` : ""
        }`,
        html,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("[email] Resend error:", response.status, text.slice(0, 300));
      return { sent: false, error: `Resend HTTP ${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] Failed to send notification:", error);
    return { sent: false, error: "Network error" };
  }
}

export async function sendBrandPortalInvite({
  to,
  brandName,
  email,
  password,
  loginUrl,
}: {
  to: string;
  brandName: string;
  email: string;
  password: string;
  loginUrl: string;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  if (!apiKey) {
    console.info("[email] RESEND_API_KEY not configured - brand invite email skipped");
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0A1F3C;max-width:620px;margin:0 auto">
      <div style="background:#0A1F3C;padding:20px 24px;border-radius:12px 12px 0 0">
        <p style="margin:0;color:#8FC0FF;font-size:12px;letter-spacing:2px;text-transform:uppercase">European Pickleball Demo Tour</p>
        <h1 style="margin:6px 0 0;color:#ffffff;font-size:22px">Brand portal access</h1>
      </div>
      <div style="border:1px solid #E2E8F0;border-top:none;border-radius:0 0 12px 12px;padding:24px;line-height:1.6">
        <p>Hello ${escapeHtml(brandName)},</p>
        <p>Your private brand portal is ready. Use the details below to manage your brand page, paddles and promotional offers. Your changes will be reviewed by the tour team before they appear publicly.</p>
        <p style="margin:18px 0 6px"><strong>Secure access link:</strong><br><a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a></p>
        <p style="margin:6px 0"><strong>Email:</strong> ${escapeHtml(email)}<br><strong>Temporary password:</strong> ${escapeHtml(password)}</p>
        <p style="margin-top:20px;font-size:13px;color:#5B6B80">For security, keep these credentials private. This temporary password was generated automatically.</p>
      </div>
    </div>
  `;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Your ${brandName} brand portal access`,
        html,
      }),
    });
    if (!response.ok) {
      console.error("[email] Brand invite failed:", response.status);
      return { sent: false, error: `Resend HTTP ${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] Brand invite error:", error);
    return { sent: false, error: "Network error" };
  }
}
