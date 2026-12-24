import { getLanguages, getUiMessages } from "@/lib/i18n";
import { getRegions } from "@/lib/regions";
import { getSettings, getEvents, getBrands } from "@/lib/data";
import { makeTranslator } from "@/lib/i18n-shared";
import {
  ALL_EVENTS_MONTHS,
  ALL_EVENTS_PRICE_CENTS,
  EVENT_PRICE_CENTS,
  formatEuros,
} from "@/lib/pricing";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import { getPublicCatalogOffers, getPublicCatalogProducts } from "@/lib/brand-portal";
import { getIndexNowKey } from "@/lib/indexnow";

export async function buildLlmsText(full = false): Promise<string> {
  const [messages, languages, regions, settings, events, brands, products, offers] =
    await Promise.all([
      getUiMessages("en"),
      getLanguages(),
      getRegions(),
      getSettings("en"),
      getEvents("en"),
      getBrands({ locale: "en" }),
      getPublicCatalogProducts("en"),
      getPublicCatalogOffers("en"),
    ]);
  const t = makeTranslator(messages);
  const lines: string[] = [];
  lines.push(`# ${t("ai.llms.title")}`);
  lines.push("");
  lines.push(`> ${t("ai.llms.summary")}`);
  lines.push("");
  lines.push(`## ${t("ai.llms.factsHeading")}`);
  lines.push(`- ${t("ai.llms.websiteLabel")}: ${SITE_URL}`);
  lines.push(`- ${t("ai.llms.contactLabel")}: ${CONTACT_EMAIL}`);
  lines.push(`- ${t("ai.llms.languagesLabel")}: ${languages.map((l) => l.native_name).join(", ")}`);
  lines.push(`- ${t("ai.llms.regionsLabel")}: ${regions.map((r) => t(`region.${r.code}`) || r.name).join(", ")}`);
  lines.push(`- ${t("ai.llms.launchLabel")}: ${t("ai.llms.launchValue")}`);
  lines.push(`- ${t("ai.llms.playersCostLabel")}: ${t("ai.llms.playersCostValue")}`);
  lines.push(`- ${t("ai.llms.brandsPricingLabel")}: ${t("ai.llms.brandsPricingValue")}`);
  lines.push(`- ${t("ai.llms.lastUpdatedLabel")}: ${new Date().toISOString().slice(0, 10)}`);
  lines.push("");
  lines.push(`## ${t("ai.llms.faqHeading")}`);
  for (let i = 1; i <= 6; i += 1) {
    lines.push(`### ${t(`faq.q${i}`)}`);
    lines.push(t(`faq.a${i}`));
    lines.push("");
  }
  if (events.length > 0) {
    lines.push("## Upcoming events");
    for (const event of events) {
      lines.push(`- ${event.title} — ${event.city}, ${event.country} (${event.start_date}${event.end_date ? ` to ${event.end_date}` : ""})`);
    }
    lines.push("");
  }
  if (brands.length > 0) {
    lines.push("## Participating brands");
    for (const brand of brands) {
      lines.push(`- ${brand.name}${brand.website_url ? ` — ${brand.website_url}` : ""}`);
    }
    lines.push("");
  }
  if (products.length > 0) {
    lines.push("## Demo paddles");
    for (const product of products) {
      lines.push(`- ${product.brand_name} — ${product.name}${product.product_url ? ` (${product.product_url})` : ""}`);
    }
    lines.push("");
  }
  if (offers.length > 0) {
    lines.push("## Current offers");
    for (const offer of offers) {
      lines.push(`- ${offer.title} — code ${offer.code}${offer.description ? ` — ${offer.description}` : ""}`);
    }
    lines.push("");
  }
  lines.push(`## ${t("ai.llms.pagesHeading")}`);
  for (const language of languages) {
    lines.push(`- ${language.native_name}: ${SITE_URL}/${language.code}`);
    lines.push(`- ${language.native_name} brands directory: ${SITE_URL}/${language.code}/brands`);
  }
  lines.push("");
  lines.push(`## ${t("ai.llms.machineHeading")}`);
  lines.push(`- ${t("ai.llms.fullGuideLabel")}: ${SITE_URL}/llms-full.txt`);
  lines.push(`- Sitemap: ${SITE_URL}/sitemap.xml`);
  lines.push(`- Robots: ${SITE_URL}/robots.txt`);
  lines.push(`- Manifest: ${SITE_URL}/manifest.webmanifest`);
  lines.push(`- IndexNow key: ${SITE_URL}/${getIndexNowKey()}.txt`);
  lines.push("");
  lines.push(`## Contact`);
  lines.push(`${CONTACT_EMAIL}`);
  lines.push("");
  if (!full) {
    lines.push(`<!-- ${formatEuros(EVENT_PRICE_CENTS)} per event, ${formatEuros(ALL_EVENTS_PRICE_CENTS)} for ${ALL_EVENTS_MONTHS} months; free for players. -->`);
  } else {
    lines.push(`## Additional details`);
    lines.push(`- Player testing is free.`);
    lines.push(`- Brand event participation: ${formatEuros(EVENT_PRICE_CENTS)} per event.`);
    lines.push(`- All-Events Pass: ${formatEuros(ALL_EVENTS_PRICE_CENTS)} for ${ALL_EVENTS_MONTHS} months, billed once and renewable.`);
    lines.push(`- Products and offers are subject to admin approval and may change.`);
  }
  if (settings.contactEmail) lines.push(`<!-- Public contact email: ${settings.contactEmail} -->`);
  return lines.join("\n");
}
