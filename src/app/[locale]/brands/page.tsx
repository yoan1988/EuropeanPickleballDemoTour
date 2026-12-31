import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import AudiencePage from "@/components/AudiencePage";
import BrandLogoFader from "@/components/BrandLogoFader";
import LaunchAnnouncement from "@/components/LaunchAnnouncement";
import ScheduleSection from "@/components/ScheduleSection";
import NetworkSection from "@/components/NetworkSection";
import StepsSlider, { type Step } from "@/components/StepsSlider";
import TourNoticeHeading from "@/components/TourNoticeHeading";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import { getPublicNetworkData } from "@/lib/network";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { BRANDS_FAQ_KEYS } from "@/lib/brands-faq";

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
  const [{ t }, settings, brands, events, network] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getBrands({ locale }),
    getEvents(locale),
    getPublicNetworkData(locale),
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
  const extraSections = (
    <>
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

      {network.activeCount >= 1 && (
        <>
          <div className="container-page" aria-hidden="true">
            <div className="border-t border-line" />
          </div>
          <NetworkSection data={network} />
          <div className="container-page" aria-hidden="true">
            <div className="border-t border-line" />
          </div>
        </>
      )}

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

      <div className="container-page" aria-hidden="true">
        <div className="border-t border-line" />
      </div>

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

      <section className="section bg-ice/60">
        <div className="container-page">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="eyebrow">{t("brandRequest.bandEyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {t("brandRequest.bandTitle")}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                {t("brandRequest.helper")}
              </p>
              <a
                href="#contact-brands"
                className="btn bg-ball text-navy mt-7 shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
              >
                {t("home.brandsSection.cta")}
                <ArrowRight size={17} />
              </a>
            </div>
            <ol className="grid gap-3 lg:col-span-7 sm:grid-cols-3">
              {[1, 2, 3].map((step) => (
                <li key={step} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-display text-sm font-800 text-white">
                    {step}
                  </span>
                  <p className="mt-4 text-sm leading-relaxed text-navy">
                    {t(`brandRequest.step${step}`)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
  return (
    <AudiencePage
      settings={settings}
      locale={locale}
      eyebrow={t("home.brandsSection.eyebrow")}
      title={t("home.brandsSection.title")}
      text={t("home.brandsSection.text")}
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
      cta={t("home.brandsSection.cta")}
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
      faqCta={{ label: t("brands.faq.cta"), href: "#contact" }}
      extraSections={extraSections}
      showPanel={false}
      hideExtraDivider
      contactFormOnly="brand"
      heroCta={{ label: t("home.brandsSection.cta"), href: "#contact-brands" }}
    />
  );
}
