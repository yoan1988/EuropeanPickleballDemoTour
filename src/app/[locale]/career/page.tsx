import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CareerOffers from "@/components/CareerOffers";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { getPublicJobOffers } from "@/lib/hiring";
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
    path: "/career",
    title: t("career.metaTitle"),
    description: t("career.metaDescription"),
    siteName: t("site.name"),
  });
}

export default async function CareerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const [{ locale }, offers] = await Promise.all([params, getPublicJobOffers()]);
  const [{ t }, settings] = await Promise.all([getI18n(locale), getSettings(locale)]);
  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <div className="max-w-3xl">
            <p className="font-display text-xs font-700 uppercase tracking-[0.18em] text-brand">{t("career.eyebrow")}</p>
            <h1 className="mt-2 font-display text-4xl font-800 uppercase leading-tight text-navy sm:text-5xl">{t("career.title")}</h1>
            <div className="mt-4 space-y-4 text-base leading-relaxed text-muted">
              <p>{t("career.intro1")}</p>
              <p>{t("career.intro2")}</p>
              <p>{t("career.intro3")}</p>
            </div>
          </div>
          <div className="mt-10">
            <CareerOffers offers={offers} />
          </div>
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
