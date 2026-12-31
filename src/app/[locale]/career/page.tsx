import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CareerOffers from "@/components/CareerOffers";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { getPublicJobOffers } from "@/lib/hiring";
import { getPublicNetworkData } from "@/lib/network";
import { buildPageMetadata } from "@/lib/seo";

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
  const [{ t }, settings, networkLocale] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getPublicNetworkData(locale),
  ]);
  const recruitingCountries = networkLocale.countries.filter((country) => country.status !== "active");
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
          <div className="pt-[clamp(3.5rem,6vw,5.5rem)] space-y-10">
            {recruitingCountries.length > 0 && (
              <section className="rounded-2xl border border-brand/20 bg-brand/5 p-6 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-3xl">
                    <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
                      {t("career.networkRecruitingEyebrow")}
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
                      {t("career.networkRecruitingTitle")}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                      {t("career.networkRecruitingText")}
                    </p>
                  </div>
                  <a href="#open-roles" className="btn btn-primary btn-sm shrink-0">
                    {t("career.networkRecruitingCta")}
                  </a>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {recruitingCountries.map((country) => (
                    <span
                      key={country.country_code}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-600 text-navy"
                    >
                      <span aria-hidden="true">
                        {country.country_code
                          .toUpperCase()
                          .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)))}
                      </span>
                      {country.country_name}
                    </span>
                  ))}
                </div>
              </section>
            )}
            <div id="open-roles" className="scroll-mt-24">
              <CareerOffers offers={offers} />
            </div>
          </div>
        </section>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
