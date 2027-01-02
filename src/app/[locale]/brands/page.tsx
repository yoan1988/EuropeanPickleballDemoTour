import type { Metadata } from "next";
import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import AudiencePage from "@/components/AudiencePage";
import StepsSlider, { type Step } from "@/components/StepsSlider";
import BrandComparisonCards from "@/components/BrandComparisonCards";
import FoundingCohortSection from "@/components/FoundingCohortSection";
import { getSettings } from "@/lib/data";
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
  const [{ t }, settings, pricing] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getEventPricingData(),
  ]);

  const stepImages = [
    {
      image: "/images/brand-portal-private-access-pickleball-demo-tour.png",
      alt: t("brandsLanding.portalAccessImageAlt"),
    },
    {
      image: "/images/pickleball-venue-selection-laptop-court.webp",
      alt: t("brands.howItWorks.step1.alt"),
    },
    {
      image: "/images/pickleball-player-comparing-demo-paddles.webp",
      alt: t("brands.howItWorks.step2.alt"),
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
        { label: t("brandsLanding.compareAds"), className: "bg-ice text-navy" },
        { label: t("brandsLanding.compareAmbassadors"), className: "bg-white text-navy" },
        { label: t("brandsLanding.compareReps"), className: "bg-ice text-navy" },
        { label: t("brandsLanding.compareTour"), className: "bg-brand text-white" },
      ],
      rows: [
        ["compareRowTesting", "compareAdsTesting", "compareAmbTesting", "compareRepsTesting", "compareTourTesting"],
        ["compareRowCost", "compareAdsCost", "compareAmbCost", "compareRepsCost", "compareTourCost"],
        ["compareRowLogistics", "compareAdsLogistics", "compareAmbLogistics", "compareRepsLogistics", "compareTourLogistics"],
        ["compareRowData", "compareAdsData", "compareAmbData", "compareRepsData", "compareTourData"],
        ["compareRowSales", "compareAdsSales", "compareAmbSales", "compareRepsSales", "compareTourSales"],
        ["compareRowSocial", "compareAdsSocial", "compareAmbSocial", "compareRepsSocial", "compareTourSocial"],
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

  const costCalculation =
    pricingGroups.length > 0
      ? (() => {
          const groups = [...pricingGroups].sort((a, b) => b.club - a.club);
          const exampleGroup = groups.find((group) => group.regionCodes.includes("europe"));
          return {
            groups,
            rangeMinCents: Math.min(...groups.map((group) => group.club * 4)),
            rangeMaxCents: Math.max(...groups.map((group) => group.tournament * 6)),
            rangeCurrency: groups[0].currency,
            exampleCents: exampleGroup ? exampleGroup.club * 3 + exampleGroup.tournament * 2 : null,
            exampleCurrency: exampleGroup?.currency ?? null,
          };
        })()
      : null;

  const comparisonSection = (
    <section id="why-brands-join" className="section bg-white">
      <div className="container-page">
        <div className="max-w-4xl">
          <span className="eyebrow">{t("brandsLanding.compareEyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.compareTitle")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("brandsLanding.compareTakeaway")}
          </p>
        </div>

        <div className="mt-8 hidden overflow-x-auto overscroll-x-contain rounded-2xl border border-line bg-white shadow-soft md:block">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-[156px] min-w-[156px] border-b border-r border-line bg-white px-3 py-3 font-display text-xs font-700 uppercase tracking-[0.1em] text-muted md:w-[190px] md:min-w-[190px] md:px-4 md:py-4"
                >
                  {t("brandsLanding.compareColFeature")}
                </th>
                {comparisonGroups[0].columns.map((column, index) => (
                  <th
                    key={column.label}
                    scope="col"
                    className={`border-b border-line px-3 py-3 font-display text-sm font-800 uppercase leading-tight tracking-[0.04em] md:px-4 md:py-4 md:text-base ${column.className} ${index === 3 ? "border-x-2 border-brand" : ""}`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonGroups[0].rows.map(([rowKey, adsKey, ambKey, repsKey, tourKey]) => (
                <tr key={rowKey}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-[156px] min-w-[156px] border-b border-r border-line bg-white px-3 py-3 align-top font-display text-xs font-800 uppercase leading-tight tracking-[0.03em] text-navy shadow-[6px_0_12px_-10px_rgba(13,38,80,0.25)] md:w-[190px] md:min-w-[190px] md:px-4 md:py-4 md:text-sm"
                  >
                    {t(`brandsLanding.${rowKey}`)}
                  </th>
                  <td className="border-b border-line bg-ice px-3 py-3 align-top text-muted md:px-4 md:py-4">{t(`brandsLanding.${adsKey}`)}</td>
                  <td className="border-b border-line px-3 py-3 align-top text-muted md:px-4 md:py-4">{t(`brandsLanding.${ambKey}`)}</td>
                  <td className="border-b border-line bg-ice px-3 py-3 align-top text-muted md:px-4 md:py-4">{t(`brandsLanding.${repsKey}`)}</td>
                  <td className="border-b border-x-2 border-brand bg-brand px-3 py-3 align-top font-600 text-white md:px-4 md:py-4">
                    {t(`brandsLanding.${tourKey}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <BrandComparisonCards
          cards={comparisonGroups[0].rows.map(
            ([rowKey, adsKey, ambKey, repsKey, tourKey], index) => ({
              number: `0${index + 1}`,
              title: t(`brandsLanding.${rowKey}`),
              adsLabel: t("brandsLanding.compareAds"),
              adsValue: t(`brandsLanding.${adsKey}`),
              ambassadorsLabel: t("brandsLanding.compareAmbassadors"),
              ambassadorsValue: t(`brandsLanding.${ambKey}`),
              repsLabel: t("brandsLanding.compareReps"),
              repsValue: t(`brandsLanding.${repsKey}`),
              tourLabel: t("brandsLanding.compareTour"),
              tourValue: t(`brandsLanding.${tourKey}`),
            }),
          )}
        />

        {costCalculation && (
          <div className="mt-4 rounded-2xl border border-line bg-ice p-4 text-xs leading-relaxed text-navy sm:p-5">
            <p className="font-display text-xs font-700 uppercase tracking-[0.08em]">
              {t("brandsLanding.calcTitle")}
            </p>
            <div className="mt-3 space-y-3">
              {costCalculation.groups.map((group) => {
                const regions = group.regionCodes.map((code) => t(`region.${code}`)).join(", ");
                return (
                  <div key={`${group.club}-${group.tournament}`}>
                    <p className="font-600">
                      {t("brandsLanding.calcLine", {
                        regions,
                        club: formatEuros(group.club, group.currency),
                        clubLabel: t("brandsLanding.pricingClub"),
                        tournament: formatEuros(group.tournament, group.currency),
                        tournamentLabel: t("brandsLanding.pricingTournament"),
                      })}
                    </p>
                    <p className="mt-1 text-muted">
                      {t("brandsLanding.calcFloor", {
                        club: formatEuros(group.club, group.currency),
                        total: formatEuros(group.club * 4, group.currency),
                      })}
                      {" · "}
                      {t("brandsLanding.calcCeiling", {
                        tournament: formatEuros(group.tournament, group.currency),
                        total: formatEuros(group.tournament * 6, group.currency),
                      })}
                    </p>
                  </div>
                );
              })}
              <p className="font-600">
                {t("brandsLanding.calcRange", {
                  min: formatEuros(costCalculation.rangeMinCents, costCalculation.rangeCurrency),
                  max: formatEuros(costCalculation.rangeMaxCents, costCalculation.rangeCurrency),
                })}
              </p>
              {costCalculation.exampleCents !== null && costCalculation.exampleCurrency && (
                <p>
                  {t("brandsLanding.calcExample", {
                    total: formatEuros(costCalculation.exampleCents, costCalculation.exampleCurrency),
                  })}
                </p>
              )}
              <p className="text-muted">{t("brandsLanding.calcNote")}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );

  const dataSection = (
    <section id="brand-portal-data" className="section bg-white">
      <div className="container-page">
        <div className="max-w-3xl">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.dataTitle")}
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-7 md:flex md:flex-col md:gap-0 lg:flex-row lg:items-stretch">
          {dataFeatures.map((feature, index) => (
            <Fragment key={feature.title}>
              {index > 0 && (
                <>
                  <span aria-hidden="true" className="data-flow-v my-2 hidden self-start md:block lg:hidden" />
                  <span aria-hidden="true" className="data-flow-h mx-2 hidden shrink-0 self-center lg:block" />
                </>
              )}
              <article className="lg:flex-1 lg:px-3">
                <h3 className="font-display text-base font-800 uppercase leading-tight text-navy sm:text-lg md:text-xl">
                  {t(`brandsLanding.${feature.title}`)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {t(`brandsLanding.${feature.text}`)}
                </p>
              </article>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );

  const howItWorksSection = (
    <section id="how-it-works" className="section bg-white">
      <div className="container-page">
        <h2 className="display-section text-4xl text-navy sm:text-5xl">
          {t("brands.howItWorks.eyebrow")}
        </h2>
        <StepsSlider steps={steps} />
        <div className="mt-8 rounded-2xl border border-line bg-ice p-5 sm:p-6">
          <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
            {t("brandsLanding.logisticsEyebrow")}
          </p>
          <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
            {t("brandsLanding.logisticsTitle")}
          </h3>
          <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-muted md:grid-cols-2">
            <li>{t("brandsLanding.logisticsRule")}</li>
            <li>{t("brandsLanding.logisticsStock")}</li>
            <li>{t("brandsLanding.logisticsAddress")}</li>
            <li>{t("brandsLanding.logisticsCustoms")}</li>
          </ul>
        </div>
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
          <p className="mt-6 rounded-xl border border-dashed border-line bg-ice px-4 py-4 text-sm text-muted">
            {t("brandsLanding.pricingUnavailable")}
          </p>
        ) : (
          <>
            <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-line bg-white shadow-soft md:block">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-ice">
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
            className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(235,237,0,0.85)] hover:bg-[#ebed00] hover:brightness-95"
          >
            {t("brandsLanding.cta")}
            <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );

  const scarcitySection = (
    <FoundingCohortSection
      title={t("brandsLanding.scarcityTitle")}
      text={t("brandsLanding.scarcityText")}
      tourText={t("brandsLanding.onTheTour")}
      imageAlt={t("home.brands.tourImageAlt")}
      notice={t("brandsLanding.tourDisclaimer")}
    />
  );

  const finalCta = (
    <section id="request-portal-access" className="section bg-ice">
      <div className="container-page">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("brandsLanding.finalTitle")}
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted">
            {t("brandsLanding.finalText")}
          </p>
          <div className="mt-7 flex flex-col items-center">
            <a
              href="#contact-brands"
              className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(235,237,0,0.85)] hover:bg-[#ebed00] hover:brightness-95"
            >
              {t("brandsLanding.cta")}
              <ArrowRight size={17} />
            </a>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {t("brandsLanding.finalMicrocopy")}
            </p>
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
      {dataSection}
      {howItWorksSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {pricingSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {scarcitySection}
      {finalCta}
    </>
  );

  return (
    <AudiencePage
      settings={settings}
      locale={locale}
      eyebrow={t("brandsLanding.heroEyebrow")}
      title={t("brandsLanding.heroTitle")}
      text={t("brandsLanding.heroText")}
      heroImage="/images/pickleball-paddle-demo-presentation-blue-court.png"
      heroImageAlt={t("brands.heroAlt")}
      heroImageWidth={1241}
      heroImageHeight={1268}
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
      contactFormOnly="brand"
      contactDefaultOpen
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
    />
  );
}
