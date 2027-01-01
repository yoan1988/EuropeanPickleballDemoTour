import Image from "next/image";
import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactForms from "@/components/ContactForms";
import TourNoticeHeading from "@/components/TourNoticeHeading";
import BrandLogoFader from "@/components/BrandLogoFader";
import StepsSlider, { type Step } from "@/components/StepsSlider";
import ScheduleSection from "@/components/ScheduleSection";
import NetworkSection from "@/components/NetworkSection";
import StructuredData from "@/components/StructuredData";
import FaqSection from "@/components/FaqSection";
import { SITE_URL } from "@/lib/site";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import { getPublicNetworkData } from "@/lib/network";
import { getI18n } from "@/lib/i18n";

export const revalidate = 3600;

function SectionSeparator() {
  return (
    <div className="container-page" aria-hidden="true">
      <div className="border-t border-line" />
    </div>
  );
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t } = await getI18n(locale);
  const [settings, brands, events, network] = await Promise.all([
    getSettings(locale),
    getBrands({ locale }),
    getEvents(locale),
    getPublicNetworkData(locale),
  ]);

  const steps: Step[] = [1, 2, 3, 4].map((index) => ({
    number: `0${index}`,
    title: t(`home.step.${index}.title`),
    text: t(`home.step.${index}.text`),
    image: [
      "/images/pickleball-players-smiling-exchange-court.webp",
      "/images/pickleball-match-blue-sky-court.webp",
      "/images/pickleball-winning-smile-court.webp",
      "/images/pickleball-court-promotion-discount.webp",
    ][index - 1],
    alt: t(`home.step.${index}.alt`),
  }));
  const pillars = [1, 2, 3, 4].map((index) => ({
    title: t(`homeLanding.whyTitle${index}`),
    text: t(`homeLanding.whyText${index}`),
  }));
  const faqs = [1, 2, 3, 4, 5, 6].map((index) => ({
    question: t(`faq.q${index}`),
    answer: t(`faq.a${index}`),
  }));

  return (
    <>
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-navy"
      >
        {t("common.skipToContent")}
      </a>
      {events.length > 0 && (
        <StructuredData
          data={{
            "@context": "https://schema.org",
            "@graph": events.map((event) => ({
              "@type": "Event",
              name: event.title,
              startDate: event.start_date,
              endDate: event.end_date || event.start_date,
              eventStatus: "https://schema.org/EventScheduled",
              eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
              image: event.image_url ? [event.image_url] : undefined,
              description: event.description || undefined,
              url: `${SITE_URL}/${locale}#schedule`,
              location: {
                "@type": "Place",
                name: event.venue || event.city,
                address: {
                  "@type": "PostalAddress",
                  addressLocality: event.city,
                  addressCountry: event.country,
                },
              },
              organizer: {
                "@type": "Organization",
                "@id": `${SITE_URL}/#organization`,
                name: "Pickleball Demo Tour",
                url: SITE_URL,
                logo: `${SITE_URL}/images/pickleball-demo-tour-official-logo.png`,
              },
              performer: {
                "@type": "PerformingGroup",
                name: "Pickleball Demo Tour",
                url: SITE_URL,
              },
              offers: {
                "@type": "Offer",
                price: 0,
                priceCurrency: "EUR",
                availability: "https://schema.org/InStock",
                url: `${SITE_URL}/${locale}#schedule`,
                validFrom: new Date().toISOString().slice(0, 10),
              },
            })),
          }}
        />
      )}
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            },
            {
              "@type": "HowTo",
              name: t("home.concept.eyebrow"),
              description: settings.heroSubtitle,
              step: steps.map((step) => ({
                "@type": "HowToStep",
                position: Number(step.number),
                name: step.title,
                text: step.text,
                image: `${SITE_URL}${step.image}`,
              })),
            },
          ],
        }}
      />
      <Navbar settings={settings} />

      <main>
        {/* HERO */}
        <section id="home" className="bg-white">
          <div className="container-page flex min-h-[680px] items-center pb-[clamp(3.5rem,6vw,5.5rem)] pt-28 md:min-h-[760px] md:pt-[7.5rem]">
            <div className="grid w-full min-w-0 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-6">
                <span className="eyebrow">{t("homeLanding.heroEyebrow")}</span>
                <h1 className="display-hero mt-4 text-[clamp(2.2rem,5vw,3.15rem)] text-navy">
                  {settings.heroTitle}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                  {settings.heroSubtitle}
                </p>

                <div className="mt-8 flex min-w-0 flex-wrap items-center gap-3">
                  <a
                    href="#schedule"
                    className="btn bg-ball text-navy shadow-[0_10px_22px_-14px_rgba(235,237,0,0.85)] hover:bg-[#ebed00] hover:brightness-95"
                  >
                    {t("home.hero.ctaEvent")}
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-6">
                <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl bg-ice md:max-w-[600px]">
                  <Image
                    src="/images/pickleball-paddle-demo-action-blue-court.png"
                    alt={t("home.hero.heroAlt")}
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

        {/* WHY PLAYERS TEST WITH US */}
        <section id="why-players-test" className="section bg-white">
          <div className="container-page">
            <div className="max-w-3xl">
              <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
                {t("homeLanding.whyTitle")}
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

        {/* HOW IT WORKS */}
        <section id="concept" className="section bg-white">
          <div className="container-page">
            <h2 className="display-section text-4xl text-navy sm:text-5xl">
              {t("home.concept.eyebrow")}
            </h2>
            <StepsSlider steps={steps} />
          </div>
        </section>

        {network.activeCount >= 1 && (
          <>
            <SectionSeparator />
            <NetworkSection data={network} />
          </>
        )}

        <SectionSeparator />

        {/* TOUR LAUNCH & SCHEDULE */}
        <section id="schedule" className="section bg-white">
          <div className="container-page">
            <div className="max-w-4xl">
              <h2 className="display-section text-4xl leading-tight text-navy sm:text-5xl">
                {t("homeLanding.launchTitle")}
              </h2>
              <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
                {t("homeLanding.launchText")}
              </p>
            </div>
            {events.length > 0 && (
              <div className="mt-8">
                <ScheduleSection events={events} />
              </div>
            )}
            {brands.length > 0 && (
              <div className="mt-10 border-t border-line pt-10">
                <BrandLogoFader
                  brands={brands.map((brand) => ({
                    id: brand.id,
                    name: brand.name,
                    logo: brand.logo_url,
                  }))}
                />
              </div>
            )}
          </div>
        </section>

        <SectionSeparator />

        {/* ON THE TOUR */}
        <section className="section bg-white">
          <div className="container-page">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <TourNoticeHeading
                  eyebrow={t("home.brands.tourEyebrow")}
                  title={t("home.brands.tourTitle")}
                  notice={t("brandsLanding.tourDisclaimer")}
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
        </section>

        <SectionSeparator />

        {/* FAQ */}
        <FaqSection
          eyebrow={t("faq.eyebrow")}
          title={t("faq.title")}
          items={faqs}
          showLabel={t("faq.showAnswer")}
          hideLabel={t("faq.hideAnswer")}
        />

        <SectionSeparator />

        {/* CONTACT */}
        <section id="contact" className="section bg-white">
          <span id="contact-players" className="block" aria-hidden="true" />
          <span id="contact-brands" className="block" aria-hidden="true" />
          <span id="contact-clubs" className="block" aria-hidden="true" />
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{t("home.contact.eyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {t("home.contact.title")}
              </h2>
            </div>
            <ContactForms only="player" defaultOpen />
          </div>
        </section>
      </main>

      <Footer settings={settings} locale={locale} />
    </>
  );
}
