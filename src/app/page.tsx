import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  Mail,
  Megaphone,
  MessageCircle,
  Trophy,
  Users,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryForm from "@/components/EnquiryForm";
import ScheduleSection from "@/components/ScheduleSection";
import RevealProvider from "@/components/RevealProvider";
import WhatsAppButton from "@/components/WhatsAppButton";
import FormDisclosure from "@/components/FormDisclosure";
import { InstagramIcon } from "@/components/InstagramIcon";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import {
  buildWhatsAppUrl,
  instagramHandle,
  isConfigured,
} from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "European Pickleball Demo Tour | Try Before You Buy" },
};

const steps = [
  {
    number: "01",
    title: "Find us",
    text: "At tournaments, Opens and clubs across Europe.",
    image: "/images/concept-find-v2.svg",
    alt: "Image placeholder — finding a demo event",
  },
  {
    number: "02",
    title: "Test the paddles",
    text: "Compare power, control, spin and feel — side by side.",
    image: "/images/concept-test-v2.svg",
    alt: "Image placeholder — testing pickleball paddles",
  },
  {
    number: "03",
    title: "Find your match",
    text: "Choose your next paddle with confidence.",
    image: "/images/concept-match-v2.svg",
    alt: "Image placeholder — finding the right paddle",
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
    logo: "/images/tour-ppa.svg",
    logoWidth: 1408,
    logoHeight: 149,
    logoClass: "h-6 w-auto max-w-[200px] object-contain sm:h-7 sm:max-w-[240px] md:h-8 md:max-w-[280px]",
  },
  {
    abbr: "APP",
    title: "APP Tour",
    logo: "/images/tour-app.png",
    logoWidth: 1678,
    logoHeight: 323,
    logoClass: "h-7 w-auto max-w-[120px] object-contain sm:h-8",
  },
  { abbr: "OPEN", title: "International Opens" },
  { abbr: "EU", title: "Major European events" },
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

  return (
    <>
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-navy"
      >
        Skip to content
      </a>
      <Navbar />
      <RevealProvider />

      <main>
        {/* HERO — blue pickleball court background */}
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
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.16em] text-white backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-ball" />
                Try before you buy.
              </span>
              <h1 className="display-hero mt-6 text-[clamp(2.8rem,6.5vw,4.9rem)] text-white">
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
                <a href="#for-brands" className="btn btn-outline-white">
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
            <div className="reveal flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="eyebrow">How it works</span>
                <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                  Try before you buy.
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted md:text-right">
                Three simple steps to a better paddle.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article
                  key={step.number}
                  className="reveal overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-ice">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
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
          </div>
        </section>

        {/* FOR PLAYERS */}
        <section id="for-players" className="section bg-ice">
          <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="reveal lg:col-span-6">
              <span className="eyebrow">For players</span>
              <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                Your next paddle is waiting to be tested.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                Buying a paddle without trying it is a gamble. Test multiple
                brands and models side by side — beginner or competitor,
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

            <div className="reveal relative lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist">
                <Image
                  src="/images/concept-match-v2.svg"
                  alt="Image placeholder — player testing a pickleball paddle"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <span className="absolute bottom-4 left-4 rounded-full bg-white px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.1em] text-navy shadow-soft">
                Free to test · All levels
              </span>
            </div>
          </div>
        </section>

        {/* BRANDS */}
        <section className="section bg-white">
          <div className="container-page">
            <div className="reveal flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="eyebrow">Participating brands</span>
                <h2 className="display-section mt-3 max-w-xl text-4xl text-navy sm:text-5xl">
                  The brands. The technology. The experience.
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted md:text-right">
                Leading international paddle brands, on court.
              </p>
            </div>

            {brands.length > 0 ? (
              <div className="reveal mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {brands.map((brand) => {
                  const card = (
                    <div className="flex h-20 items-center justify-center rounded-xl border border-line bg-white px-4 transition-colors hover:border-brand/40">
                      {brand.logo_url ? (
                        <Image
                          src={brand.logo_url}
                          alt={`${brand.name} logo`}
                          width={120}
                          height={44}
                          className="h-9 w-auto max-w-[120px] object-contain"
                        />
                      ) : (
                        <span className="font-display text-xl font-800 uppercase tracking-wide text-navy/75">
                          {brand.name}
                        </span>
                      )}
                    </div>
                  );
                  return brand.website_url ? (
                    <a
                      key={brand.id}
                      href={brand.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${brand.name} website`}
                    >
                      {card}
                    </a>
                  ) : (
                    <div key={brand.id}>{card}</div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-9 rounded-xl border border-dashed border-line px-5 py-6 text-center text-sm text-muted">
                Participating brand logos will appear here.
              </p>
            )}

            <div className="reveal mt-4">
              <Link
                href="#for-brands"
                className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand hover:text-brand-dark"
              >
                + Your brand here
                <ArrowRight size={15} />
              </Link>
            </div>

            {/* Tournament references */}
            <div className="reveal mt-14 border-t border-line pt-10">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="flex items-center gap-3">
                  <Trophy size={22} className="text-brand" />
                  <h3 className="font-display text-2xl font-800 uppercase text-navy sm:text-3xl">
                    On tour across Europe
                  </h3>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-muted md:text-right">
                  Event destinations and tournament references only — no
                  official partnership or endorsement implied.
                </p>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {destinations.map((item) => (
                  <div
                    key={item.title}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-line px-4 py-4"
                  >
                    <div className="flex h-8 items-center">
                      {item.logo ? (
                        <Image
                          src={item.logo}
                          alt={`${item.title} logo`}
                          width={item.logoWidth}
                          height={item.logoHeight}
                          className={item.logoClass}
                        />
                      ) : (
                        <span className="font-display text-2xl font-800 leading-none text-brand">
                          {item.abbr}
                        </span>
                      )}
                    </div>
                    <span className="font-display text-base font-700 uppercase leading-tight tracking-[0.04em] text-navy">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FOR BRANDS */}
        <section id="for-brands" className="section bg-ice">
          <div className="container-page">
            <div className="reveal max-w-2xl">
              <span className="eyebrow">For paddle brands</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Your paddles. In players’ hands.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Join the tour. We bring your demo paddles to players across
                Europe.
              </p>
            </div>

            <div className="reveal relative mt-9 isolate overflow-hidden rounded-2xl bg-brand px-6 py-10 text-white sm:px-10 md:py-12">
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
                  <a href="#brand-enquiry" className="btn btn-white">
                    Let’s talk
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-12">
              <div className="reveal lg:col-span-4">
                <span className="eyebrow">Brand enquiry</span>
                <h3 className="display-section mt-3 text-3xl text-navy">
                  Let’s talk paddles.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Tell us about your brand. We’ll reply privately.
                </p>
                <div className="mt-6">
                  <p className="mb-2 text-xs font-700 uppercase tracking-[0.12em] text-muted">
                    Prefer WhatsApp?
                  </p>
                  <WhatsAppButton
                    href={whatsappUrl}
                    label="Chat on WhatsApp"
                    className="btn btn-secondary btn-sm"
                  />
                </div>
              </div>
              <div className="reveal lg:col-span-8">
                <FormDisclosure
                  id="brand-enquiry"
                  title="Brand enquiry"
                  subtitle="Tell us about your brand — we’ll reply privately."
                >
                  <EnquiryForm type="brand" />
                </FormDisclosure>
              </div>
            </div>
          </div>
        </section>

        {/* FOR CLUBS */}
        <section id="for-clubs" className="section bg-white">
          <div className="container-page grid gap-10 lg:grid-cols-12">
            <div className="reveal lg:col-span-5">
              <span className="eyebrow">For clubs &amp; organizers</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Bring the demo experience to your club.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
                Tournament, busy club or venue? We bring the paddles, the setup
                and the experience — free for your players.
              </p>
              <ul className="mt-5 space-y-2">
                {[
                  "Paddles from leading brands",
                  "Turnkey demo setup",
                  "Free for your players",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm font-600 text-navy"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <a href="#club-enquiry" className="btn btn-primary mt-7">
                Host a demo event
                <ArrowRight size={18} />
              </a>
            </div>
            <div className="reveal lg:col-span-7">
              <FormDisclosure
                id="club-enquiry"
                title="Club & organizer enquiry"
                subtitle="Host a demo at your venue."
              >
                <EnquiryForm type="club" />
              </FormDisclosure>
            </div>
          </div>
        </section>

        {/* SCHEDULE */}
        <section id="schedule" className="section bg-ice">
          <div className="container-page">
            <div className="reveal max-w-2xl">
              <span className="eyebrow">Tour schedule</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Where to find us next.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Upcoming stops. Free for players.
              </p>
            </div>
            <div className="reveal mt-8">
              <ScheduleSection events={events} />
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="section bg-white">
          <div className="container-page">
            <div className="reveal max-w-2xl">
              <span className="eyebrow">Contact</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                Let’s get in touch.
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: Users,
                  title: "Players",
                  text: "Questions about events or paddle testing?",
                  href: "#player-enquiry",
                  cta: "Ask a question",
                },
                {
                  icon: Megaphone,
                  title: "Brands",
                  text: "Want your paddles on tour?",
                  href: "#brand-enquiry",
                  cta: "Brand enquiry",
                },
                {
                  icon: Building2,
                  title: "Clubs & organizers",
                  text: "Host a demo at your venue.",
                  href: "#club-enquiry",
                  cta: "Host a demo",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="reveal group rounded-2xl border border-line bg-white p-5 transition-colors hover:border-brand/40"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice text-brand">
                      <Icon size={20} />
                    </span>
                    <h3 className="mt-4 font-display text-xl font-800 uppercase text-navy">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted">{item.text}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand">
                      {item.cta}
                      <ArrowRight size={15} />
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* PLAYER ENQUIRY */}
            <div className="mt-12 grid gap-8 lg:grid-cols-12">
              <div className="reveal lg:col-span-4">
                <span className="eyebrow">Player questions</span>
                <h3 className="display-section mt-3 text-3xl text-navy">
                  Need a hand?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Ask about upcoming events or how the tour works.
                </p>
              </div>
              <div className="reveal lg:col-span-8">
                <FormDisclosure
                  id="player-enquiry"
                  title="Player enquiry"
                  subtitle="Ask about events or paddle testing."
                >
                  <EnquiryForm type="player" />
                </FormDisclosure>
              </div>
            </div>

            {/* WHATSAPP + INSTAGRAM */}
            <div className="mt-12 grid gap-4 lg:grid-cols-12">
              <div className="reveal flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy p-6 text-white sm:flex-row sm:items-center lg:col-span-6">
                <div className="flex items-center gap-3">
                  <MessageCircle size={22} className="text-sky" />
                  <div>
                    <p className="font-display text-xl font-800 uppercase leading-none">
                      WhatsApp
                    </p>
                    <p className="mt-1 text-xs text-white/60">
                      Quick questions, fast answers.
                    </p>
                  </div>
                </div>
                <WhatsAppButton
                  href={whatsappUrl}
                  label="Chat on WhatsApp"
                  className="btn btn-white btn-sm"
                />
              </div>

              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal group flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-line bg-white p-6 transition-colors hover:border-brand/40 lg:col-span-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045)] text-white">
                  <InstagramIcon size={21} />
                </span>
                <span className="min-w-0 overflow-hidden">
                  <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-muted">
                    Personal
                  </span>
                  <span className="mt-0.5 block truncate font-display text-lg font-800 text-navy">
                    {instagramHandle(settings.instagramPersonalUrl)}
                  </span>
                </span>
              </a>
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal group flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-line bg-white p-6 transition-colors hover:border-brand/40 lg:col-span-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <InstagramIcon size={21} />
                </span>
                <span className="min-w-0 overflow-hidden">
                  <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-muted">
                    Tour
                  </span>
                  <span className="mt-0.5 block truncate font-display text-lg font-800 text-navy">
                    {instagramHandle(settings.instagramTourUrl)}
                  </span>
                </span>
              </a>
            </div>

            {isConfigured(settings.contactEmail) && (
              <p className="reveal mt-6 flex items-center justify-center gap-2 text-sm text-muted">
                <Mail size={16} className="text-brand" />
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-600 text-brand underline underline-offset-2"
                >
                  {settings.contactEmail}
                </a>
              </p>
            )}
          </div>
        </section>
      </main>

      <Footer settings={settings} />

      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-[0_12px_28px_-12px_rgba(11,85,232,0.8)] transition-transform hover:scale-105"
        >
          <MessageCircle size={22} />
        </a>
      )}
    </>
  );
}
