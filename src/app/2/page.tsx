import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress, Spotlight } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 02 — Night Court", robots: { index: false, follow: false } };

export default async function LabTwo() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="min-h-screen overflow-hidden bg-[#050d18] font-sans text-white selection:bg-[#d6ff3f] selection:text-[#06120f]">
        <ScrollProgress barClass="bg-[#d6ff3f]" />
        <Spotlight />
        <header className="fixed inset-x-0 top-0 z-50 border-b border-white/8 bg-[#050d18]/70 backdrop-blur-xl">
          <div className="mx-auto flex h-20 w-full max-w-[1320px] items-center justify-between px-5 sm:px-8">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo variant="light" alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden items-center gap-8 text-sm font-500 text-white/50 md:flex">
              <a href="#concept" className="transition-colors hover:text-white">{concept.eyebrow}</a>
              <a href="#players" className="transition-colors hover:text-white">{nav.players}</a>
              <a href="#brands" className="transition-colors hover:text-white">{nav.brands}</a>
              <a href="#schedule" className="transition-colors hover:text-white">{nav.schedule}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-[#06120f] transition-colors hover:bg-[#d6ff3f]">
              {nav.findEvent} <ArrowRight size={14} />
            </a>
          </div>
        </header>

        <main>
          <section id="home" className="relative flex min-h-[100svh] items-end overflow-hidden pb-16 pt-36">
            <Image src="/images/pickleball-court.webp" alt="Pickleball court" fill priority sizes="100vw" className="object-cover object-center opacity-35" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_28%,rgba(214,255,63,0.14),transparent_45%),linear-gradient(180deg,rgba(5,13,24,0.35),rgba(5,13,24,0.86)_62%,#050d18)]" />
            <div className="lab-court-grid-dark lab-scan-line pointer-events-none absolute inset-0" />
            <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-[0.65rem] font-700 uppercase tracking-[0.18em] text-white/65">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d6ff3f]" /> {hero.freeForPlayers}
                </p>
              </Reveal>
              <Reveal delay={60}>
                <RegionHeadline template={hero.template} regions={data.regions} className="mt-7 block max-w-6xl font-display text-[clamp(3.4rem,8.4vw,8.2rem)] font-800 uppercase leading-[0.82] tracking-[-0.025em]" regionClassName="text-[#d6ff3f]" />
              </Reveal>
              <div className="mt-10 grid gap-8 border-t border-white/12 pt-7 lg:grid-cols-12 lg:items-end">
                <Reveal className="lg:col-span-6" delay={120}><p className="max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">{hero.subtitle}</p></Reveal>
                <Reveal className="flex flex-wrap gap-3 lg:col-span-6 lg:justify-end" delay={180}>
                  <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-6 py-3.5 text-xs font-700 uppercase tracking-[0.12em] text-[#06120f] transition-shadow hover:shadow-[0_0_34px_-8px_rgba(214,255,63,0.7)]">{hero.ctaEvent} <ArrowRight size={15} /></a>
                  <a href="#contact-brands" className="inline-flex items-center gap-2 rounded-full border border-white/18 px-6 py-3.5 text-xs font-700 uppercase tracking-[0.12em] text-white transition-colors hover:border-[#d6ff3f] hover:text-[#d6ff3f]">{hero.ctaBrands} <ArrowUpRight size={15} /></a>
                </Reveal>
              </div>
            </div>
          </section>

          <section id="concept" className="border-t border-white/8 py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{concept.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{concept.title}</h2></Reveal>
              <Reveal delay={80}><LabSteps variant="cinema" steps={steps} /></Reveal>
            </div>
          </section>

          <section id="players" className="border-y border-white/8 bg-[#081523] py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1320px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-white/10"><Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing pickleball paddles" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover opacity-90" /><div className="absolute inset-0 bg-gradient-to-t from-[#050d18]/70 via-transparent to-transparent" /></div>
              </Reveal>
              <Reveal className="lg:col-span-7" delay={100}>
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{players.eyebrow}</p>
                <h2 className="mt-4 max-w-xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{players.title}</h2>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-white/55">{players.text}</p>
                <div className="mt-9 grid gap-x-8 gap-y-3 sm:grid-cols-2">{players.benefits.map((benefit, index) => <p key={benefit} className="flex gap-3 border-t border-white/10 pt-3 text-sm font-500 text-white/75"><span className="font-display text-xs font-700 text-[#d6ff3f]">0{index + 1}</span>{benefit}</p>)}</div>
                <a href="#schedule" className="mt-9 inline-flex items-center gap-2 text-sm font-700 uppercase tracking-[0.1em] text-[#d6ff3f]">{players.cta} <ArrowRight size={15} /></a>
              </Reveal>
            </div>
          </section>

          <section id="brands" className="py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal><div className="flex flex-wrap items-end justify-between gap-6"><div><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{brands.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{brands.title}</h2></div><div className="flex flex-wrap gap-3"><Link href="/en/brands" className="inline-flex items-center gap-1.5 rounded-full border border-white/18 px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:border-[#d6ff3f] hover:text-[#d6ff3f]">{brands.browse} <ArrowUpRight size={14} /></Link><a href="#contact-brands" className="rounded-full bg-[#d6ff3f] px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-[#06120f]">{brands.yourBrand}</a></div></div></Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="cinema" emptyText={brands.empty} /></Reveal>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5"><span className="font-display text-[0.68rem] font-700 uppercase tracking-[0.18em] text-white/50">{brands.tourTitle}</span><p className="max-w-xl text-xs leading-relaxed text-white/35">{brands.disclaimer}</p></div>
            </div>
          </section>

          <section id="schedule" className="border-t border-white/8 bg-[#081523] py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8"><Reveal><LabSchedule variant="cinema" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal></div>
          </section>

          <section id="for-brands" className="border-y border-white/8 py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1320px] gap-14 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7"><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{brandSection.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.92] sm:text-6xl">{brandSection.title}</h2><p className="mt-6 max-w-2xl text-base leading-relaxed text-white/55">{brandSection.text}</p><a href="#contact-brands" className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#d6ff3f] px-6 py-3.5 text-xs font-700 uppercase tracking-[0.12em] text-[#06120f]">{brandSection.cta} <ArrowRight size={15} /></a></Reveal>
              <Reveal className="lg:col-span-5" delay={100}><div className="flex h-full flex-col justify-between rounded-[2rem] border border-white/10 bg-white/[0.035] p-8 sm:p-10"><div><p className="font-display text-3xl font-700 uppercase leading-[0.94]">{brandSection.cardTitle1}<br /><span className="text-[#d6ff3f]">{brandSection.cardTitle2}</span></p><p className="mt-4 text-sm leading-relaxed text-white/55">{brandSection.cardText}</p></div><div className="mt-10 space-y-2">{brandSection.services.map((service) => <p key={service} className="flex items-center gap-3 border-t border-white/10 pt-2.5 text-sm text-white/70"><span className="h-1 w-1 rounded-full bg-[#d6ff3f]" />{service}</p>)}</div></div></Reveal>
            </div>
          </section>

          <section id="for-clubs" className="relative overflow-hidden py-24 sm:py-32">
            <Image src="/images/pickleball-club-court.webp" alt="Pickleball club court" fill sizes="100vw" className="object-cover opacity-20" /><div className="absolute inset-0 bg-gradient-to-r from-[#050d18] via-[#050d18]/85 to-[#050d18]/40" />
            <div className="relative mx-auto grid w-full max-w-[1320px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12"><Reveal className="lg:col-span-8"><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{clubs.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.92] sm:text-6xl">{clubs.title}</h2><p className="mt-5 max-w-2xl text-base leading-relaxed text-white/60">{clubs.text}</p><div className="mt-6 flex flex-wrap gap-x-7 gap-y-2">{clubs.items.map((item) => <span key={item} className="flex items-center gap-2 text-sm font-500 text-white/75"><span className="h-1 w-1 rounded-full bg-[#d6ff3f]" />{item}</span>)}</div></Reveal><Reveal className="lg:col-span-4 lg:text-right" delay={100}><a href="#contact-clubs" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-xs font-700 uppercase tracking-[0.12em] text-white hover:border-[#d6ff3f] hover:text-[#d6ff3f]">{clubs.cta} <ArrowRight size={15} /></a></Reveal></div>
          </section>

          <section className="border-t border-white/8 py-24 sm:py-36"><div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8"><LabFaq variant="cinema" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} /></div></section>

          <section id="contact" className="rounded-t-[2.5rem] bg-[#f4f7fb] py-24 text-[#0a1a2f] sm:py-36">
            <span id="contact-players" className="block" aria-hidden="true" /><span id="contact-brands" className="block" aria-hidden="true" /><span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8"><Reveal><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{contact.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.95] sm:text-6xl">{contact.title}</h2></Reveal><Reveal delay={80}><div className="mt-10"><ContactForms /></div></Reveal></div>
          </section>
        </main>
        <LabFooter data={data} variant="cinema" />
      </div>
    </I18nProvider>
  );
}
