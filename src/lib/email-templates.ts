import type { Translator } from "@/lib/i18n-shared";

export const EMAIL_TEMPLATE_KINDS = [
  "personal_plain",
  "transactional_plain",
  "internal_plain",
  "document_plain",
  "consent_promotional",
  "marketing",
] as const;

export type EmailTemplateKind = (typeof EMAIL_TEMPLATE_KINDS)[number];

export const PLAIN_EMAIL_TEMPLATES: readonly EmailTemplateKind[] = [
  "personal_plain",
  "transactional_plain",
  "internal_plain",
  "document_plain",
];

export const CONSENT_EMAIL_TEMPLATES: readonly EmailTemplateKind[] = [
  "consent_promotional",
  "marketing",
];

export function plainP(text: string): string {
  return `${text.trim()}\n\n`;
}

export function plainRows(items: [string, string | null | undefined][]): string {
  const lines = items
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim().length > 0)
    .map(([label, value]) => `${label}: ${String(value)}`);
  return lines.length > 0 ? `${lines.join("\n")}\n\n` : "";
}

export function plainButton(label: string, url: string): string {
  return `${label}:\n${url}\n\n`;
}

export function plainClean(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function escapeEmailHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export interface ConsentPromotionalBrand {
  name: string;
  logoUrl?: string | null;
  attributionCode: string;
  models: { name: string; url: string | null }[];
  offers: { title: string; code: string; expiresLabel?: string | null }[];
}

export function renderConsentPromotionalEmail({
  t,
  locale,
  name,
  eventTitle,
  brands,
  unsubscribeUrl,
}: {
  t: Translator;
  locale: string;
  name: string;
  eventTitle?: string | null;
  brands: ConsentPromotionalBrand[];
  unsubscribeUrl: string;
}): { html: string; text: string } {
  const rtl = /^(ar|he|fa|ur)(-|$)/i.test(locale);
  const dir = rtl ? "rtl" : "ltr";
  const greeting = t("email.greeting", { name });
  const intro = t("email.tester.intro");
  const eventLine = `${t("email.label.event")}: ${eventTitle || "—"}`;
  const modelsLabel = t("email.tester.models");
  const attributionLabel = t("email.tester.attributionCode");
  const attributionNote = t("email.tester.attributionNote");
  const offersLabel = t("email.tester.offers");
  const viewProduct = t("email.tester.viewProduct");
  const validUntil = t("email.tester.validUntil");
  const team = t("email.team");
  const unsubscribeLabel = t("email.unsubscribe");
  const unsubscribeNote = t("email.unsubscribeNote");

  const textBrands = brands
    .map((brand) => {
      const modelLines = brand.models.map((model) =>
        model.url ? `- ${model.name} — ${viewProduct}: ${model.url}` : `- ${model.name}`,
      );
      const offerLines = brand.offers.map((offer) => {
        const until = offer.expiresLabel ? ` — ${validUntil} ${offer.expiresLabel}` : "";
        return `- ${offer.title} — ${offer.code}${until}`;
      });
      return [
        brand.name,
        `${attributionLabel}: ${brand.attributionCode}`,
        attributionNote,
        `${modelsLabel}:`,
        ...modelLines,
        ...(offerLines.length > 0 ? ["", `${offersLabel}:`, ...offerLines] : []),
      ].join("\n");
    })
    .join("\n\n");

  const text = plainClean(
    [
      "Pickleball Demo Tour",
      greeting,
      intro,
      eventLine,
      textBrands,
      team,
      `${unsubscribeNote}\n${unsubscribeLabel}: ${unsubscribeUrl}`,
    ].join("\n\n"),
  );

  const brandHtml = brands
    .map((brand) => {
      const logo = brand.logoUrl
        ? `<img src="${escapeEmailHtml(brand.logoUrl)}" alt="${escapeEmailHtml(brand.name)}" height="28" style="display:block;height:28px;max-width:130px;width:auto;margin:0 0 8px">`
        : "";
      const modelItems = brand.models
        .map((model) => {
          const link = model.url
            ? ` · <a href="${escapeEmailHtml(model.url)}" style="color:#52b1e8;text-decoration:underline">${escapeEmailHtml(viewProduct)}</a>`
            : "";
          return `<li style="margin:0 0 5px">${escapeEmailHtml(model.name)}${link}</li>`;
        })
        .join("");
      const offers = brand.offers.length
        ? `<p style="margin:12px 0 4px;font-size:13px;font-weight:700;color:#0d2650">${escapeEmailHtml(offersLabel)}</p><ul style="margin:0;padding-left:18px">${brand.offers
            .map((offer) => {
              const until = offer.expiresLabel
                ? ` — ${escapeEmailHtml(validUntil)} ${escapeEmailHtml(offer.expiresLabel)}`
                : "";
              return `<li style="margin:0 0 5px"><strong>${escapeEmailHtml(offer.title)}</strong> — <strong>${escapeEmailHtml(offer.code)}</strong>${until}</li>`;
            })
            .join("")}</ul>`
        : "";
      return `<div style="margin:14px 0;padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px">${logo}<p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#0d2650">${escapeEmailHtml(brand.name)}</p><p style="margin:0 0 4px;font-size:13px;color:#0d2650">${escapeEmailHtml(attributionLabel)}: <strong>${escapeEmailHtml(brand.attributionCode)}</strong></p><p style="margin:0 0 10px;font-size:12px;color:#5b6675">${escapeEmailHtml(attributionNote)}</p><p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#0d2650">${escapeEmailHtml(modelsLabel)}</p><ul style="margin:0;padding-left:18px;font-size:13px;color:#0d2650">${modelItems}</ul>${offers}</div>`;
    })
    .join("");

  const html = `<!doctype html><html lang="${escapeEmailHtml(locale)}" dir="${dir}"><body style="margin:0;padding:20px 10px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0d2650" dir="${dir}"><div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:22px 22px 18px" dir="${dir}"><p style="margin:0 0 16px;font-size:18px;font-weight:700;color:#0d2650">Pickleball Demo Tour</p><p style="margin:0 0 12px;font-size:14px;line-height:1.6">${escapeEmailHtml(greeting)}</p><p style="margin:0 0 12px;font-size:14px;line-height:1.6">${escapeEmailHtml(intro)}</p><p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#0d2650">${escapeEmailHtml(eventLine)}</p>${brandHtml}<p style="margin:16px 0 0;font-size:14px;line-height:1.6">${escapeEmailHtml(team)}</p><p style="margin:22px 0 0;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.5;color:#5b6675">${escapeEmailHtml(unsubscribeNote)} <a href="${escapeEmailHtml(unsubscribeUrl)}" style="color:#52b1e8;text-decoration:underline">${escapeEmailHtml(unsubscribeLabel)}</a></p></div></body></html>`;

  return { html, text };
}
