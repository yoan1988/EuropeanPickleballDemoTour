import type { Metadata } from "next";
import AudiencePage from "@/components/AudiencePage";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { CLUBS_FAQ_KEYS } from "@/lib/clubs-faq";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await getI18n(locale);
  return buildPageMetadata({
    locale,
    path: "/clubs",
    title: t("clubs.title"),
    description: t("clubs.text"),
    siteName: t("site.name"),
  });
}

export default async function ClubsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings] = await Promise.all([getI18n(locale), getSettings(locale)]);
  return (
    <AudiencePage
      settings={settings}
      locale={locale}
      eyebrow={t("clubs.eyebrow")}
      title={t("clubs.title")}
      text={t("clubs.text")}
      heroImage="/images/pickleball-court-facility.webp"
      heroImageAlt={t("clubs.heroAlt")}
      heroImageWidth={1300}
      heroImageHeight={1300}
      panelTitle1={t("clubs.panelTitle1")}
      panelTitle2={t("clubs.panelTitle2")}
      panelText={t("clubs.panelText")}
      features={[1, 2, 3, 4].map((index) => t(`clubs.item${index}`))}
      image="/images/pickleball-woman-happy-on-court.webp"
      imageAlt={t("home.step.3.alt")}
      imageWidth={1304}
      imageHeight={1244}
      cta={t("clubs.cta")}
      contactEyebrow={t("home.contact.eyebrow")}
      contactTitle={t("home.contact.title")}
      pagePath="/clubs"
      faqItems={CLUBS_FAQ_KEYS.map(({ question, answer }) => ({
        question: t(question),
        answer: t(answer),
      }))}
      faqEyebrow={t("faq.eyebrow")}
      faqTitle={t("faq.title")}
      faqShowLabel={t("faq.showAnswer")}
      faqHideLabel={t("faq.hideAnswer")}
      faqCta={{ label: t("clubs.faq.cta"), href: "#contact" }}
      contactFormOnly="club"
    />
  );
}
