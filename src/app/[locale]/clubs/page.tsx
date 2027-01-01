import type { Metadata } from "next";
import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import AudiencePage from "@/components/AudiencePage";
import ClubComparisonCards from "@/components/ClubComparisonCards";
import FoundingCohortSection from "@/components/FoundingCohortSection";
import StepsSlider, { type Step } from "@/components/StepsSlider";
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
    title: t("clubsLanding.heroTitle"),
    description: t("clubsLanding.heroText"),
    siteName: t("site.name"),
  });
}

export default async function ClubsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
  ]);

  const stepImages = [
    {
      image: "/images/pickleball-club-demo-event-request-form.png",
      alt: t("clubsLanding.step1.alt"),
    },
    {
      image: "/images/pickleball-club-demo-event-confirmation.png",
      alt: t("clubsLanding.step2.alt"),
    },
    {
      image: "/images/pickleball-player-comparing-demo-paddles.webp",
      alt: t("brands.howItWorks.step2.alt"),
    },
    {
      image: "/images/pickleball-court-promotion-discount.webp",
      alt: t("clubsLanding.step4.alt"),
    },
  ];
  const steps: Step[] = stepImages.map(({ image, alt }, index) => ({
    number: `0${index + 1}`,
    title: t(`clubsLanding.step${index + 1}.title`),
    text: t(`clubsLanding.step${index + 1}.text`),
    image,
    alt,
  }));

  const comparisonRows = [
    ["compareRowCost", "compareRowCostSelf", "compareRowCostTour"],
    ["compareRowLineup", "compareRowLineupSelf", "compareRowLineupTour"],
    ["compareRowStaff", "compareRowStaffSelf", "compareRowStaffTour"],
    ["compareRowPerks", "compareRowPerksSelf", "compareRowPerksTour"],
    ["compareRowMarketing", "compareRowMarketingSelf", "compareRowMarketingTour"],
    ["compareRowCommitment", "compareRowCommitmentSelf", "compareRowCommitmentTour"],
  ];

  const comparisonSection = (
    <section id="why-clubs-host-us" className="section bg-white">
      <div className="container-page">
        <div className="max-w-4xl">
          <span className="eyebrow">{t("clubsLanding.whyEyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl leading-tight text-navy sm:text-5xl">
            {t("clubsLanding.whyTitle")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("clubsLanding.whySubtitle")}
          </p>
        </div>

        <div className="mt-8 hidden overflow-x-auto overscroll-x-contain rounded-2xl border border-line bg-white shadow-soft md:block">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-[190px] min-w-[190px] border-b border-r border-line bg-white px-4 py-4 font-display text-xs font-700 uppercase tracking-[0.1em] text-muted"
                >
                  {t("brandsLanding.compareColFeature")}
                </th>
                <th
                  scope="col"
                  className="border-b border-line bg-[#F1F3F5] px-4 py-4 font-display text-base font-800 uppercase leading-tight tracking-[0.04em] text-navy"
                >
                  {t("clubsLanding.compareSelf")}
                </th>
                <th
                  scope="col"
                  className="border-b border-x-2 border-[#52B1E8] bg-[#52B1E8] px-4 py-4 font-display text-base font-800 uppercase leading-tight tracking-[0.04em] text-white"
                >
                  {t("clubsLanding.compareTour")}
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map(([rowKey, selfKey, tourKey]) => (
                <tr key={rowKey}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-[190px] min-w-[190px] border-b border-r border-line bg-white px-4 py-4 align-top font-display text-sm font-800 uppercase leading-tight tracking-[0.03em] text-navy shadow-[6px_0_12px_-10px_rgba(13,38,80,0.25)]"
                  >
                    {t(`clubsLanding.${rowKey}`)}
                  </th>
                  <td className="border-b border-line bg-[#F1F3F5] px-4 py-4 align-top text-muted">
                    {t(`clubsLanding.${selfKey}`)}
                  </td>
                  <td className="border-b border-x-2 border-[#52B1E8] bg-[#52B1E8] px-4 py-4 align-top font-600 text-white">
                    {t(`clubsLanding.${tourKey}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ClubComparisonCards
          cards={comparisonRows.map(([rowKey, selfKey, tourKey], index) => ({
            number: `0${index + 1}`,
            title: t(`clubsLanding.${rowKey}`),
            selfLabel: t("clubsLanding.compareSelf"),
            selfValue: t(`clubsLanding.${selfKey}`),
            tourLabel: t("clubsLanding.compareTour"),
            tourValue: t(`clubsLanding.${tourKey}`),
          }))}
        />
      </div>
    </section>
  );

  const pillars = [1, 2, 3, 4].map((index) => ({
    title: t(`clubsLanding.pillarsTitle${index}`),
    text: t(`clubsLanding.pillarsText${index}`),
  }));

  const pillarsSection = (
    <section id="club-benefits" className="section bg-white">
      <div className="container-page">
        <div className="max-w-3xl">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("clubsLanding.pillarsTitle")}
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
  );

  const howItWorksSection = (
    <section id="how-it-works" className="section bg-white">
      <div className="container-page">
        <h2 className="display-section text-4xl text-navy sm:text-5xl">
          {t("clubsLanding.howTitle")}
        </h2>
        <StepsSlider steps={steps} />
      </div>
    </section>
  );

  const rolloutSection = (
    <FoundingCohortSection
      title={t("clubsLanding.rolloutTitle")}
      text={t("clubsLanding.rolloutText")}
      imageAlt={t("home.brands.tourImageAlt")}
      notice={t("brandsLanding.tourDisclaimer")}
    />
  );

  const finalCta = (
    <section id="host-demo-event" className="section bg-ice/60">
      <div className="container-page">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
            {t("clubsLanding.finalTitle")}
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted">
            {t("clubsLanding.finalText")}
          </p>
          <div className="mt-7 flex flex-col items-center">
            <a
              href="#contact-clubs"
              className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
            >
              {t("clubsLanding.cta")}
              <ArrowRight size={17} />
            </a>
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
      {pillarsSection}
      {howItWorksSection}
      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>
      {rolloutSection}
      {finalCta}
    </>
  );

  return (
    <AudiencePage
      settings={settings}
      locale={locale}
      eyebrow={t("clubsLanding.heroEyebrow")}
      title={t("clubsLanding.heroTitle")}
      text={t("clubsLanding.heroText")}
      heroImage="/images/pickleball-court-facility.webp"
      heroImageAlt={t("clubs.heroAlt")}
      heroImageWidth={1300}
      heroImageHeight={1300}
      features={[]}
      image="/images/pickleball-woman-happy-on-court.webp"
      imageAlt={t("home.step.3.alt")}
      imageWidth={1304}
      imageHeight={1244}
      cta={t("clubsLanding.cta")}
      contactEyebrow={t("home.contact.eyebrow")}
      contactTitle={t("home.contact.title")}
      pagePath="/clubs"
      contactFormOnly="club"
      contactDefaultOpen
      faqItems={CLUBS_FAQ_KEYS.map(({ question, answer }) => ({
        question: t(question),
        answer: t(answer),
      }))}
      faqEyebrow={t("faq.eyebrow")}
      faqTitle={t("faq.title")}
      faqShowLabel={t("faq.showAnswer")}
      faqHideLabel={t("faq.hideAnswer")}
      faqCta={{ label: t("clubs.faq.cta"), href: "#contact-clubs" }}
      extraSections={extraSections}
      showPanel={false}
      hideExtraDivider
      heroCta={{ label: t("clubsLanding.cta"), href: "#contact-clubs" }}
    />
  );
}
