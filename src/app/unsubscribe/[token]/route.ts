import { createAdminClient } from "@/lib/supabase/admin";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function baseHeaders(): Headers {
  return new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  });
}

function page({
  locale,
  title,
  body,
  buttonLabel,
  action,
  status = 200,
}: {
  locale: string;
  title: string;
  body: string;
  buttonLabel?: string;
  action?: string;
  status?: number;
}): Response {
  const rtl = /^(ar|he|fa|ur)(-|$)/i.test(locale);
  const html = `<!doctype html><html lang="${escapeHtml(locale)}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escapeHtml(title)}</title></head><body style="margin:0;background:#f4f5f6;font-family:Arial,Helvetica,sans-serif;color:#0d2650;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px"><div style="max-width:520px;width:100%;background:#ffffff;border:1px solid #e2e5ea;border-radius:14px;padding:28px"><p style="margin:0 0 18px;font-size:16px;font-weight:700">Pickleball Demo Tour</p><h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">${escapeHtml(title)}</h1><p style="margin:0;color:#5b6675;line-height:1.6">${escapeHtml(body)}</p>${
    buttonLabel && action
      ? `<form method="post" action="${escapeHtml(action)}" style="margin-top:22px"><button type="submit" style="background:#52b1e8;color:#ffffff;border:0;border-radius:10px;padding:12px 18px;font-size:14px;font-weight:700;cursor:pointer">${escapeHtml(buttonLabel)}</button></form>`
      : ""
  }</div></body></html>`;
  return new Response(html, { status, headers: baseHeaders() });
}

async function loadTester(token: string) {
  if (!UUID_PATTERN.test(token)) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("testers")
    .select("id, locale, consent_marketing")
    .eq("marketing_unsubscribe_token", token)
    .maybeSingle();
  return (data as { id: string; locale: string | null; consent_marketing: boolean } | null) ?? null;
}

async function invalidPage(token: string): Promise<Response> {
  const t = await getTranslator("en");
  return page({
    locale: "en",
    title: t("email.unsubscribeInvalidTitle"),
    body: t("email.unsubscribeInvalidBody"),
    action: `/unsubscribe/${encodeURIComponent(token)}`,
    status: 404,
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const tester = await loadTester(token);
  if (!tester) return invalidPage(token);
  const locale = tester.locale || "en";
  const t = await getTranslator(locale);
  return page({
    locale,
    title: t("email.unsubscribeTitle"),
    body: t("email.unsubscribeBody"),
    buttonLabel: t("email.unsubscribeConfirm"),
    action: `/unsubscribe/${encodeURIComponent(token)}`,
  });
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const tester = await loadTester(token);
  if (!tester) return invalidPage(token);
  const admin = createAdminClient();
  await admin
    .from("testers")
    .update({
      consent_marketing: false,
      marketing_unsubscribed_at: new Date().toISOString(),
    })
    .eq("id", tester.id);
  const locale = tester.locale || "en";
  const t = await getTranslator(locale);
  return page({
    locale,
    title: t("email.unsubscribeDoneTitle"),
    body: t("email.unsubscribeDoneBody"),
  });
}
