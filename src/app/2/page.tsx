import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play, Sparkles } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { CursorLayer, LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 02 — Night Court", robots: { index: false, follow: false } };

export default async function LabTwo() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="lab-grain min-h-screen overflow-hidden bg-[#050b14] font-sans text-[#f4f7ff] selection:bg-[#d6ff3f] selection:text-[#07110f]">
        <ScrollProgress barClass="bg-[#d6ff3f]" />
        <CursorLayer mode="spotlight" />

        <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#050b14]/75 backdrop-blur-xl">
          <div className="mx-auto flex h-20 w-full max-w-[1360px] items-center justify-between px-5 sm:px-8">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo variant="light" alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden items-center gap-8 font-display text-xs font-700 uppercase tracking-[0.18em] text-white/60 md:flex">
              <a href="#concept" className="transition-colors hover:text-[#d6ff3f]">{concept.eyebrow}</a>
              <a href="#players" className="transition-colors hover:text-[#d6ff3f]">{nav.players}</a>
              <a href="#brands" className="transition-colors hover:text-[#d6ff3f]">{nav.brands}</a>
              <a href="#schedule" className="transition-colors hover:text-[#d6ff3f]">{nav.schedule}</a>
            </nav>
            <a href="#schedule" className="group inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-5 py-2.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#07110f] transition-shadow hover:shadow-[0_0_35px_-6px_rgba(214,255,63,0.7)]">
              {nav.findEvent} <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </header>

        <main>
          {/* HERO */}
          <section id="home" className="relative flex min-h-[100svh] items-end overflow-hidden pb-12 pt-32">
            <Image src="/images/pickleball-court.webp" alt="Pickleball court" fill priority sizes="100vw" className="object-cover object-center opacity-55" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_35%,rgba(214,255,63,0.18),transparent_42%),linear-gradient(180deg,rgba(5,11,20,0.25)_0%,rgba(5,11,20,0.72)_55%,#050b14_100%)]" />
            <div className="lab-court-lines pointer-events-none absolute inset-0 opacity-40" />
            <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-center gap-3 font-display text-[0.68rem] font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#d6ff3f]/35 bg-[#d6ff3f]/10 px-3 py-1"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d6ff3f]" /> Now booking 2027</span>
                  <span className="text-white/45">Pickleball Demo Tour</span>
                </div>
              </Reveal>
              <Reveal delay={80}>
                <RegionHeadline
                  template={hero.template}
                  regions={data.regions}
                  className="mt-5 block max-w-6xl font-display text-[clamp(3.5rem,8.8vw,8.7rem)] font-800 uppercase leading-[0.8] tracking-[-0.018em] text-white"
                  regionClassName="text-[#d6ff3f] [text-shadow:0_0_40px_rgba(214,255,63,0.32)]"
                />
              </Reveal>
              <div className="mt-8 grid gap-6 border-t border-white/15 pt-6 lg:grid-cols-12 lg:items-end">
                <Reveal className="lg:col-span-6" delay={140}>
                  <p className="max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{hero.subtitle}</p>
                </Reveal>
                <Reveal className="flex flex-wrap gap-3 lg:col-span-6 lg:justify-end" delay={200}>
                  <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.14em] text-[#07110f] transition-shadow hover:shadow-[0_0_38px_-5px_rgba(214,255,63,0.75)]">{hero.ctaEvent} <ArrowRight size={15} /></a>
                  <a href="#contact-brands" className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.14em] text-white backdrop-blur transition-colors hover:border-[#d6ff3f] hover:text-[#d6ff3f]">{hero.ctaBrands} <ArrowUpRight size={15} /></a>
                </Reveal>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[hero.freeForPlayers, "6 continents · one tour", "Jan 2027 — launch"].map((item, index) => (
                  <Reveal key={item} delay={240 + index * 60}>
                    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-600 text-white/80 backdrop-blur">
                      <Sparkles size={15} className="shrink-0 text-[#d6ff3f]" /> {item}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <div className="absolute bottom-8 right-6 hidden rotate-90 font-display text-[0.62rem] font-700 uppercase tracking-[0.32em] text-white/35 xl:block">Scroll to explore ↓</div>
          </section>

          {/* TICKER */}
          <div className="lab-marquee-wrap overflow-hidden border-y border-[#d6ff3f]/25 bg-[#d6ff3f] py-3 text-[#07110f]">
            <div className="lab-marquee-track-fast flex w-max gap-8 font-display text-sm font-800 uppercase tracking-[0.18em]">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-8 pr-8" aria-hidden={copy === 1 ? "true" : undefined}>
                  {[hero.test, hero.power, hero.pop, hero.spin, hero.control, styles()].map((word) => (
                    <span key={`${copy}-${word}`} className="flex items-center gap-8 whitespace-nowrap"><span>{word}</span><span>●</span></span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* HOW IT WORKS */}
          <section id="concept" className="relative py-20 sm:py-28">
            <div className="lab-dot-grid-light pointer-events-none absolute inset-0 opacity-30" />
            <div className="relative mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">{concept.eyebrow}</p>
                    <h2 className="mt-2 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.9] text-white sm:text-6xl">{concept.title}</h2>
                  </div>
                  <p className="flex items-center gap-2 text-xs font-600 uppercase tracking-[0.12em] text-white/40"><Play size={13} className="text-[#d6ff3f]" /> {concept.swipe}</p>
                </div>
              </Reveal>
              <Reveal delay={100}><LabSteps variant="neon" steps={steps} /></Reveal>
            </div>
          </section>

          {/* PLAYERS */}
          <section id="players" className="border-y border-white/10 bg-[#071221] py-20 sm:py-28">
            <div className="mx-auto grid w-full max-w-[1360px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-[2rem] border border-[#d6ff3f]/30 bg-[#0b1728] p-2">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem]">
                    <Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing pickleball paddles" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050b14] via-transparent to-transparent" />
                    <div className="absolute bottom-5 left-5 rounded-full border border-[#d6ff3f]/40 bg-[#07110f]/70 px-4 py-1.5 font-display text-xs font-700 uppercase tracking-[0.16em] text-[#d6ff3f] backdrop-blur">02 — For players</div>
                  </div>
                  <div className="pointer-events-none absolute -inset-1 rounded-[2.2rem] border border-[#d6ff3f]/15" />
                </div>
              </Reveal>
              <Reveal className="lg:col-span-7" delay={120}>
                <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">{players.eyebrow}</p>
                <h2 className="mt-3 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.9] text-white sm:text-6xl">{players.title}</h2>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-white/60">{players.text}</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {players.benefits.map((benefit, index) => (
                    <div key={benefit} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition-colors hover:border-[#d6ff3f]/40 hover:bg-white/[0.06]">
                      <span className="font-display text-xs font-800 text-[#d6ff3f]">0{index + 1}</span>
                      <p className="mt-1 text-sm font-600 leading-snug text-white/85">{benefit}</p>
                    </div>
                  ))}
                </div>
                <a href="#schedule" className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#d6ff3f] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.14em] text-[#d6ff3f] transition-colors hover:bg-[#d6ff3f] hover:text-[#07110f]">{players.cta} <ArrowRight size={15} /></a>
              </Reveal>
            </div>
          </section>

          {/* BRANDS */}
          <section id="brands" className="relative py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">{brands.eyebrow}</p>
                    <h2 className="mt-2 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.9] text-white sm:text-6xl">{brands.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link href="/en/brands" className="rounded-full border border-white/20 px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-white transition-colors hover:border-[#d6ff3f] hover:text-[#d6ff3f]">{brands.browse}</Link>
                    <a href="#contact-brands" className="rounded-full bg-[#d6ff3f] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#07110f]">{brands.yourBrand}</a>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="neon" emptyText={brands.empty} /></Reveal>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <p className="font-display text-xs font-700 uppercase tracking-[0.18em] text-[#d6ff3f]">{brands.tourTitle}</p>
                <p className="max-w-xl text-xs leading-relaxed text-white/35">{brands.disclaimer}</p>
              </div>
            </div>
          </section>

          {/* SCHEDULE */}
          <section id="schedule" className="border-y border-white/10 bg-[#071221] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal><LabSchedule variant="neon" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal>
            </div>
          </section>

          {/* FOR BRANDS */}
          <section id="for-brands" className="relative overflow-hidden py-20 sm:py-28">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(40,95,191,0.45),transparent_55%),radial-gradient(ellipse_at_85%_75%,rgba(214,255,63,0.14),transparent_45%)]" />
            <div className="relative mx-auto grid w-full max-w-[1360px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7">
                <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">{brandSection.eyebrow}</p>
                <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] text-white sm:text-6xl">{brandSection.title}</h2>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/60">{brandSection.text}</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {brandSection.services.map((service, index) => (
                    <div key={service} className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-600 text-white/85 backdrop-blur"><span className="font-display text-sm font-800 text-[#d6ff3f]">0{index + 1}</span>{service}</div>
                  ))}
                </div>
                <a href="#contact-brands" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.14em] text-[#07110f]">{brandSection.cta} <ArrowRight size={15} /></a>
              </Reveal>
              <Reveal className="lg:col-span-5" delay={100}>
                <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#050b14]/70 p-7 backdrop-blur-xl">
                  <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#d6ff3f]/15 blur-3xl" />
                  <p className="relative font-display text-4xl font-800 uppercase leading-[0.9] text-white">{brandSection.cardTitle1}<br /><span className="text-[#d6ff3f]">{brandSection.cardTitle2}</span></p>
                  <p className="relative mt-4 text-sm leading-relaxed text-white/60">{brandSection.cardText}</p>
                  <div className="relative mt-8 flex justify-end"><span className="font-display text-8xl font-800 leading-none text-white/10">02</span></div>
                </div>
              </Reveal>
            </div>
          </section>

          {/* CLUBS */}
          <section id="for-clubs" className="relative overflow-hidden border-y border-white/10 py-20 sm:py-24">
            <Image src="/images/pickleball-club-court.webp" alt="Pickleball club court" fill sizes="100vw" className="object-cover opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050b14] via-[#050b14]/85 to-[#050b14]/45" />
            <div className="relative mx-auto grid w-full max-w-[1360px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-8">
                <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#d6ff3f]">{clubs.eyebrow}</p>
                <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] text-white sm:text-6xl">{clubs.title}</h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/65">{clubs.text}</p>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {clubs.items.map((item) => <li key={item} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-600 text-white/85">{item}</li>)}
                </ul>
              </Reveal>
              <Reveal className="lg:col-span-4 lg:text-right" delay={100}>
                <a href="#contact-clubs" className="inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.14em] text-[#07110f]">{clubs.cta} <ArrowRight size={15} /></a>
              </Reveal>
            </div>
          </section>

          {/* FAQ */}
          <section className="bg-[#050b14] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <LabFaq variant="dark" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} />
            </div>
          </section>

          {/* CONTACT */}
          <section id="contact" className="rounded-t-[2.5rem] bg-[#eef2f7] py-20 text-[#07110f] sm:py-28">
            <span id="contact-players" className="block" aria-hidden="true" />
            <span id="contact-brands" className="block" aria-hidden="true" />
            <span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal><div className="mb-8 max-w-2xl"><p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#285fbf]">{contact.eyebrow}</p><h2 className="mt-2 font-display text-4xl font-800 uppercase leading-[0.9] sm:text-6xl">{contact.title}</h2></div></Reveal>
              <Reveal delay={80}><ContactForms /></Reveal>
            </div>
          </section>
        </main>
        <LabFooter data={data} variant="neon" />
      </div>
    </I18nProvider>
  );
}

function styles() {
  return "Free for players";
}
