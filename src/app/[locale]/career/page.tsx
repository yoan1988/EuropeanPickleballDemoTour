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
      <main className="bg-white">
        <section className="container-page section pt-28 md:pt-[7.5rem]">
          <div className="grid items-end gap-8 border-b border-line pb-14 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="eyebrow">{t("career.eyebrow")}</span>
              <h1 className="display-section mt-4 max-w-4xl text-4xl text-navy sm:text-5xl lg:text-6xl">
                {t("career.title")}
              </h1>
              <div className="mt-5 max-w-2xl space-y-4 text-base leading-relaxed text-muted">
                <p>{t("career.intro1")}</p>
                <p>{t("career.intro2")}</p>
                <p>{t("career.intro3")}</p>
              </div>
            </div>
          </div>
          <div className="pt-[clamp(3.5rem,6vw,5.5rem)]">
            <CareerOffers offers={offers} />
          </div>
        </section>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
