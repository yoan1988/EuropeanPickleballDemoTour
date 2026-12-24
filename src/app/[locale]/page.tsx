import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Mail,
  MessageCircle,
  Trophy,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactForms from "@/components/ContactForms";
import StepsSlider from "@/components/StepsSlider";
import HeroPaddleSpinner from "@/components/HeroPaddleSpinner";
import TypingHeroTitle from "@/components/TypingHeroTitle";
import ScheduleSection from "@/components/ScheduleSection";
import LaunchAnnouncement from "@/components/LaunchAnnouncement";
import StructuredData from "@/components/StructuredData";
import { SITE_URL } from "@/lib/site";
import { InstagramIcon } from "@/components/InstagramIcon";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { localePath } from "@/lib/i18n-shared";
import {
  buildWhatsAppUrl,
  instagramHandle,
  isConfigured,
} from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t, regions } = await getI18n(locale);
  const [settings, brands, events] = await Promise.all([
    getSettings(locale),
    getBrands({ locale }),
    getEvents(locale),
  ]);

  const steps = [1, 2, 3, 4].map((index) => ({
    number: `0${index}`,
    title: t(`home.step.${index}.title`),
    text: t(`home.step.${index}.text`),
    image: [
      "/images/pickleball-demo-tour-exchange.webp",
      "/images/pickleball-demo-tour-find-us.webp",
      "/images/find-your-pickleball-paddle.webp",
      "/images/pickleball-demo-tour-discount-code-smartphone.webp",
    ][index - 1],
    alt: t(`home.step.${index}.alt`),
  }));
  const faqs = [1, 2, 3, 4, 5, 6].map((index) => ({
    question: t(`faq.q${index}`),
    answer: t(`faq.a${index}`),
  }));
  const playerBenefits = [1, 2, 3, 4].map((index) => t(`home.players.benefit${index}`));
  const brandServices = [1, 2, 3, 4].map((index) => t(`home.brandsSection.service${index}`));
  const destinations = [
    {
      abbr: "PPA",
      title: t("home.destination.ppa"),
      logo: "/images/tour-ppa.webp",
      logoWidth: 512,
      logoHeight: 512,
      logoClass: "h-12 w-auto max-w-[140px] object-contain sm:h-14",
    },
    {
      abbr: "APP",
      title: t("home.destination.app"),
      logo: "/images/tour-app.png",
      logoWidth: 1678,
      logoHeight: 323,
      logoClass: "h-8 w-auto max-w-[150px] object-contain sm:h-9",
    },
    { abbr: "OPEN", title: t("home.destination.open") },
    {
      abbr: "EU",
      title: t("home.destination.eu"),
      logo: "/images/europe.svg",
      logoWidth: 900,
      logoHeight: 600,
      logoClass: "h-12 w-auto max-w-[160px] object-contain sm:h-14",
    },
  ];

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    t("common.whatsAppGreeting"),
  );

  const brandItems = brands.map((brand) => ({
    key: brand.id,
    brandId: brand.id,
    slug: brand.slug ?? null,
    name: brand.name,
    logo: brand.logo_url,
  }));

  const renderBrandCard = (item: (typeof brandItems)[number]) => {
    const card = (
      <div className="flex h-20 min-w-[150px] items-center justify-center rounded-xl border border-line bg-white px-6 transition-colors hover:border-brand/40">
        {item.logo ? (
          <Image
            src={item.logo}
            alt={t("common.brandLogoAlt", { name: item.name })}
            width={160}
            height={56}
            className="h-10 w-auto max-w-[130px] object-contain"
          />
        ) : (
          <span className="font-display text-base font-800 uppercase tracking-[0.08em] text-navy">
            {item.name}
          </span>
        )}
      </div>
    );
    return item.brandId ? (
      <a
        key={item.key}
        href={
          item.slug
            ? localePath(locale, `/brands/${item.slug}`)
            : `${localePath(locale, "/brands")}?brand=${item.brandId}`
        }
        aria-label={t("common.discoverBrand", { name: item.name })}
      >
        {card}
      </a>
    ) : (
      <div key={item.key}>{card}</div>
    );
  };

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
              name: t("home.concept.title"),
              description: t("home.players.text"),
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
          <div className="container-page flex min-h-[616px] items-center pb-16 pt-28 md:min-h-[640px] md:pb-20 md:pt-36 lg:pt-72">
            <div className="grid w-full min-w-0 items-center gap-10 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <TypingHeroTitle
                  template={settings.heroTitle}
                  regions={regions.map((region) => t(`region.${region.code}`))}
                  className="display-hero text-[clamp(2.8rem,6.5vw,4.9rem)] text-navy"
                />
                <p className="mt-5 max-w-lg text-base leading-relaxed text-muted md:text-lg">
                  {settings.heroSubtitle}
                </p>

                <div className="mt-8 flex min-w-0 flex-wrap items-center gap-3">
                  <a href="#schedule" className="btn btn-primary">
                    {t("home.hero.ctaEvent")}
                    <ArrowRight size={18} />
                  </a>
                  <a href="#contact-brands" className="btn btn-secondary">
                    {t("home.hero.ctaBrands")}
                  </a>
                </div>

                <p className="mt-6 inline-flex items-center gap-2 text-sm font-600 text-navy">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ball text-navy">
                    <Check size={12} strokeWidth={3.5} />
                  </span>
                  {t("common.freeForPlayers")}
                </p>
              </div>

              <div className="flex justify-center lg:col-span-5">
                <HeroPaddleSpinner />
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="concept" className="section bg-white">
          <div className="container-page">
            <div>
              <span className="eyebrow">{t("home.concept.eyebrow")}</span>
              <h2 className="display-section mt-3 max-w-3xl text-4xl text-navy sm:text-5xl">
                {t("home.concept.title")}
              </h2>
            </div>

            <StepsSlider steps={steps} />
            <p className="mt-2 text-xs text-muted md:hidden">
              {t("home.concept.swipe")}
            </p>
          </div>
        </section>

        {/* FOR PLAYERS */}
        <section id="for-players" className="section bg-ice">
          <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <span className="eyebrow">{t("home.players.eyebrow")}</span>
              <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                {t("home.players.title")}
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                {t("home.players.text")}
              </p>

              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {playerBenefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-2.5 text-sm font-600 text-navy"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ball text-navy">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>

              <a href="#schedule" className="btn btn-primary mt-7">
                {t("home.players.cta")}
                <ArrowRight size={18} />
              </a>
            </div>

            <div className="relative lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist">
                <Image
                  src="/images/hero-home.webp"
                  alt={t("home.hero.heroAlt")}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-[65%_center]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* BRANDS */}
        <section className="section bg-white">
          <div className="container-page">
            <div>
              <span className="eyebrow">{t("home.brands.eyebrow")}</span>
              <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                {t("home.brands.title")}
              </h2>
            </div>

            {brands.length === 0 ? (
              <LaunchAnnouncement text={t("home.brands.empty")} className="mt-9" />
            ) : (
              <div className="mt-9">
                {brandItems.length > 4 ? (
                  <div className="marquee-wrap overflow-hidden py-1">
                    <div className="animate-marquee flex w-max">
                      {[0, 1].map((copy) => (
                        <div
                          key={copy}
                          className="flex gap-3 pr-3"
                          aria-hidden={copy === 1 ? "true" : undefined}
                        >
                          {brandItems.map((item) => renderBrandCard(item))}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-center gap-3">
                    {brandItems.map((item) => renderBrandCard(item))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link
                href={localePath(locale, "/brands")}
                className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-navy underline decoration-ball decoration-2 underline-offset-4 transition-colors hover:text-brand"
              >
                {t("home.brands.browse")}
                <ArrowRight size={15} />
              </Link>
              <a
                href="#contact-brands"
                className="inline-flex items-center gap-2 rounded-lg bg-ball px-4 py-2.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-navy transition-colors hover:bg-[#f1cc3c]"
              >
                {t("home.brands.yourBrand")}
                <ArrowRight size={15} />
              </a>
            </div>

            {/* Tournament references */}
            <div className="mt-14 border-t border-line pt-10">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="flex items-center gap-3">
                  <Trophy size={22} className="text-brand" />
                  <h3 className="font-display text-2xl font-800 uppercase text-navy sm:text-3xl">
                    {t("home.brands.tourTitle")}
                  </h3>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-muted md:text-right">
                  {t("home.brands.disclaimer")}
                </p>
              </div>
              <div className="marquee-wrap marquee-fade mt-7 overflow-hidden">
                <div className="animate-marquee flex w-max items-start">
                  {[0, 1].map((copy) => (
                    <div
                      key={copy}
                      className="flex items-start gap-10 pr-10 sm:gap-16 sm:pr-16"
                      aria-hidden={copy === 1 ? "true" : undefined}
                    >
                      {destinations.map((item) => (
                        <div
                          key={item.title}
                          className="flex w-[150px] shrink-0 flex-col gap-3 sm:w-[180px]"
                        >
                          <div className="flex h-14 items-center">
                            {item.logo ? (
                              <Image
                                src={item.logo}
                                alt={t("common.brandLogoAlt", { name: item.title })}
                                width={item.logoWidth}
                                height={item.logoHeight}
                                className={item.logoClass}
                              />
                            ) : (
                              <Trophy
                                size={34}
                                strokeWidth={1.7}
                                className="text-brand"
                                aria-label={t("home.destination.openAria")}
                              />
                            )}
                          </div>
                          <span className="font-display text-base font-700 uppercase leading-tight tracking-[0.04em] text-navy">
                            {item.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SCHEDULE */}
        <section id="schedule" className="section bg-ice">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{t("home.schedule.eyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {t("home.schedule.title")}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {t("home.schedule.text")}
              </p>
            </div>
            <div className="mt-8">
              <ScheduleSection events={events} />
            </div>
          </div>
        </section>

        {/* FOR BRANDS */}
        <section id="for-brands" className="section bg-ice">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{t("home.brandsSection.eyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {t("home.brandsSection.title")}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
                {t("home.brandsSection.text")}
              </p>
            </div>

            <div className="mt-9 rounded-2xl bg-[#142038] px-6 py-10 text-white sm:px-10 md:py-12">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8">
                  <h3 className="display-section text-3xl sm:text-4xl md:text-5xl">
                    {t("home.brandsSection.cardTitle1")}
                    <br />
                    {t("home.brandsSection.cardTitle2")}
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75">
                    {t("home.brandsSection.cardText")}
                  </p>
                  <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {brandServices.map((service) => (
                      <li
                        key={service}
                        className="flex items-center gap-2.5 text-sm font-600 text-white/90"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ball text-navy">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        {service}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="lg:col-span-4 lg:text-right">
                  <a href="#contact-brands" className="btn btn-white">
                    {t("home.brandsSection.cta")}
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* FOR CLUBS */}
        <section id="for-clubs" className="section relative isolate overflow-hidden bg-brand text-white">
          <Image
            src="/images/pickleball-club-court.webp"
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy/70" />
          <div className="container-page">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="max-w-2xl lg:col-span-8">
                <span className="eyebrow text-white/80">{t("home.clubs.eyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-white sm:text-5xl">
                {t("home.clubs.title")}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/75">
                {t("home.clubs.text")}
              </p>
              <ul className="mt-5 space-y-2">
                {[1, 2, 3].map((index) => t(`home.clubs.item${index}`)).map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm font-600 text-white/90"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ball text-navy">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              </div>
              <div className="lg:col-span-4 lg:text-right">
                <a href="#contact-clubs" className="btn btn-white">
                  {t("home.clubs.cta")}
                  <ArrowRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="section bg-white">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{t("faq.eyebrow")}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {t("faq.title")}
              </h2>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {faqs.map((item) => (
                <article key={item.question} className="rounded-2xl border border-line bg-ice/60 p-5 sm:p-6">
                  <h3 className="font-display text-xl font-800 uppercase leading-tight text-navy">
                    {item.question}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{item.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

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

            <ContactForms />

            {/* CONTACT METHODS */}
            <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 transition-colors hover:border-brand/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                    <MessageCircle size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                      {t("common.whatsapp")}
                    </span>
                    <span className="block truncate font-display text-base font-700 text-navy">
                      {t("common.chatWhatsApp")}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="shrink-0 text-muted transition-colors group-hover:text-brand"
                  />
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-line bg-white px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                    <MessageCircle size={18} />
                  </span>
                  <span className="font-display text-sm font-700 text-muted">
                    {t("common.whatsAppComingSoon")}
                  </span>
                </div>
              )}

              {isConfigured(settings.contactEmail) ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 transition-colors hover:border-brand/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                    <Mail size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                      {t("common.email")}
                    </span>
                    <span className="block truncate font-display text-base font-700 text-navy">
                      {settings.contactEmail}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="shrink-0 text-muted transition-colors group-hover:text-brand"
                  />
                </a>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-line bg-white px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                    <Mail size={18} />
                  </span>
                  <span className="font-display text-sm font-700 text-muted">
                    {t("common.emailComingSoon")}
                  </span>
                </div>
              )}

              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 transition-colors hover:border-brand/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                  <InstagramIcon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                    {t("common.tourInstagram")}
                  </span>
                  <span className="block truncate font-display text-base font-700 text-navy">
                    {instagramHandle(settings.instagramTourUrl)}
                  </span>
                </span>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-muted transition-colors group-hover:text-brand"
                />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} locale={locale} />

    </>
  );
}
