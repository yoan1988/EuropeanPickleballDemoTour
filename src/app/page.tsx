import type { Metadata } from "next";
import Image from "next/image";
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
import ScheduleSection from "@/components/ScheduleSection";
import { InstagramIcon } from "@/components/InstagramIcon";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import {
  buildWhatsAppUrl,
  instagramHandle,
  isConfigured,
} from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "European Pickleball Demo Tour | Test the Best Paddles in Europe" },
};

const steps = [
  {
    number: "01",
    title: "Find us",
    text: "At tournaments, Opens and clubs across Europe.",
    image: "/images/pickleball-demo-tour-find-us.webp",
    alt: "Players discovering the European Pickleball Demo Tour at a pickleball court",
  },
  {
    number: "02",
    title: "Test the paddles",
    text: "Compare power, control, spin and feel - side by side.",
    image: "/images/pickleball-paddle-testing-demo.webp",
    alt: "Player testing pickleball paddles at a demo event",
  },
  {
    number: "03",
    title: "Find your match",
    text: "Choose your next paddle with confidence.",
    image: "/images/find-your-pickleball-paddle.webp",
    alt: "Player finding the right pickleball paddle",
  },
  {
    number: "04",
    title: "Get your code",
    text: "Get an exclusive coupon code and order directly from the brand.",
    image: "/images/pickleball-demo-tour-coupon-code.webp",
    alt: "Player receiving an exclusive pickleball paddle coupon code",
  },
];

const playerBenefits = [
  "Multiple brands in one place",
  "Side-by-side comparison",
  "The latest paddle tech",
  "100% free to test",
];

const brandServices = ["Transport", "Event setup", "Player demos", "Brand exposure"];

const destinations = [
  {
    abbr: "PPA",
    title: "PPA Tour",
    logo: "/images/tour-ppa.webp",
    logoWidth: 512,
    logoHeight: 512,
    logoClass: "h-12 w-auto max-w-[140px] object-contain sm:h-14",
  },
  {
    abbr: "APP",
    title: "APP Tour",
    logo: "/images/tour-app.png",
    logoWidth: 1678,
    logoHeight: 323,
    logoClass: "h-8 w-auto max-w-[150px] object-contain sm:h-9",
  },
  { abbr: "OPEN", title: "International Opens" },
  {
    abbr: "EU",
    title: "Major European events",
    logo: "/images/europe.svg",
    logoWidth: 900,
    logoHeight: 600,
    logoClass: "h-12 w-auto max-w-[160px] object-contain sm:h-14",
  },
];

export default async function HomePage() {
  const [settings, brands, events] = await Promise.all([
    getSettings(),
    getBrands(),
    getEvents(),
  ]);

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Hello European Pickleball Demo Tour!",
  );

  const brandsWithLogos = brands.filter((brand) => Boolean(brand.logo_url));
  const missingBrandLogo = brands.some((brand) => !brand.logo_url);
  const brandItems = [
    ...brandsWithLogos.map((brand) => ({
      key: brand.id,
      name: brand.name,
      logo: brand.logo_url as string,
      website: brand.website_url,
    })),
    ...(missingBrandLogo || brandsWithLogos.length === 0
      ? [{ key: "coming-soon", name: "Coming soon", logo: null, website: null }]
      : []),
  ];

  const renderBrandCard = (item: (typeof brandItems)[number]) => {
    const card = (
      <div className="flex h-20 min-w-[150px] items-center justify-center rounded-xl border border-line bg-white px-6 transition-colors hover:border-brand/40">
        {item.logo ? (
          <Image
            src={item.logo}
            alt={`${item.name} logo`}
            width={160}
            height={56}
            className="h-10 w-auto max-w-[130px] object-contain"
          />
        ) : (
          <span className="font-display text-sm font-700 uppercase tracking-[0.14em] text-muted">
            Coming soon
          </span>
        )}
      </div>
    );
    return item.website ? (
      <a
        key={item.key}
        href={item.website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${item.name} website`}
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
        Skip to content
      </a>
      <Navbar settings={settings} />

      <main>
        {/* HERO-blue pickleball court background */}
        <section
          id="home"
          className="relative isolate overflow-hidden bg-navy text-white"
        >
          <Image
            src="/images/hero-home.webp"
            alt="Pickleball paddle and ball on a blue pickleball court"
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-[60%_center] md:object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-r from-navy/90 via-navy/55 to-navy/10 md:from-navy/85 md:via-navy/35 md:to-transparent"
          />
          <div className="container-page flex min-h-[560px] items-center pb-16 pt-28 md:min-h-[640px] md:pb-20 md:pt-36">
            <div className="max-w-2xl">
              <h1 className="display-hero text-[clamp(2.8rem,6.5vw,4.9rem)] text-white">
                {settings.heroTitle}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 md:text-lg">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#schedule" className="btn btn-white">
                  Find an event
                  <ArrowRight size={18} />
                </a>
                <a href="#contact-brands" className="btn btn-outline-white">
                  Brands: join the tour
                </a>
              </div>

              <p className="mt-6 inline-flex items-center gap-2 text-sm font-600 text-white/85">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ball text-navy">
                  <Check size={12} strokeWidth={3.5} />
                </span>
                100% free for players to try.
              </p>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="concept" className="section bg-white">
          <div className="container-page">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 className="display-section mt-3 max-w-3xl text-4xl text-navy sm:text-5xl">
                Always try before making a decision.
              </h2>
            </div>

            <div className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 no-scrollbar sm:mx-0 sm:px-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 lg:grid-cols-4">
              {steps.map((step) => (
                <article
                  key={step.number}
                  className="w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40 sm:w-[62%] md:w-auto md:shrink"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-ice">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 768px) 82vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-[center_30%]"
                    />
                  </div>
                  <div className="p-5">
                    <span className="font-display text-sm font-700 tracking-[0.12em] text-brand">
                      {step.number}
                    </span>
                    <h3 className="mt-1 font-display text-2xl font-800 uppercase text-navy">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {step.text}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted md:hidden">
              Swipe to explore the 4 steps.
            </p>
          </div>
        </section>

        {/* FOR PLAYERS */}
        <section id="for-players" className="section bg-ice">
          <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <span className="eyebrow">For players</span>
              <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                Your next paddle is waiting to be tested.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                Buying a paddle without trying it is a gamble. Test multiple
                brands and models side by side - beginner or competitor,
                everyone is welcome.
              </p>

              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {playerBenefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-2.5 text-sm font-600 text-navy"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>

              <a href="#schedule" className="btn btn-primary mt-7">
                Check the upcoming schedule
                <ArrowRight size={18} />
              </a>
            </div>

            <div className="relative lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist">
                <Image
                  src="/images/hero-home.webp"
                  alt="Pickleball paddle and ball on a blue court"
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
              <span className="eyebrow">Participating brands</span>
              <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                The brands. The technology. The experience.
              </h2>
            </div>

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

            <div className="mt-4">
              <a
                href="#contact-brands"
                className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand hover:text-brand-dark"
              >
                + Your brand here
                <ArrowRight size={15} />
              </a>
            </div>

            {/* Tournament references */}
            <div className="mt-14 border-t border-line pt-10">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="flex items-center gap-3">
                  <Trophy size={22} className="text-brand" />
                  <h3 className="font-display text-2xl font-800 uppercase text-navy sm:text-3xl">
                    On tour across Europe
                  </h3>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-muted md:text-right">
                  Event destinations and tournament references only - no
                  official partnership or endorsement implied.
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
                                alt={`${item.title} logo`}
                                width={item.logoWidth}
                                height={item.logoHeight}
                                className={item.logoClass}
                              />
                            ) : (
                              <Trophy
                                size={34}
                                strokeWidth={1.7}
                                className="text-brand"
                                aria-label="International Opens cup"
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
              <span className="eyebrow">Tour schedule</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Where to find us next.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Upcoming stops. Free for players.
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
              <span className="eyebrow">For paddle brands</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Your paddles. In players’ hands.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Join the tour. We bring your demo paddles to players across
                Europe.
              </p>
            </div>

            <div className="relative mt-9 isolate overflow-hidden rounded-2xl bg-brand px-6 py-10 text-white sm:px-10 md:py-12">
              <Image
                src="/images/hero-home.webp"
                alt=""
                fill
                sizes="100vw"
                className="-z-20 object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-navy/80"
              />
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8">
                  <h3 className="display-section text-3xl sm:text-4xl md:text-5xl">
                    You send the demo paddles.
                    <br />
                    We take care of the rest.
                  </h3>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {brandServices.map((service) => (
                      <span
                        key={service}
                        className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 font-display text-sm font-700 uppercase tracking-[0.06em]"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-4 lg:text-right">
                  <a href="#contact-brands" className="btn btn-white">
                    Let’s talk
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* FOR CLUBS */}
        <section id="for-clubs" className="section bg-navy text-white">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow text-sky">For clubs &amp; organizers</span>
              <h2 className="display-section mt-3 text-4xl text-white sm:text-5xl">
                Bring the demo experience to your club.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/75">
                Tournament, busy club or venue? We bring the paddles, the setup
                and the experience - free for your players.
              </p>
              <ul className="mt-5 space-y-2">
                {[
                  "Paddles from leading brands",
                  "Turnkey demo setup",
                  "Free for your players",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm font-600 text-white/90"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-navy">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <a href="#contact-clubs" className="btn btn-white mt-7">
                Host a demo event
                <ArrowRight size={18} />
              </a>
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
              <span className="eyebrow">Contact</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Let’s get in touch.
              </h2>
            </div>

            <ContactForms />

            {/* CONTACT METHODS */}
            <div className="mt-8 hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-4">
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
                      WhatsApp
                    </span>
                    <span className="block truncate font-display text-base font-700 text-navy">
                      Chat on WhatsApp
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
                    WhatsApp coming soon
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
                      Email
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
                    Email coming soon
                  </span>
                </div>
              )}

              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 transition-colors hover:border-brand/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ice text-brand">
                  <InstagramIcon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                    Personal Instagram
                  </span>
                  <span className="block truncate font-display text-base font-700 text-navy">
                    {instagramHandle(settings.instagramPersonalUrl)}
                  </span>
                </span>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-muted transition-colors group-hover:text-brand"
                />
              </a>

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
                    Tour Instagram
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

      <Footer settings={settings} />

    </>
  );
}
