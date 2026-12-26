import type { Metadata } from "next";
import AudiencePage from "@/components/AudiencePage";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await getI18n(locale);
  return buildPageMetadata({
    locale,
    path: "/brands",
    title: t("home.brandsSection.title"),
    description: t("home.brandsSection.text"),
    siteName: t("site.name"),
  });
}

export default async function BrandsPage({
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
      audience="brand"
      eyebrow={t("home.brandsSection.eyebrow")}
      title={t("home.brandsSection.title")}
      text={t("home.brandsSection.text")}
      panelTitle1={t("home.brandsSection.cardTitle1")}
      panelTitle2={t("home.brandsSection.cardTitle2")}
      panelText={t("home.brandsSection.cardText")}
      features={[1, 2, 3, 4].map((index) => t(`home.brandsSection.service${index}`))}
      image="/images/brand-how-it-works-demo-paddles.webp"
      imageAlt={t("home.brandsSection.title")}
      cta={t("home.brandsSection.cta")}
      contactEyebrow={t("home.contact.eyebrow")}
      contactTitle={t("home.contact.title")}
    />
  );
}
