import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Package,
  Target,
  Trophy,
  Truck,
  Users,
  Building2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryForm from "@/components/EnquiryForm";
import ScheduleSection from "@/components/ScheduleSection";
import RevealProvider from "@/components/RevealProvider";
import WhatsAppButton from "@/components/WhatsAppButton";
import { InstagramIcon } from "@/components/InstagramIcon";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import { buildWhatsAppUrl, isConfigured } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "European Pickleball Demo Tour | Try Before You Buy" },
};

const steps = [
  {
    number: "01",
    title: "Find us",
    text: "Meet us at major pickleball tournaments, Opens and selected clubs across Europe.",
    image: "/images/concept-find.svg",
    alt: "Illustration placeholder — finding a demo event on the map",
  },
  {
    number: "02",
    title: "Test the paddles",
    text: "Try different models from leading brands. Compare power, control, spin, feel and performance.",
    image: "/images/concept-test.svg",
    alt: "Illustration placeholder — testing several pickleball paddles",
  },
  {
    number: "03",
    title: "Find your match",
    text: "Discover which paddle suits your game before making your next purchase.",
    image: "/images/concept-match.svg",
    alt: "Illustration placeholder — finding the right paddle",
  },
];

const playerBenefits = [
  "Try paddles from different brands.",
  "Compare different models.",
  "Discover the latest paddle technologies.",
  "Find the right paddle for your playing style.",
  "Test everything for free.",
];

const brandServices = [
  {
    icon: Truck,
    title: "Transportation",
    text: "We handle getting your demo paddles to every stop.",
  },
  {
    icon: Package,
    title: "Event setup",
    text: "We set up the demo area and present your range on site.",
  },
  {
    icon: Users,
    title: "Player demonstrations",
    text: "We put your paddles in players’ hands and guide testing.",
  },
  {
    icon: Megaphone,
    title: "Brand exposure",
    text: "Your brand is visible to real players at every event.",
  },
];

const destinations = [
  {
    abbr: "PPA",
    title: "PPA Tour",
    text: "Major tour events where competitive players gather to compete and discover new gear.",
  },
  {
    abbr: "APP",
    title: "APP Tour",
    text: "Leading tour destinations bringing together players and pickleball fans.",
  },
  {
    abbr: "OPEN",
    title: "International Opens",
    text: "International open tournaments across Europe with players of every level.",
  },
  {
    abbr: "EU",
    title: "Major European Tournaments",
    text: "Key European pickleball events and busy clubs on the Demo Tour route.",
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
    "Hello European Pickleball Demo Tour! I'd like to know more.",
  );
  const contactEmailConfigured = isConfigured(settings.contactEmail);

  return (
    <>
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <RevealProvider />

      <main>
        {/* HERO */}
        <section
          id="home"
          className="relative overflow-hidden bg-white pb-16 pt-28 md:pb-24 md:pt-36"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-52 -top-40 h-[34rem] w-[34rem] rounded-full bg-brand/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 top-1/2 h-80 w-80 rounded-full bg-sky/20 blur-3xl"
          />
          <div className="container-page relative grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-ice px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.16em] text-brand">
                <span className="h-2 w-2 rounded-full bg-brand" />
                Try before you buy.
              </span>
              <h1 className="display-hero mt-6 text-[clamp(2.9rem,7vw,5.3rem)] text-navy">
                {settings.heroTitle}
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted md:text-xl">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#schedule" className="btn btn-primary">
                  Find an event
                  <ArrowRight size={18} />
                </a>
                <a href="#for-brands" className="btn btn-secondary">
                  Brands: join the tour
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-600 text-navy">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  100% free for players to try.
                </span>
                <span className="inline-flex items-center gap-2 text-muted">
                  <MapPin size={16} className="text-brand" />
                  Tournaments, Opens &amp; clubs across Europe
                </span>
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <div
                aria-hidden="true"
                className="absolute -right-4 -top-4 h-full w-full rounded-[2rem] border-2 border-brand/20"
              />
              <div className="relative h-[360px] overflow-hidden rounded-[2rem] bg-navy shadow-card sm:h-[440px] lg:h-[500px]">
                <Image
                  src="/images/hero-court.svg"
                  alt="Image placeholder — players testing pickleball paddles on a professional court"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/85 via-navy/20 to-transparent p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                      <p className="font-display text-xs font-700 uppercase tracking-[0.18em] text-sky">
                        On court
                      </p>
                      <p className="font-display text-2xl font-800 uppercase leading-none text-white">
                        Test. Compare. Choose.
                      </p>
                    </div>
                    <span className="rounded-full bg-white/90 px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.14em] text-navy">
                      European Tour
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="concept" className="section bg-ice">
          <div className="container-page">
            <div className="reveal mx-auto max-w-2xl text-center">
              <span className="eyebrow">How it works</span>
              <h2 className="display-section mt-4 text-4xl text-navy sm:text-5xl md:text-6xl">
                Try before you buy.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
                Three simple steps to find a paddle that truly fits your game.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <article
                  key={step.number}
                  className="reveal group overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
                  style={{ transitionDelay: `${index * 80}ms` }}
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-navy font-display text-lg font-800 text-white shadow-lg">
                      {step.number}
                    </span>
                  </div>
                  <div className="p-6 sm:p-7">
                    <h3 className="font-display text-2xl font-800 uppercase text-navy sm:text-3xl">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-[0.98rem] leading-relaxed text-muted">
                      {step.text}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="reveal mt-10 flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-5 py-3 font-display text-base font-700 uppercase tracking-[0.08em] text-navy shadow-soft">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                  <Check size={14} strokeWidth={3} />
                </span>
                Testing is 100% free for players.
              </span>
            </div>
          </div>
        </section>

        {/* FOR PLAYERS */}
        <section id="for-players" className="section bg-white">
          <div className="container-page grid items-center gap-12 lg:grid-cols-12">
            <div className="reveal lg:col-span-6">
              <span className="eyebrow">For players</span>
              <h2 className="display-section mt-4 max-w-xl text-4xl text-navy sm:text-5xl">
                Your next paddle is waiting to be tested.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                Buying a new paddle without trying it first can be a gamble.
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                We bring multiple brands and models together so you can test
                them side by side, discover new technologies and make a more
                informed choice.
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                Whether you’re a beginner, intermediate player or competitive
                athlete, everyone is welcome.
              </p>

              <ul className="mt-7 space-y-3">
                {playerBenefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-3 text-[0.98rem] font-500 text-navy"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <Check size={15} strokeWidth={3} />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <a href="#schedule" className="btn btn-primary">
                  Check the upcoming schedule
                  <ArrowRight size={18} />
                </a>
              </div>
            </div>

            <div className="reveal relative lg:col-span-6">
              <div className="relative h-[360px] overflow-hidden rounded-[2rem] shadow-card sm:h-[460px]">
                <Image
                  src="/images/concept-match.svg"
                  alt="Image placeholder — player testing a pickleball paddle"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-5 left-4 rounded-2xl border border-line bg-white px-5 py-4 shadow-card sm:left-6">
                <p className="flex items-center gap-2 font-display text-xl font-800 uppercase text-navy">
                  <Target size={20} className="text-brand" />
                  Free to test
                </p>
                <p className="mt-1 text-sm text-muted">
                  All brands. All levels. On court.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BRANDS & TOURNAMENTS */}
        <section className="section bg-ice">
          <div className="container-page">
            <div className="reveal mx-auto max-w-3xl text-center">
              <span className="eyebrow">Participating brands</span>
              <h2 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
                The brands. The technology. The experience.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                We bring together leading international pickleball brands and
                their latest products, giving players the opportunity to
                experience them on court.
              </p>
            </div>

            {brands.length > 0 ? (
              <div className="reveal mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {brands.map((brand) => {
                  const card = (
                    <div className="flex h-24 items-center justify-center rounded-2xl border border-line bg-white px-4 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card">
                      {brand.logo_url ? (
                        <Image
                          src={brand.logo_url}
                          alt={`${brand.name} logo`}
                          width={140}
                          height={56}
                          className="h-12 w-auto max-w-[140px] object-contain"
                        />
                      ) : (
                        <span className="font-display text-2xl font-800 uppercase tracking-wide text-navy/75">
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
                      className="rounded-2xl"
                    >
                      {card}
                    </a>
                  ) : (
                    <div key={brand.id}>{card}</div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-10 rounded-2xl border border-dashed border-line bg-white px-6 py-8 text-center text-sm text-muted">
                Participating brand logos will appear here once added in the
                admin dashboard.
              </p>
            )}

            <div className="reveal mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="text-sm text-muted">
                Other participating brands as they join.
              </span>
              <Link
                href="#for-brands"
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-brand/40 bg-white px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand transition-colors hover:bg-brand hover:text-white"
              >
                + Your brand here
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* TOURNAMENT DESTINATIONS */}
        <section className="section bg-navy text-white">
          <div className="container-page">
            <div className="reveal grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="eyebrow text-sky">On the road</span>
                <h2 className="display-section mt-4 text-4xl sm:text-5xl">
                  Major tournament destinations.
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-white/70 lg:col-span-5">
                The Demo Tour travels to the tournaments, Opens and clubs where
                European pickleball players meet. Discover new paddles right
                where you play.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.map((item, index) => (
                <article
                  key={item.title}
                  className="destination-card reveal flex min-h-[250px] flex-col justify-between rounded-3xl border border-white/10 p-6"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-display text-5xl font-800 leading-none text-white/25">
                      {item.abbr}
                    </span>
                    <Trophy size={22} className="text-sky" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-800 uppercase leading-tight text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">
                      {item.text}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <p className="reveal mt-8 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-xs leading-relaxed text-white/60">
              Tournament and tour names are shown as event destinations and
              tournament references only. Their presence does not imply
              official partnership, sponsorship or endorsement by those
              organisations.
            </p>
          </div>
        </section>

        {/* FOR BRANDS */}
        <section id="for-brands" className="section bg-white">
          <div className="container-page">
            <div className="reveal mx-auto max-w-3xl text-center">
              <span className="eyebrow">For paddle brands</span>
              <h2 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
                Your paddles. In players’ hands.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                Want more players to discover and experience your paddles?
                Join the European Pickleball Demo Tour.
              </p>
              <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                We travel to major pickleball tournaments, Opens and busy clubs
                across Europe, bringing paddles from leading brands directly to
                players.
              </p>
            </div>

            <div className="reveal relative mt-10 overflow-hidden rounded-[2rem] bg-navy px-6 py-10 text-white sm:px-10 md:px-14 md:py-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/40 blur-3xl"
              />
              <div className="hero-court-lines pointer-events-none absolute inset-0 opacity-40" />
              <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-sky">
                    Simple. Turnkey. On tour.
                  </p>
                  <h3 className="display-section mt-3 text-3xl sm:text-4xl md:text-5xl">
                    You send the demo paddles. We take care of the rest.
                  </h3>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">
                    We handle transportation, event setup, player
                    demonstrations and brand exposure. No need to organize
                    events, send staff or manage the logistics.
                  </p>
                </div>
                <div className="lg:col-span-5 lg:text-right">
                  <p className="font-display text-xl font-700 uppercase leading-tight text-white sm:text-2xl">
                    Interested in having your brand on tour?
                  </p>
                  <a
                    href="#brand-enquiry"
                    className="btn btn-white mt-5"
                  >
                    Let’s talk
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>

              <div className="relative mt-9 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
                {brandServices.map((service) => {
                  const Icon = service.icon;
                  return (
                    <div
                      key={service.title}
                      className="rounded-2xl border border-white/10 bg-white/[0.06] p-4"
                    >
                      <Icon size={22} className="text-sky" />
                      <p className="mt-3 font-display text-lg font-700 uppercase leading-tight">
                        {service.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-white/65">
                        {service.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* BRAND ENQUIRY */}
            <div
              id="brand-enquiry"
              className="mt-16 grid scroll-mt-28 gap-8 lg:grid-cols-12 lg:items-start"
            >
              <div className="reveal lg:col-span-5">
                <span className="eyebrow">Brand enquiry</span>
                <h2 className="display-section mt-4 text-3xl text-navy sm:text-4xl">
                  Let’s talk paddles.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Interested in having your brand on tour? Tell us a little
                  about your paddles and your goals. We’ll get back to you to
                  discuss the next steps privately.
                </p>
                <div className="mt-7 rounded-3xl border border-line bg-ice p-6">
                  <p className="font-display text-2xl font-800 uppercase leading-tight text-navy">
                    Prefer a quick conversation?
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Contact us directly on WhatsApp.
                  </p>
                  <div className="mt-4">
                    <WhatsAppButton
                      href={whatsappUrl}
                      label="Chat on WhatsApp"
                      className="btn btn-primary btn-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="reveal lg:col-span-7">
                <EnquiryForm type="brand" />
              </div>
            </div>
          </div>
        </section>

        {/* FOR CLUBS */}
        <section id="for-clubs" className="section bg-ice">
          <div className="container-page">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="reveal lg:col-span-7">
                <span className="eyebrow">For clubs &amp; organizers</span>
                <h2 className="display-section mt-4 max-w-2xl text-4xl text-navy sm:text-5xl">
                  Bring the demo experience to your club.
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                  Want your players to discover and test paddles from leading
                  international brands? We can bring the European Pickleball
                  Demo Tour to your club or event.
                </p>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                  Whether you organize a tournament, run a busy club or simply
                  want to offer your members something different, let’s make it
                  happen.
                </p>
                <div className="mt-8">
                  <a href="#club-enquiry" className="btn btn-primary">
                    Host a demo event
                    <ArrowRight size={18} />
                  </a>
                </div>
              </div>

              <div className="reveal lg:col-span-5">
                <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                    <Building2 size={24} />
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-800 uppercase text-navy">
                    What we bring to your venue
                  </h3>
                  <ul className="mt-4 space-y-3 text-[0.96rem] text-navy">
                    {[
                      "Demo paddles from leading international brands.",
                      "A ready-to-play demo setup for your members.",
                      "A free experience for every player who attends.",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                          <Check size={15} strokeWidth={3} />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 rounded-2xl bg-ice px-4 py-3 text-sm leading-relaxed text-muted">
                    Tell us about your club, your players and your preferred
                    dates. We’ll take care of the rest.
                  </p>
                </div>
              </div>
            </div>

            {/* CLUB ENQUIRY */}
            <div
              id="club-enquiry"
              className="mt-16 grid scroll-mt-28 gap-8 lg:grid-cols-12 lg:items-start"
            >
              <div className="reveal lg:col-span-5">
                <span className="eyebrow">Club &amp; organizer enquiry</span>
                <h2 className="display-section mt-4 text-3xl text-navy sm:text-4xl">
                  Host a demo event.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Share a few details about your club, tournament or venue and
                  we’ll get back to you to plan a demo event.
                </p>
                <div className="mt-7 rounded-3xl border border-brand/15 bg-brand/5 p-6">
                  <p className="flex items-start gap-3 text-sm leading-relaxed text-navy">
                    <MapPin size={18} className="mt-0.5 shrink-0 text-brand" />
                    <span>
                      We travel to tournaments, Opens and busy clubs across
                      Europe. Dates and locations are confirmed together.
                    </span>
                  </p>
                </div>
              </div>
              <div className="reveal lg:col-span-7">
                <EnquiryForm type="club" />
              </div>
            </div>
          </div>
        </section>

        {/* SCHEDULE */}
        <section id="schedule" className="section bg-white">
          <div className="container-page">
            <div className="reveal mx-auto max-w-2xl text-center">
              <span className="eyebrow">Tour schedule</span>
              <h2 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
                Where to find us next.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
                Find an upcoming demo event near you. Every stop is free for
                players to test paddles.
              </p>
            </div>

            <div className="reveal mt-10">
              <ScheduleSection events={events} />
            </div>

            <div className="reveal mt-10 flex flex-wrap items-center justify-center gap-3">
              <span className="flex items-center gap-2 text-sm text-muted">
                <CalendarDays size={16} className="text-brand" />
                Want the tour at your venue?
              </span>
              <a
                href="#for-clubs"
                className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand transition-colors hover:text-brand-dark"
              >
                Host a demo event
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="section bg-ice">
          <div className="container-page">
            <div className="reveal mx-auto max-w-2xl text-center">
              <span className="eyebrow">Contact</span>
              <h2 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
                Let’s get in touch.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
                Whether you’re a player, a brand or a club, there’s a direct
                way to reach us.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <article className="reveal flex flex-col rounded-3xl border border-line bg-white p-6 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <Users size={24} />
                </span>
                <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
                  Players
                </h3>
                <p className="mt-2 flex-1 text-[0.96rem] leading-relaxed text-muted">
                  Questions about upcoming events, paddle testing or locations?
                  Send us a message and we’ll help.
                </p>
                <a
                  href="#player-enquiry"
                  className="mt-5 inline-flex items-center gap-1.5 font-display text-base font-700 uppercase tracking-[0.08em] text-brand transition-colors hover:text-brand-dark"
                >
                  Ask a question
                  <ArrowRight size={16} />
                </a>
              </article>

              <article className="reveal flex flex-col rounded-3xl border border-line bg-white p-6 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <Megaphone size={24} />
                </span>
                <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
                  Brands
                </h3>
                <p className="mt-2 flex-1 text-[0.96rem] leading-relaxed text-muted">
                  Interested in joining the tour and showcasing your paddles to
                  real players?
                </p>
                <a
                  href="#brand-enquiry"
                  className="mt-5 inline-flex items-center gap-1.5 font-display text-base font-700 uppercase tracking-[0.08em] text-brand transition-colors hover:text-brand-dark"
                >
                  Brand enquiry
                  <ArrowRight size={16} />
                </a>
              </article>

              <article className="reveal flex flex-col rounded-3xl border border-line bg-white p-6 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <Building2 size={24} />
                </span>
                <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
                  Clubs &amp; organizers
                </h3>
                <p className="mt-2 flex-1 text-[0.96rem] leading-relaxed text-muted">
                  Want to host a demo event at your club, tournament or venue?
                </p>
                <a
                  href="#club-enquiry"
                  className="mt-5 inline-flex items-center gap-1.5 font-display text-base font-700 uppercase tracking-[0.08em] text-brand transition-colors hover:text-brand-dark"
                >
                  Host a demo
                  <ArrowRight size={16} />
                </a>
              </article>
            </div>

            {/* PLAYER ENQUIRY */}
            <div
              id="player-enquiry"
              className="mt-16 grid scroll-mt-28 gap-8 lg:grid-cols-12 lg:items-start"
            >
              <div className="reveal lg:col-span-5">
                <span className="eyebrow">Player questions</span>
                <h2 className="display-section mt-4 text-3xl text-navy sm:text-4xl">
                  Need a hand?
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Ask us anything about upcoming demo events, paddle testing or
                  how the tour works. We’ll get back to you as soon as we can.
                </p>
                <div className="mt-7 rounded-3xl border border-line bg-white p-6 shadow-soft">
                  <p className="font-display text-xl font-700 uppercase text-navy">
                    Free for every player
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    No booking needed to test paddles at our events — just show
                    up and play.
                  </p>
                </div>
              </div>
              <div className="reveal lg:col-span-7">
                <EnquiryForm type="player" />
              </div>
            </div>

            {/* WHATSAPP */}
            <div className="reveal mt-16 overflow-hidden rounded-[2rem] bg-navy px-6 py-10 text-white sm:px-10">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-sky">
                    Quick question?
                  </p>
                  <h3 className="display-section mt-2 text-3xl sm:text-4xl">
                    Contact us on WhatsApp.
                  </h3>
                  <p className="mt-2 text-sm text-white/70">
                    The fastest way to reach the tour.
                  </p>
                </div>
                <WhatsAppButton
                  href={whatsappUrl}
                  label="Contact us on WhatsApp"
                  className="btn btn-white"
                />
              </div>
            </div>

            {/* INSTAGRAM */}
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal group flex min-w-0 items-center gap-5 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045)] text-white">
                  <InstagramIcon size={26} />
                </span>
                <span className="min-w-0 overflow-hidden">
                  <span className="block font-display text-xs font-700 uppercase tracking-[0.16em] text-muted">
                    Personal player profile
                  </span>
                  <span className="mt-1 block truncate font-display text-2xl font-800 text-navy transition-colors group-hover:text-brand">
                    @yohan-dubas
                  </span>
                </span>
              </a>
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal group flex min-w-0 items-center gap-5 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
                  <InstagramIcon size={26} />
                </span>
                <span className="min-w-0 overflow-hidden">
                  <span className="block font-display text-xs font-700 uppercase tracking-[0.16em] text-muted">
                    Tour profile
                  </span>
                  <span className="mt-1 block truncate font-display text-2xl font-800 text-navy transition-colors group-hover:text-brand">
                    @european_pickleball_demo_tour
                  </span>
                </span>
              </a>
            </div>

            {contactEmailConfigured && (
              <div className="reveal mt-8 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
                <Mail size={16} className="text-brand" />
                Or email us at{" "}
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-600 text-brand underline underline-offset-2"
                >
                  {settings.contactEmail}
                </a>
              </div>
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
          className="fixed bottom-5 right-5 z-40 inline-flex h-13 w-13 items-center justify-center rounded-full bg-brand text-white shadow-[0_16px_36px_-12px_rgba(11,85,232,0.9)] transition-transform hover:scale-105"
          style={{ width: "3.25rem", height: "3.25rem" }}
        >
          <MessageCircle size={24} />
        </a>
      )}
    </>
  );
}
