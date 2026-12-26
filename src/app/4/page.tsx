import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { CursorLayer, LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 04 — Ace/04", robots: { index: false, follow: false } };

export default async function LabFour() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="min-h-screen overflow-hidden bg-[#f8f8f5] font-sans text-[#0a0a0a] selection:bg-[#ff4d00] selection:text-white">
        <ScrollProgress barClass="bg-[#ff4d00]" />
        <CursorLayer mode="cross" />

        <header className="fixed inset-x-0 top-0 z-50 border-b-2 border-[#0a0a0a] bg-[#f8f8f5]/95 backdrop-blur">
          <div className="mx-auto grid h-16 w-full max-w-[1380px] grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden justify-center gap-6 font-display text-[0.68rem] font-700 uppercase tracking-[0.18em] md:flex">
              <a href="#concept" className="hover:text-[#1f3cff]">01 / {concept.eyebrow}</a>
              <a href="#players" className="hover:text-[#1f3cff]">02 / {nav.players}</a>
              <a href="#brands" className="hover:text-[#1f3cff]">03 / {nav.brands}</a>
              <a href="#schedule" className="hover:text-[#1f3cff]">04 / {nav.schedule}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-2 border-2 border-[#0a0a0a] bg-[#0a0a0a] px-4 py-2 font-display text-[0.68rem] font-800 uppercase tracking-[0.12em] text-white transition-colors hover:border-[#1f3cff] hover:bg-[#1f3cff]">
              {nav.findEvent} <ArrowRight size={13} />
            </a>
          </div>
        </header>

        <main>
          {/* HERO */}
          <section id="home" className="border-b-2 border-[#0a0a0a] pt-16">
            <div className="mx-auto flex w-full max-w-[1380px] items-stretch px-4 sm:px-6">
              <div className="hidden w-10 shrink-0 items-center justify-center border-x border-[#0a0a0a]/20 lg:flex">
                <p className="rotate-180 font-display text-[0.6rem] font-700 uppercase tracking-[0.34em] [writing-mode:vertical-rl]">Pickleball Demo Tour — Worldwide — 2027</p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="grid grid-cols-2 border-b border-[#0a0a0a]/20 py-3 font-display text-[0.62rem] font-700 uppercase tracking-[0.2em] sm:grid-cols-4">
                  <span>Vol. 04 / Ace</span><span className="hidden sm:block">On-court product testing</span><span className="text-right sm:text-left">{hero.freeForPlayers}</span><span className="text-right text-[#1f3cff]">Scroll ↓</span>
                </div>
                <div className="grid gap-0 lg:grid-cols-12">
                  <div className="border-[#0a0a0a]/20 py-10 lg:col-span-8 lg:border-r lg:pr-8">
                    <RegionHeadline template={hero.template} regions={data.regions} className="block font-display text-[clamp(3.1rem,7.4vw,7.2rem)] font-800 uppercase leading-[0.8] tracking-[-0.025em]" regionClassName="text-[#1f3cff]" />
                    <div className="mt-8 grid gap-6 border-t-2 border-[#0a0a0a] pt-5 sm:grid-cols-12">
                      <p className="max-w-md text-base leading-relaxed text-[#0a0a0a]/65 sm:col-span-7">{hero.subtitle}</p>
                      <div className="flex flex-wrap content-start gap-2 sm:col-span-5 sm:justify-end">
                        <a href="#schedule" className="inline-flex items-center gap-2 bg-[#ff4d00] px-4 py-3 font-display text-xs font-800 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#0a0a0a]">{hero.ctaEvent} <ArrowRight size={14} /></a>
                        <a href="#contact-brands" className="inline-flex items-center gap-2 border-2 border-[#0a0a0a] px-4 py-3 font-display text-xs font-800 uppercase tracking-[0.1em] transition-colors hover:bg-[#1f3cff] hover:text-white">{hero.ctaBrands} <ArrowUpRight size={14} /></a>
                      </div>
                    </div>
                  </div>
                  <div className="relative border-t-2 border-[#0a0a0a] py-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-10">
                    <div className="relative aspect-[4/5] overflow-hidden border-2 border-[#0a0a0a] bg-[#1f3cff]">
                      <Image src="/images/hero-home.webp" alt="Pickleball paddle and ball on court" fill priority sizes="(max-width: 1024px) 100vw, 35vw" className="object-cover" />
                      <div className="absolute left-0 top-0 bg-[#f8f8f5] px-3 py-1.5 font-display text-[0.62rem] font-800 uppercase tracking-[0.14em]">01 — Test. Compare. Play.</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between font-display text-[0.65rem] font-700 uppercase tracking-[0.16em]"><span>Worldwide tour</span><span className="text-[#ff4d00]">Est. Jan 2027</span></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* TICKER */}
          <div className="lab-marquee-wrap overflow-hidden border-b-2 border-[#0a0a0a] bg-[#0a0a0a] py-3 text-white">
            <div className="lab-marquee-track flex w-max gap-8 font-display text-sm font-800 uppercase tracking-[0.18em]">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-8 pr-8" aria-hidden={copy === 1 ? "true" : undefined}>
                  {[hero.test, hero.power, hero.pop, hero.spin, hero.control, hero.freeForPlayers].map((word) => <span key={`${copy}-${word}`} className="flex items-center gap-8 whitespace-nowrap">{word} <span className="text-[#ff4d00]">/</span></span>)}
                </div>
              ))}
            </div>
          </div>

          {/* CONCEPT */}
          <section id="concept" className="border-b-2 border-[#0a0a0a] py-16 sm:py-24">
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <Reveal><div className="grid gap-5 border-b-2 border-[#0a0a0a] pb-6 lg:grid-cols-12 lg:items-end"><div className="lg:col-span-8"><p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1f3cff]">01 / {concept.eyebrow}</p><h2 className="mt-2 max-w-4xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{concept.title}</h2></div><p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-[#0a0a0a]/50 lg:col-span-4 lg:text-right">{concept.swipe}</p></div></Reveal>
              <Reveal delay={80}><LabSteps variant="grid" steps={steps} /></Reveal>
            </div>
          </section>

          {/* PLAYERS */}
          <section id="players" className="border-b-2 border-[#0a0a0a] py-16 sm:py-24">
            <div className="mx-auto grid w-full max-w-[1380px] gap-0 px-4 sm:px-6 lg:grid-cols-12">
              <Reveal className="lg:col-span-5 lg:border-r-2 lg:border-[#0a0a0a] lg:pr-8">
                <div className="relative aspect-[4/3] overflow-hidden border-2 border-[#0a0a0a] bg-[#ff4d00] lg:aspect-[4/4.5]">
                  <Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing pickleball paddles" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
                  <span className="absolute bottom-0 left-0 bg-[#0a0a0a] px-4 py-2 font-display text-xs font-700 uppercase tracking-[0.18em] text-white">02 / {players.eyebrow}</span>
                </div>
              </Reveal>
              <Reveal className="pt-8 lg:col-span-7 lg:pl-8 lg:pt-0" delay={100}>
                <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1f3cff]">{players.eyebrow}</p>
                <h2 className="mt-3 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{players.title}</h2>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#0a0a0a]/65">{players.text}</p>
                <div className="mt-8 border-t-2 border-[#0a0a0a]">
                  {players.benefits.map((benefit, index) => (
                    <div key={benefit} className="grid grid-cols-[3rem_1fr] items-baseline gap-3 border-b border-[#0a0a0a]/25 py-3 text-sm font-600"><span className="font-display text-xs font-700 text-[#ff4d00]">0{index + 1}</span>{benefit}</div>
                  ))}
                </div>
                <a href="#schedule" className="mt-7 inline-flex items-center gap-2 border-2 border-[#0a0a0a] bg-[#0a0a0a] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#1f3cff]">{players.cta} <ArrowRight size={15} /></a>
              </Reveal>
            </div>
          </section>

          {/* BRANDS */}
          <section id="brands" className="border-b-2 border-[#0a0a0a] py-16 sm:py-24">
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <Reveal><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1f3cff]">03 / {brands.eyebrow}</p><h2 className="mt-2 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{brands.title}</h2></div><div className="flex flex-wrap gap-2"><Link href="/en/brands" className="inline-flex items-center gap-1.5 border-2 border-[#0a0a0a] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.1em] transition-colors hover:bg-[#1f3cff] hover:text-white">{brands.browse} <ArrowUpRight size={14} /></Link><a href="#contact-brands" className="border-2 border-[#0a0a0a] bg-[#ff4d00] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.1em] text-white">{brands.yourBrand}</a></div></div></Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="table" emptyText={brands.empty} /></Reveal>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#0a0a0a] pt-3"><span className="font-display text-xs font-700 uppercase tracking-[0.18em]">{brands.tourTitle}</span><p className="max-w-xl text-xs leading-relaxed text-[#0a0a0a]/50">{brands.disclaimer}</p></div>
            </div>
          </section>

          {/* SCHEDULE */}
          <section id="schedule" className="border-b-2 border-[#0a0a0a] py-16 sm:py-24">
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <Reveal><LabSchedule variant="table" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal>
            </div>
          </section>

          {/* FOR BRANDS */}
          <section id="for-brands" className="border-b-2 border-[#0a0a0a] bg-[#1f3cff] py-16 text-white sm:py-24">
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <div className="grid gap-10 lg:grid-cols-12">
                <Reveal className="lg:col-span-7">
                  <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#ff4d00]">{brandSection.eyebrow}</p>
                  <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.86] sm:text-6xl">{brandSection.title}</h2>
                  <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/75">{brandSection.text}</p>
                  <a href="#contact-brands" className="mt-8 inline-flex items-center gap-2 bg-[#ff4d00] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] text-white transition-colors hover:bg-white hover:text-[#0a0a0a]">{brandSection.cta} <ArrowRight size={15} /></a>
                </Reveal>
                <Reveal className="lg:col-span-5" delay={100}>
                  <div className="border-2 border-white bg-white p-6 text-[#0a0a0a]">
                    <p className="font-display text-3xl font-800 uppercase leading-[0.9] sm:text-4xl">{brandSection.cardTitle1}<br />{brandSection.cardTitle2}</p>
                    <p className="mt-3 text-sm leading-relaxed text-[#0a0a0a]/65">{brandSection.cardText}</p>
                  </div>
                </Reveal>
              </div>
              <div className="mt-10 grid gap-0 border-2 border-white sm:grid-cols-2 lg:grid-cols-4">
                {brandSection.services.map((service, index) => (
                  <div key={service} className={`p-5 ${index < brandSection.services.length - 1 ? "border-b-2 border-white lg:border-b-0 lg:border-r-2" : ""} ${index === 1 ? "sm:border-r-0 lg:border-r-2" : ""}`}><span className="font-display text-4xl font-800 text-[#ff4d00]">0{index + 1}</span><p className="mt-2 font-display text-lg font-700 uppercase leading-tight">{service}</p></div>
                ))}
              </div>
            </div>
          </section>

          {/* CLUBS */}
          <section id="for-clubs" className="relative overflow-hidden border-b-2 border-[#0a0a0a] bg-[#0a0a0a] py-16 text-white sm:py-24">
            <Image src="/images/pickleball-club-court.webp" alt="Pickleball club court" fill sizes="100vw" className="object-cover opacity-25" />
            <div className="relative mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <Reveal className="lg:col-span-8">
                  <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#ff4d00]">{clubs.eyebrow}</p>
                  <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.86] sm:text-6xl">{clubs.title}</h2>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">{clubs.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2.5">{clubs.items.map((item) => <li key={item} className="border border-white/30 px-3 py-1.5 text-sm font-600">{item}</li>)}</ul>
                </Reveal>
                <Reveal className="lg:col-span-4 lg:text-right" delay={100}><a href="#contact-clubs" className="inline-flex items-center gap-2 bg-[#ff4d00] px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-white transition-colors hover:bg-white hover:text-[#0a0a0a]">{clubs.cta} <ArrowDownRight size={15} /></a></Reveal>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="border-b-2 border-[#0a0a0a] py-16 sm:py-24">
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6">
              <LabFaq variant="rows" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} />
            </div>
          </section>

          {/* CONTACT */}
          <section id="contact" className="py-16 sm:py-24">
            <span id="contact-players" className="block" aria-hidden="true" />
            <span id="contact-brands" className="block" aria-hidden="true" />
            <span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto grid w-full max-w-[1380px] gap-8 px-4 sm:px-6 lg:grid-cols-12">
              <Reveal className="lg:col-span-4"><p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1f3cff]">{contact.eyebrow}</p><h2 className="mt-3 font-display text-4xl font-800 uppercase leading-[0.86] sm:text-6xl">{contact.title}</h2><p className="mt-4 max-w-xs text-sm leading-relaxed text-[#0a0a0a]/60">{contact.title}</p></Reveal>
              <Reveal className="lg:col-span-8" delay={100}><div className="border-2 border-[#0a0a0a] p-4 sm:p-6"><ContactForms /></div></Reveal>
            </div>
          </section>
        </main>
        <LabFooter data={data} variant="table" />
      </div>
    </I18nProvider>
  );
}
