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
    path: "/clubs",
    title: t("home.clubs.title"),
    description: t("home.clubs.text"),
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
      audience="club"
      eyebrow={t("home.clubs.eyebrow")}
      title={t("home.clubs.title")}
      text={t("home.clubs.text")}
      features={[1, 2, 3].map((index) => t(`home.clubs.item${index}`))}
      image="/images/pickleball-club-court.webp"
      imageAlt={t("home.clubs.title")}
      cta={t("home.clubs.cta")}
      contactEyebrow={t("home.contact.eyebrow")}
      contactTitle={t("home.contact.title")}
    />
  );
}
