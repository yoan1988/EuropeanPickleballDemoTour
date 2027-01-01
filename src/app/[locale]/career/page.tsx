import type { Metadata } from "next";
import { Fragment } from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CareerOffers from "@/components/CareerOffers";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { getPublicJobOffers } from "@/lib/hiring";
import { getPublicNetworkData } from "@/lib/network";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

const COUNTRY_REGION_GROUPS = [
  {
    key: "europe",
    labelKey: "careerLanding.groupEurope",
    codes: ["GB", "ES", "IT", "DE", "BE", "NL", "IE", "SE", "CH", "PT", "CZ", "DK", "FI"],
  },
  {
    key: "asia",
    labelKey: "careerLanding.groupAsia",
    codes: ["CN", "TW", "TH", "KH", "LA", "IN", "BD", "PH", "ID", "MY", "SG", "VN"],
  },
  {
    key: "north-america",
    labelKey: "careerLanding.groupNorthAmerica",
    codes: ["US", "CA"],
  },
  {
    key: "south-america",
    labelKey: "careerLanding.groupSouthAmerica",
    codes: ["BR", "AR", "CL", "CO", "VE"],
  },
] as const;

function SectionSeparator() {
  return (
    <div className="container-page" aria-hidden="true">
      <div className="border-t border-line" />
    </div>
  );
}

function flagEmoji(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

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
    description: t("careerLanding.heroText"),
    siteName: t("site.name"),
  });
}

export default async function CareerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const [{ locale }, offers] = await Promise.all([params, getPublicJobOffers()]);
  const [{ t }, settings, network] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getPublicNetworkData(locale),
  ]);

  const recruitingCountries = network.countries.filter(
    (country) => country.status === "recruiting",
  );
  const recruitingByCode = new Map(
    recruitingCountries.map((country) => [country.country_code, country]),
  );
  const countryGroups: {
    key: string;
    label: string;
    countries: (typeof recruitingCountries)[number][];
  }[] = COUNTRY_REGION_GROUPS.map((group) => ({
    key: group.key,
    label: t(group.labelKey),
    countries: group.codes
      .map((code) => recruitingByCode.get(code))
      .filter((country): country is NonNullable<typeof country> => Boolean(country)),
  })).filter((group) => group.countries.length > 0);
  const shownCodes = new Set(
    countryGroups.flatMap((group) => group.countries.map((country) => country.country_code)),
  );
  const otherCountries = recruitingCountries.filter(
    (country) => !shownCodes.has(country.country_code),
  );
  if (otherCountries.length > 0) {
    countryGroups.push({
      key: "other",
      label: t("careerLanding.groupOther"),
      countries: otherCountries,
    });
  }

  const pillars = [1, 2, 3, 4].map((index) => ({
    title: t(`careerLanding.whyTitle${index}`),
    text: t(`careerLanding.whyText${index}`),
  }));

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white">
        {/* HERO */}
        <section id="career-home" className="bg-white">
          <div className="container-page flex min-h-[680px] items-center pb-[clamp(3.5rem,6vw,5.5rem)] pt-28 md:min-h-[760px] md:pt-[7.5rem]">
            <div className="grid w-full min-w-0 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-6">
                <span className="eyebrow">{t("careerLanding.heroEyebrow")}</span>
                <h1 className="display-hero mt-4 text-[clamp(2.2rem,4.2vw,3.15rem)] text-navy">
                  {t("careerLanding.heroTitle")}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                  {t("careerLanding.heroText")}
                </p>
                <div className="mt-8 flex min-w-0 flex-wrap items-center gap-3">
                  <a
                    href="#open-roles"
                    className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(235,237,0,0.85)] hover:bg-[#ebed00] hover:brightness-95"
                  >
                    {t("careerLanding.heroCta")}
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>
              <div className="flex justify-center lg:col-span-6">
                <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl bg-ice md:max-w-[600px]">
                  <Image
                    src="/images/pickleball-demo-tour-find-us.webp"
                    alt={t("careerLanding.heroAlt")}
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 100vw, 42vw"
                    className="object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <SectionSeparator />

        {/* WHY JOIN */}
        <section id="why-join" className="section bg-white">
          <div className="container-page">
            <div className="max-w-3xl">
              <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
                {t("careerLanding.whyTitle")}
              </h2>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-7 md:flex md:flex-col md:gap-0 lg:flex-row lg:items-stretch">
              {pillars.map((pillar, index) => (
                <Fragment key={pillar.title}>
                  {index > 0 && (
                    <>
                      <span aria-hidden="true" className="data-flow-v my-2 hidden self-start md:block lg:hidden" />
                      <span aria-hidden="true" className="data-flow-h mx-2 hidden shrink-0 self-center lg:block" />
                    </>
                  )}
                  <article className="lg:flex-1 lg:px-3">
                    <h3 className="font-display text-base font-800 uppercase leading-tight text-navy sm:text-lg md:text-xl">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                      {pillar.text}
                    </p>
                  </article>
                </Fragment>
              ))}
            </div>
          </div>
        </section>

        <SectionSeparator />

        {/* NETWORK */}
        <section id="network" className="section bg-white">
          <div className="container-page">
            <div className="max-w-3xl">
              <span className="eyebrow">{t("career.networkRecruitingEyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl leading-tight text-navy sm:text-5xl">
                {t("careerLanding.networkTitle")}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">
                {t("careerLanding.networkText")}
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-[#F1F3F5] p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    size={20}
                    strokeWidth={2.5}
                    aria-hidden="true"
                    className="shrink-0 text-ball"
                  />
                  <h3 className="font-display text-sm font-800 uppercase tracking-[0.1em] text-navy">
                    {t("careerLanding.fitGreatTitle")}
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-navy">
                  {t("careerLanding.fitGreatText")}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F1F3F5] p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <XCircle
                    size={20}
                    strokeWidth={2.5}
                    aria-hidden="true"
                    className="shrink-0 text-red-600"
                  />
                  <h3 className="font-display text-sm font-800 uppercase tracking-[0.1em] text-navy">
                    {t("careerLanding.fitNotTitle")}
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-navy">
                  {t("careerLanding.fitNotText")}
                </p>
              </div>
            </div>

            {countryGroups.length > 0 && (
              <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {countryGroups.map((group) => (
                  <div key={group.key}>
                    <h3 className="font-display text-sm font-700 uppercase tracking-[0.1em] text-navy">
                      {group.label}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {group.countries.map((country) => (
                        <span
                          key={country.country_code}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-600 text-navy"
                        >
                          <span aria-hidden="true">{flagEmoji(country.country_code)}</span>
                          {country.country_name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <SectionSeparator />

        {/* OPEN ROLES */}
        <section id="open-roles" className="section scroll-mt-24 bg-white">
          <div className="container-page">
            <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
              {t("careerLanding.rolesTitle")}
            </h2>
            <div className="mt-8">
              <CareerOffers offers={offers} />
            </div>
          </div>
        </section>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
