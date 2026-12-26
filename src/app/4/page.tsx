import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 04 — Precision / Apex", robots: { index: false, follow: false } };

export default async function LabFour() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="min-h-screen overflow-hidden bg-[#fafafa] font-sans text-[#0a0a0a] selection:bg-[#1f3cff] selection:text-white">
        <ScrollProgress barClass="bg-[#1f3cff]" />
        <header className="fixed inset-x-0 top-0 z-50 border-b border-[#0a0a0a]/10 bg-[#fafafa]/90 backdrop-blur-xl">
          <div className="mx-auto grid h-20 w-full max-w-[1360px] grid-cols-[auto_1fr_auto] items-center gap-4 px-5 sm:px-8">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden justify-center gap-8 text-sm font-500 text-[#0a0a0a]/50 md:flex">
              <a href="#concept" className="hover:text-[#0a0a0a]">01 / {concept.eyebrow}</a><a href="#players" className="hover:text-[#0a0a0a]">02 / {nav.players}</a><a href="#brands" className="hover:text-[#0a0a0a]">03 / {nav.brands}</a><a href="#schedule" className="hover:text-[#0a0a0a]">04 / {nav.schedule}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-2 border border-[#0a0a0a] bg-[#0a0a0a] px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:border-[#1f3cff] hover:bg-[#1f3cff]">{nav.findEvent} <ArrowRight size={14} /></a>
          </div>
        </header>

        <main>
          <section id="home" className="pt-20">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <div className="grid grid-cols-2 border-b border-[#0a0a0a]/10 py-3 text-[0.65rem] font-600 uppercase tracking-[0.18em] text-[#0a0a0a]/45 sm:grid-cols-4">
                <span>Pickleball Demo Tour</span><span className="hidden sm:block">On-court equipment testing</span><span className="text-right sm:text-left">{hero.freeForPlayers}</span><span className="text-right text-[#1f3cff]">2027 — Worldwide</span>
              </div>
              <div className="grid gap-0 pb-20 pt-10 sm:pb-28 lg:grid-cols-12">
                <div className="border-[#0a0a0a]/10 pb-12 lg:col-span-8 lg:border-r lg:pb-0 lg:pr-12">
                  <Reveal><RegionHeadline template={hero.template} regions={data.regions} className="block font-display text-[clamp(3.1rem,7.4vw,7.1rem)] font-800 uppercase leading-[0.82] tracking-[-0.025em]" regionClassName="text-[#1f3cff]" /></Reveal>
                  <Reveal delay={80}><div className="mt-10 grid gap-8 border-t border-[#0a0a0a]/10 pt-7 sm:grid-cols-12"><p className="max-w-md text-base leading-relaxed text-[#0a0a0a]/55 sm:col-span-7 sm:text-lg">{hero.subtitle}</p><div className="flex flex-wrap content-start gap-3 sm:col-span-5 sm:justify-end"><a href="#schedule" className="inline-flex items-center gap-2 bg-[#1f3cff] px-5 py-3 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#0a0a0a]">{hero.ctaEvent} <ArrowRight size={15} /></a><a href="#contact-brands" className="inline-flex items-center gap-2 border border-[#0a0a0a]/20 px-5 py-3 text-xs font-700 uppercase tracking-[0.1em] transition-colors hover:border-[#0a0a0a]">{hero.ctaBrands} <ArrowUpRight size={15} /></a></div></div></Reveal>
                </div>
                <Reveal className="pt-10 lg:col-span-4 lg:pl-10 lg:pt-0" delay={120}>
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#e9e9e4]"><Image src="/images/hero-home.webp" alt="Pickleball paddle and ball on court" fill priority sizes="(max-width: 1024px) 100vw, 32vw" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/35 via-transparent to-transparent" /><span className="absolute bottom-4 left-4 bg-[#fafafa] px-3 py-1.5 text-[0.6rem] font-700 uppercase tracking-[0.16em]">01 — Test. Compare. Choose.</span></div>
                  <div className="mt-3 flex items-center justify-between text-[0.62rem] font-600 uppercase tracking-[0.16em] text-[#0a0a0a]/45"><span>{hero.test} / {hero.power} / {hero.spin}</span><span className="text-[#1f3cff]">{hero.freeForPlayers}</span></div>
                </Reveal>
              </div>
            </div>
          </section>

          <section id="concept" className="border-y border-[#0a0a0a]/10 py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8"><Reveal><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">01 / {concept.eyebrow}</p><h2 className="mt-4 max-w-4xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{concept.title}</h2></Reveal><Reveal delay={80}><LabSteps variant="swiss" steps={steps} /></Reveal></div>
          </section>

          <section id="players" className="py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1360px] gap-0 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-5 lg:border-r lg:border-[#0a0a0a]/10 lg:pr-12"><div className="relative aspect-[4/3] overflow-hidden bg-[#e9e9e4] lg:aspect-[4/4.6]"><Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing pickleball paddles" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" /></div></Reveal>
              <Reveal className="pt-10 lg:col-span-7 lg:pl-12 lg:pt-0" delay={100}><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">02 / {players.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{players.title}</h2><p className="mt-6 max-w-xl text-base leading-relaxed text-[#0a0a0a]/55">{players.text}</p><div className="mt-9 border-t border-[#0a0a0a]/10">{players.benefits.map((benefit, index) => <p key={benefit} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-[#0a0a0a]/10 py-3.5 text-sm font-500"><span className="text-xs font-700 text-[#1f3cff]">0{index + 1}</span>{benefit}</p>)}</div><a href="#schedule" className="mt-8 inline-flex items-center gap-2 bg-[#0a0a0a] px-5 py-3 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#1f3cff]">{players.cta} <ArrowRight size={15} /></a></Reveal>
            </div>
          </section>

          <section id="brands" className="border-y border-[#0a0a0a]/10 bg-white py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8"><Reveal><div className="flex flex-wrap items-end justify-between gap-6"><div><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">03 / {brands.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.94] sm:text-6xl">{brands.title}</h2></div><div className="flex flex-wrap gap-3"><Link href="/en/brands" className="inline-flex items-center gap-1.5 border border-[#0a0a0a]/20 px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] hover:border-[#0a0a0a]">{brands.browse} <ArrowUpRight size={14} /></Link><a href="#contact-brands" className="bg-[#0a0a0a] px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-white">{brands.yourBrand}</a></div></div></Reveal><Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="swiss" emptyText={brands.empty} /></Reveal><div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#0a0a0a]/10 pt-5"><span className="text-[0.65rem] font-700 uppercase tracking-[0.18em] text-[#0a0a0a]/50">{brands.tourTitle}</span><p className="max-w-xl text-xs leading-relaxed text-[#0a0a0a]/40">{brands.disclaimer}</p></div></div>
          </section>

          <section id="schedule" className="py-24 sm:py-36"><div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8"><Reveal><LabSchedule variant="swiss" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal></div></section>

          <section id="for-brands" className="border-y border-[#0a0a0a]/10 py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1360px] gap-12 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7"><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">{brandSection.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.92] sm:text-6xl">{brandSection.title}</h2><p className="mt-6 max-w-2xl text-base leading-relaxed text-[#0a0a0a]/55">{brandSection.text}</p><div className="mt-9 grid border-t border-[#0a0a0a]/10 sm:grid-cols-2">{brandSection.services.map((service, index) => <p key={service} className="flex items-baseline gap-3 border-b border-[#0a0a0a]/10 py-3.5 pr-4 text-sm font-500"><span className="text-xs font-700 text-[#1f3cff]">0{index + 1}</span>{service}</p>)}</div><a href="#contact-brands" className="mt-8 inline-flex items-center gap-2 bg-[#1f3cff] px-5 py-3 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#0a0a0a]">{brandSection.cta} <ArrowRight size={15} /></a></Reveal>
              <Reveal className="lg:col-span-5" delay={100}><div className="flex h-full flex-col justify-between border border-[#0a0a0a]/10 bg-white p-8 sm:p-10"><div><p className="font-display text-3xl font-700 uppercase leading-[0.94]">{brandSection.cardTitle1}<br /><span className="text-[#1f3cff]">{brandSection.cardTitle2}</span></p><p className="mt-4 text-sm leading-relaxed text-[#0a0a0a]/55">{brandSection.cardText}</p></div><span className="mt-10 text-right font-display text-7xl font-800 leading-none text-[#0a0a0a]/8">02</span></div></Reveal>
            </div>
          </section>

          <section id="for-clubs" className="bg-[#0a0a0a] py-24 text-white sm:py-32">
            <div className="mx-auto grid w-full max-w-[1360px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12"><Reveal className="lg:col-span-8"><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#ff4d00]">{clubs.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.92] sm:text-6xl">{clubs.title}</h2><p className="mt-5 max-w-2xl text-base leading-relaxed text-white/55">{clubs.text}</p><div className="mt-6 flex flex-wrap gap-x-7 gap-y-2">{clubs.items.map((item) => <span key={item} className="flex items-center gap-2 text-sm text-white/70"><Check size={15} className="text-[#ff4d00]" />{item}</span>)}</div></Reveal><Reveal className="lg:col-span-4 lg:text-right" delay={100}><a href="#contact-clubs" className="inline-flex items-center gap-2 bg-white px-6 py-3.5 text-xs font-700 uppercase tracking-[0.1em] text-[#0a0a0a] transition-colors hover:bg-[#ff4d00] hover:text-white">{clubs.cta} <ArrowDownRight size={15} /></a></Reveal></div>
          </section>

          <section className="py-24 sm:py-36"><div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8"><LabFaq variant="swiss" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} /></div></section>

          <section id="contact" className="border-t border-[#0a0a0a]/10 py-24 sm:py-36">
            <span id="contact-players" className="block" aria-hidden="true" /><span id="contact-brands" className="block" aria-hidden="true" /><span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto grid w-full max-w-[1360px] gap-10 px-5 sm:px-8 lg:grid-cols-12"><Reveal className="lg:col-span-4"><p className="text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">{contact.eyebrow}</p><h2 className="mt-4 font-display text-4xl font-700 uppercase leading-[0.92] sm:text-6xl">{contact.title}</h2></Reveal><Reveal className="lg:col-span-8" delay={80}><ContactForms /></Reveal></div>
          </section>
        </main>
        <LabFooter data={data} variant="swiss" />
      </div>
    </I18nProvider>
  );
}
