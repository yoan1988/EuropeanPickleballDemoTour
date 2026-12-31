import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import AudiencePage from "@/components/AudiencePage";
import BrandLogoFader from "@/components/BrandLogoFader";
import LaunchAnnouncement from "@/components/LaunchAnnouncement";
import ScheduleSection from "@/components/ScheduleSection";
import StepsSlider, { type Step } from "@/components/StepsSlider";
import TourNoticeHeading from "@/components/TourNoticeHeading";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { BRANDS_FAQ_KEYS } from "@/lib/brands-faq";
import { getEventPricingData } from "@/lib/event-pricing";
import { formatEuros } from "@/lib/pricing";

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
    path: "/brands",
    title: t("brandsLanding.heroTitle"),
    description: t("brandsLanding.heroText"),
    siteName: t("site.name"),
  });
}

export default async function BrandsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings, brands, events, pricing] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getBrands({ locale }),
    getEvents(locale),
    getEventPricingData(),
  ]);

  const stepImages = [
    {
      image: "/images/pickleball-venue-selection-laptop-court.webp",
      alt: t("brands.howItWorks.step1.alt"),
    },
    {
      image: "/images/pickleball-player-comparing-demo-paddles.webp",
      alt: t("brands.howItWorks.step2.alt"),
    },
    {
      image: "/images/pickleball-players-smiling-exchange-court.webp",
      alt: t("home.step.1.alt"),
    },
    {
      image: "/images/pickleball-winning-smile-court.webp",
      alt: t("home.step.3.alt"),
    },
  ];
  const steps: Step[] = stepImages.map(({ image, alt }, imageIndex) => {
    const index = imageIndex + 1;
    return {
      number: `0${index}`,
      title: t(`brands.howItWorks.step${index}.title`),
      text: t(`brands.howItWorks.step${index}.text`),
      image,
      alt,
    };
  });

  const comparisonGroups = [
    {
      key: "compare",
      columns: [
        { label: t("brandsLanding.compareAds"), className: "bg-white" },
        { label: t("brandsLanding.compareAmbassadors"), className: "bg-white" },
        { label: t("brandsLanding.compareReps"), className: "bg-white" },
        { label: t("brandsLanding.compareTour"), className: "bg-ball/20" },
      ],
      rows: [
        ["compareRowTesting", "compareAdsTesting", "compareAmbTesting", "compareRepsTesting", "compareTourTesting"],
        ["compareRowCost", "compareAdsCost", "compareAmbCost", "compareRepsCost", "compareTourCost"],
        ["compareRowLogistics", "compareAdsLogistics", "compareAmbLogistics", "compareRepsLogistics", "compareTourLogistics"],
        ["compareRowData", "compareAdsData", "compareAmbData", "compareRepsData", "compareTourData"],
      ],
    },
  ];

  const dataFeatures = [
    { title: "dataLeadsTitle", text: "dataLeadsText" },
    { title: "dataDemandTitle", text: "dataDemandText" },
    { title: "dataRatingsTitle", text: "dataRatingsText" },
    { title: "dataRoiTitle", text: "dataRoiText" },
  ];

  // Group regions with identical Club/Tournament prices so the table stays compact and always matches admin pricing.
  const pricingGroups: { regionCodes: string[]; club: number; tournament: number; currency: string }[] = [];
  for (const row of pricing.rows) {
    if (row.clubCents === null || row.tournamentCents === null) continue;
    const match = pricingGroups.find(
      (group) =>
        group.club === row.clubCents &&
        group.tournament === row.tournamentCents &&
        group.currency === row.currency,
    );
    if (match) match.regionCodes.push(row.regionCode);
    else {
      pricingGroups.push({
        regionCodes: [row.regionCode],
        club: row.clubCents,
        tournament: row.tournamentCents,
        currency: row.currency,
      });
    }
  }

  const comparisonSection = (
    <section id="why-brands-join" className="section bg-white">
      <div className="container-page">
        <div className="max-w-4xl">
          <span className="eyebrow">{t("brandsLanding.compareEyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.compareTitle")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("brandsLanding.compareSubtitle")}
          </p>
        </div>

        <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-soft md:block">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="w-[22%] px-4 py-4 font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                  {t("brandsLanding.compareColFeature")}
                </th>
                {comparisonGroups[0].columns.map((column, index) => (
                  <th
                    key={column.label}
                    className={`px-4 py-4 font-display text-base font-800 uppercase leading-tight tracking-[0.04em] text-navy ${column.className} ${index === 3 ? "border-x-2 border-ball" : ""}`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonGroups[0].rows.map(([rowKey, adsKey, ambKey, repsKey, tourKey]) => (
                <tr key={rowKey} className="border-b border-line last:border-b-0">
                  <th className="px-4 py-4 align-top font-display text-sm font-800 uppercase leading-tight tracking-[0.03em] text-navy">
                    {t(`brandsLanding.${rowKey}`)}
                  </th>
                  <td className="px-4 py-4 align-top text-muted">{t(`brandsLanding.${adsKey}`)}</td>
                  <td className="px-4 py-4 align-top text-muted">{t(`brandsLanding.${ambKey}`)}</td>
                  <td className="px-4 py-4 align-top text-muted">{t(`brandsLanding.${repsKey}`)}</td>
                  <td className="border-x-2 border-ball bg-ball/10 px-4 py-4 align-top font-600 text-navy">
                    {t(`brandsLanding.${tourKey}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 space-y-3 md:hidden">
          {comparisonGroups[0].rows.map(([rowKey, adsKey, ambKey, repsKey, tourKey]) => (
            <div key={rowKey} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="font-display text-sm font-800 uppercase leading-tight tracking-[0.04em] text-navy">
                {t(`brandsLanding.${rowKey}`)}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-ice/60 p-3">
                  <dt className="font-700 uppercase tracking-[0.06em] text-muted">{t("brandsLanding.compareAds")}</dt>
                  <dd className="mt-1 leading-relaxed text-navy">{t(`brandsLanding.${adsKey}`)}</dd>
                </div>
                <div className="rounded-xl bg-ice/60 p-3">
                  <dt className="font-700 uppercase tracking-[0.06em] text-muted">{t("brandsLanding.compareAmbassadors")}</dt>
                  <dd className="mt-1 leading-relaxed text-navy">{t(`brandsLanding.${ambKey}`)}</dd>
                </div>
                <div className="rounded-xl bg-ice/60 p-3">
                  <dt className="font-700 uppercase tracking-[0.06em] text-muted">{t("brandsLanding.compareReps")}</dt>
                  <dd className="mt-1 leading-relaxed text-navy">{t(`brandsLanding.${repsKey}`)}</dd>
                </div>
                <div className="rounded-xl border-2 border-ball bg-ball/15 p-3">
                  <dt className="font-700 uppercase tracking-[0.06em] text-navy">{t("brandsLanding.compareTour")}</dt>
                  <dd className="mt-1 font-600 leading-relaxed text-navy">{t(`brandsLanding.${tourKey}`)}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-brand/25 bg-brand/5 px-5 py-5 sm:px-6">
          <p className="text-base font-600 leading-relaxed text-navy">
            {t("brandsLanding.compareTakeaway")}
          </p>
        </div>
      </div>
    </section>
  );

  const dataSection = (
    <section id="brand-portal-data" className="section bg-ice/50">
      <div className="container-page">
        <div className="max-w-3xl">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.dataTitle")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("brandsLanding.dataSubtitle")}
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dataFeatures.map((feature) => (
            <article key={feature.title} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                <Check size={18} strokeWidth={3} />
              </span>
              <h3 className="mt-4 font-display text-xl font-800 uppercase leading-tight text-navy">
                {t(`brandsLanding.${feature.title}`)}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t(`brandsLanding.${feature.text}`)}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-5 rounded-xl border border-line bg-white px-4 py-3 text-xs leading-relaxed text-muted">
          {t("brandsLanding.dataNote")}
        </p>
      </div>
    </section>
  );

  const howItWorksSection = (
    <section id="how-it-works" className="section bg-white">
      <div className="container-page">
        <div>
          <span className="eyebrow">{t("brands.howItWorks.eyebrow")}</span>
          <h2 className="display-section mt-3 max-w-3xl text-4xl text-navy sm:text-5xl">
            {t("brands.howItWorks.title")}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">
            {t("brands.howItWorks.subtitle")}
          </p>
        </div>
        <StepsSlider steps={steps} />
      </div>
    </section>
  );

  const pricingSection = (
    <section id="pricing" className="section bg-white">
      <div className="container-page">
        <div className="max-w-3xl">
          <span className="eyebrow">{t("brandsLanding.pricingEyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
            {t("brandsLanding.pricingTitle")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("brandsLanding.pricingSubtitle")}
          </p>
        </div>

        {pricingGroups.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
            {t("event.pricingUnavailable")}
          </p>
        ) : (
          <>
            <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-soft md:block">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-ice/60">
                    <th className="px-5 py-4 font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                      {t("brandsLanding.pricingRegion")}
                    </th>
                    <th className="px-5 py-4 text-right font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                      {t("brandsLanding.pricingClub")}
                    </th>
                    <th className="px-5 py-4 text-right font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                      {t("brandsLanding.pricingTournament")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pricingGroups.map((group) => {
                    const regionNames = group.regionCodes.map((code) => t(`region.${code}`)).join(", ");
                    return (
                      <tr key={`${group.club}-${group.tournament}`} className="border-b border-line last:border-b-0">
                        <td className="px-5 py-4 font-600 text-navy">{regionNames}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-display text-2xl font-800 text-navy">
                          {formatEuros(group.club, group.currency)}
                          <span className="block text-[0.65rem] font-600 uppercase tracking-[0.08em] text-muted">
                            {t("brandsLanding.pricingPerEvent")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-display text-2xl font-800 text-navy">
                          {formatEuros(group.tournament, group.currency)}
                          <span className="block text-[0.65rem] font-600 uppercase tracking-[0.08em] text-muted">
                            {t("brandsLanding.pricingPerEvent")}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-8 grid gap-3 md:hidden">
              {pricingGroups.map((group) => (
                <article key={`${group.club}-${group.tournament}`} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
                  <p className="font-display text-lg font-800 uppercase leading-tight text-navy">
                    {group.regionCodes.map((code) => t(`region.${code}`)).join(", ")}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-ice p-3">
                      <p className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-muted">
                        {t("brandsLanding.pricingClub")}
                      </p>
                      <p className="mt-1 font-display text-2xl font-800 text-navy">{formatEuros(group.club, group.currency)}</p>
                      <p className="text-[0.65rem] text-muted">{t("brandsLanding.pricingPerEvent")}</p>
                    </div>
                    <div className="rounded-xl bg-ice p-3">
                      <p className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-muted">
                        {t("brandsLanding.pricingTournament")}
                      </p>
                      <p className="mt-1 font-display text-2xl font-800 text-navy">{formatEuros(group.tournament, group.currency)}</p>
                      <p className="text-[0.65rem] text-muted">{t("brandsLanding.pricingPerEvent")}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <div className="mt-7">
          <a
            href="#contact-brands"
            className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
          >
            {t("brandsLanding.cta")}
            <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );

  const scarcitySection = (
    <section id="founding-cohort" className="section bg-navy text-white">
      <div className="container-page">
        <div className="max-w-4xl">
          <span className="font-display text-sm font-700 uppercase tracking-[0.18em] text-ball">
            {t("brandsLanding.scarcityEyebrow")}
          </span>
          <h2 className="display-section mt-3 text-4xl text-white sm:text-5xl">
            {t("brandsLanding.scarcityTitle")}
          </h2>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/80">
            {t("brandsLanding.scarcityText")}
          </p>
        </div>
      </div>
    </section>
  );

  const participatingSection = (
    <section className="section bg-white">
      <div className="container-page">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <span className="eyebrow">{t("home.brands.eyebrow")}</span>
            <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
              {t("home.brands.title")}
            </h2>
          </div>
          <div className="lg:col-span-7">
            {brands.length === 0 ? (
              <LaunchAnnouncement text={t("home.brands.empty")} />
            ) : (
              <BrandLogoFader
                brands={brands.map((brand) => ({
                  id: brand.id,
                  name: brand.name,
                  logo: brand.logo_url,
                }))}
              />
            )}
          </div>
        </div>

        <div className="mt-20 border-t border-line pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <TourNoticeHeading
                eyebrow={t("home.brands.tourEyebrow")}
                title={t("home.brands.tourTitle")}
                notice={t("home.brands.disclaimer")}
              />
            </div>
            <div className="lg:col-span-7">
              <div className="relative mx-auto aspect-square w-full max-w-[520px] md:max-w-[260px]">
                <Image
                  src="/images/app-tour-ppa-tour-pickleball-logo-bicolor.webp"
                  alt={t("home.brands.tourImageAlt")}
                  fill
                  sizes="(max-width: 768px) 100vw, 260px"
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  const scheduleSection = (
    <section id="schedule" className="section bg-white">
      <div className="container-page">
        <div className="max-w-2xl">
          <span className="eyebrow">{t("home.schedule.eyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
            {t("home.schedule.title")}
          </h2>
        </div>
        <div className="mt-8">
          <ScheduleSection events={events} />
        </div>
      </div>
    </section>
  );

  const finalCta = (
    <section id="request-portal-access" className="section border-t border-line bg-ice/60">
      <div className="container-page">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.finalTitle")}
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted">
            {t("brandsLanding.finalText")}
          </p>
          <div className="mt-7 flex flex-col items-center gap-2">
            <a
              href="#contact-brands"
              className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
            >
              {t("brandsLanding.cta")}
              <ArrowRight size={17} />
            </a>
            <p className="text-xs leading-relaxed text-muted">{t("brandsLanding.finalMicrocopy")}</p>
          </div>
        </div>
      </div>
    </section>
  );

  const extraSections = (
    <>
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {comparisonSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {dataSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {howItWorksSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {pricingSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {scarcitySection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {scheduleSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {participatingSection}
    </>
  );

  return (
    <AudiencePage
      settings={settings}
      locale={locale}
      eyebrow={t("brandsLanding.heroEyebrow")}
      title={t("brandsLanding.heroTitle")}
      text={t("brandsLanding.heroText")}
      heroImage="/images/pickleball-demo-tour-paddle-handover.webp"
      heroImageAlt={t("brands.heroAlt")}
      heroImageWidth={1328}
      heroImageHeight={1348}
      panelTitle1={t("home.brandsSection.cardTitle1")}
      panelTitle2={t("home.brandsSection.cardTitle2")}
      panelText={t("home.brandsSection.cardText")}
      features={[1, 2, 3, 4].map((index) => t(`home.brandsSection.service${index}`))}
      image="/images/pickleball-players-unboxing-paddles.webp"
      imageAlt={t("brands.panelImageAlt")}
      imageWidth={1312}
      imageHeight={1272}
      cta={t("brandsLanding.cta")}
      contactEyebrow={t("home.contact.eyebrow")}
      contactTitle={t("home.contact.title")}
      pagePath="/brands"
      faqItems={BRANDS_FAQ_KEYS.map(({ question, answer }) => ({
        question: t(question),
        answer: t(answer),
      }))}
      faqEyebrow={t("faq.eyebrow")}
      faqTitle={t("faq.title")}
      faqShowLabel={t("faq.showAnswer")}
      faqHideLabel={t("faq.hideAnswer")}
      faqCta={{ label: t("brands.faq.cta"), href: "#contact-brands" }}
      extraSections={extraSections}
      showPanel={false}
      hideExtraDivider
      heroCta={{ label: t("brandsLanding.cta"), href: "#contact-brands" }}
      beforeContact={finalCta}
    />
  );
}
