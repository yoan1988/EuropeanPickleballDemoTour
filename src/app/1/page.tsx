import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress, Tilt } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 01 — Court Studio", robots: { index: false, follow: false } };

export default async function LabOne() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="min-h-screen overflow-hidden bg-white font-sans text-[#0a1a2f] selection:bg-[#1f5cff] selection:text-white">
        <ScrollProgress barClass="bg-[#1f5cff]" />
        <header className="fixed inset-x-0 top-0 z-50 border-b border-[#0a1a2f]/8 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex h-20 w-full max-w-[1320px] items-center justify-between px-5 sm:px-8">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden items-center gap-8 text-sm font-600 text-[#0a1a2f]/60 lg:flex">
              <a href="#concept" className="transition-colors hover:text-[#0a1a2f]">{concept.eyebrow}</a>
              <a href="#players" className="transition-colors hover:text-[#0a1a2f]">{nav.players}</a>
              <a href="#brands" className="transition-colors hover:text-[#0a1a2f]">{nav.brands}</a>
              <a href="#schedule" className="transition-colors hover:text-[#0a1a2f]">{nav.schedule}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-[#0a1a2f] px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#1f5cff]">
              {nav.findEvent} <ArrowRight size={14} />
            </a>
          </div>
        </header>

        <main>
          <section id="home" className="lab-court-grid relative overflow-hidden pb-20 pt-36 sm:pb-28 sm:pt-44">
            <div className="pointer-events-none absolute right-[-15%] top-[-20%] h-[36rem] w-[36rem] rounded-full bg-[#d7ff3f]/25 blur-[100px]" />
            <div className="relative mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
                <div className="lg:col-span-7">
                  <Reveal>
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#0a1a2f]/10 bg-white px-4 py-2 text-[0.68rem] font-700 uppercase tracking-[0.16em] text-[#0a1a2f]/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1f5cff]" /> {hero.freeForPlayers}
                    </div>
                  </Reveal>
                  <Reveal delay={60}>
                    <RegionHeadline template={hero.template} regions={data.regions} className="mt-7 block font-display text-[clamp(3.2rem,7.6vw,7rem)] font-800 uppercase leading-[0.86] tracking-[-0.025em]" regionClassName="text-[#1f5cff]" />
                  </Reveal>
                  <Reveal delay={120}>
                    <p className="mt-7 max-w-xl text-base leading-relaxed text-[#0a1a2f]/55 sm:text-lg">{hero.subtitle}</p>
                    <div className="mt-9 flex flex-wrap gap-3">
                      <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-[#1f5cff] px-6 py-3.5 text-xs font-700 uppercase tracking-[0.1em] text-white shadow-[0_18px_35px_-18px_rgba(31,92,255,0.9)] transition-transform hover:-translate-y-0.5">{hero.ctaEvent} <ArrowRight size={15} /></a>
                      <a href="#contact-brands" className="inline-flex items-center gap-2 rounded-full border border-[#0a1a2f]/15 bg-white px-6 py-3.5 text-xs font-700 uppercase tracking-[0.1em] transition-colors hover:border-[#0a1a2f]">{hero.ctaBrands} <ArrowUpRight size={15} /></a>
                    </div>
                  </Reveal>
                </div>
                <Reveal className="lg:col-span-5" delay={160}>
                  <Tilt strength={3} className="relative mx-auto max-w-[30rem]">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] bg-[#eaf1fb] shadow-[0_40px_80px_-45px_rgba(10,26,47,0.45)]">
                      <Image src="/images/hero-home.webp" alt="Pickleball paddle and ball on a blue court" fill priority sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a2f]/45 via-transparent to-transparent" />
                      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                        <span className="font-display text-5xl font-800 leading-none">01</span>
                        <span className="max-w-[9rem] text-right text-[0.65rem] font-600 uppercase leading-relaxed tracking-[0.12em] text-white/80">Test. Compare. Discover.</span>
                      </div>
                    </div>
                    <div className="absolute -bottom-5 -left-5 flex items-center gap-3 rounded-2xl border border-[#0a1a2f]/8 bg-white px-5 py-4 shadow-[0_25px_50px_-28px_rgba(10,26,47,0.35)]">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d7ff3f] text-[#0a1a2f]"><Check size={17} /></span>
                      <div><p className="font-display text-sm font-700 uppercase leading-none">100% Free</p><p className="mt-1 text-[0.65rem] uppercase tracking-[0.1em] text-[#0a1a2f]/45">For players</p></div>
                    </div>
                  </Tilt>
                </Reveal>
              </div>
            </div>
          </section>

          <section id="concept" className="border-t border-[#0a1a2f]/8 py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal>
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{concept.eyebrow}</p>
                <h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.95] sm:text-6xl">{concept.title}</h2>
              </Reveal>
              <Reveal delay={80}><LabSteps variant="studio" steps={steps} /></Reveal>
            </div>
          </section>

          <section id="players" className="bg-[#f4f7fb] py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1320px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-6">
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{players.eyebrow}</p>
                <h2 className="mt-4 max-w-xl font-display text-4xl font-700 uppercase leading-[0.95] sm:text-6xl">{players.title}</h2>
                <p className="mt-6 max-w-lg text-base leading-relaxed text-[#0a1a2f]/55">{players.text}</p>
                <div className="mt-9 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {players.benefits.map((benefit) => <p key={benefit} className="flex items-start gap-2.5 border-t border-[#0a1a2f]/10 pt-3 text-sm font-600"><Check size={16} className="mt-0.5 shrink-0 text-[#1f5cff]" />{benefit}</p>)}
                </div>
                <a href="#schedule" className="mt-9 inline-flex items-center gap-2 text-sm font-700 uppercase tracking-[0.1em] text-[#1f5cff]">{players.cta} <ArrowRight size={15} /></a>
              </Reveal>
              <Reveal className="lg:col-span-6" delay={100}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-white shadow-[0_35px_70px_-42px_rgba(10,26,47,0.4)]"><Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing pickleball paddles" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" /></div>
              </Reveal>
            </div>
          </section>

          <section id="brands" className="py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{brands.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.95] sm:text-6xl">{brands.title}</h2></div>
                  <div className="flex flex-wrap gap-3"><Link href="/en/brands" className="inline-flex items-center gap-1.5 rounded-full border border-[#0a1a2f]/15 px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] transition-colors hover:border-[#0a1a2f]">{brands.browse} <ArrowUpRight size={14} /></Link><a href="#contact-brands" className="rounded-full bg-[#d7ff3f] px-5 py-2.5 text-xs font-700 uppercase tracking-[0.1em] text-[#0a1a2f]">{brands.yourBrand}</a></div>
                </div>
              </Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="studio" emptyText={brands.empty} /></Reveal>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#0a1a2f]/10 pt-5"><span className="font-display text-xs font-700 uppercase tracking-[0.18em] text-[#0a1a2f]/55">{brands.tourTitle}</span><p className="max-w-xl text-xs leading-relaxed text-[#0a1a2f]/40">{brands.disclaimer}</p></div>
            </div>
          </section>

          <section id="schedule" className="border-y border-[#0a1a2f]/8 bg-[#f4f7fb] py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal><LabSchedule variant="studio" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal>
            </div>
          </section>

          <section id="for-brands" className="py-24 sm:py-36">
            <div className="mx-auto grid w-full max-w-[1320px] gap-14 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7">
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{brandSection.eyebrow}</p>
                <h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.93] sm:text-6xl">{brandSection.title}</h2>
                <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#0a1a2f]/55">{brandSection.text}</p>
                <div className="mt-9 grid gap-x-8 gap-y-3 sm:grid-cols-2">{brandSection.services.map((service) => <p key={service} className="flex items-center gap-2.5 border-t border-[#0a1a2f]/10 pt-3 text-sm font-600"><span className="h-1.5 w-1.5 rounded-full bg-[#1f5cff]" />{service}</p>)}</div>
                <a href="#contact-brands" className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#1f5cff] px-6 py-3.5 text-xs font-700 uppercase tracking-[0.1em] text-white">{brandSection.cta} <ArrowRight size={15} /></a>
              </Reveal>
              <Reveal className="lg:col-span-5" delay={100}>
                <div className="flex h-full flex-col justify-between rounded-[2rem] bg-[#eaf1fb] p-8 sm:p-10">
                  <div><p className="font-display text-3xl font-700 uppercase leading-[0.95] sm:text-4xl">{brandSection.cardTitle1}<br />{brandSection.cardTitle2}</p><p className="mt-4 text-sm leading-relaxed text-[#0a1a2f]/55">{brandSection.cardText}</p></div>
                  <span className="mt-10 text-right font-display text-7xl font-800 leading-none text-[#1f5cff]/15">02</span>
                </div>
              </Reveal>
            </div>
          </section>

          <section id="for-clubs" className="bg-[#f4f7fb] py-24 sm:py-32">
            <div className="mx-auto grid w-full max-w-[1320px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-8"><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{clubs.eyebrow}</p><h2 className="mt-4 max-w-3xl font-display text-4xl font-700 uppercase leading-[0.93] sm:text-6xl">{clubs.title}</h2><p className="mt-5 max-w-2xl text-base leading-relaxed text-[#0a1a2f]/55">{clubs.text}</p><div className="mt-6 flex flex-wrap gap-x-7 gap-y-2">{clubs.items.map((item) => <span key={item} className="flex items-center gap-2 text-sm font-600"><Check size={15} className="text-[#1f5cff]" />{item}</span>)}</div></Reveal>
              <Reveal className="lg:col-span-4 lg:text-right" delay={100}><a href="#contact-clubs" className="inline-flex items-center gap-2 rounded-full bg-[#0a1a2f] px-6 py-3.5 text-xs font-700 uppercase tracking-[0.1em] text-white hover:bg-[#1f5cff]">{clubs.cta} <ArrowRight size={15} /></a></Reveal>
            </div>
          </section>

          <section className="py-24 sm:py-36">
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8"><LabFaq variant="studio" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} /></div>
          </section>

          <section id="contact" className="border-t border-[#0a1a2f]/8 bg-[#f4f7fb] py-24 sm:py-36">
            <span id="contact-players" className="block" aria-hidden="true" /><span id="contact-brands" className="block" aria-hidden="true" /><span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
              <Reveal><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f5cff]">{contact.eyebrow}</p><h2 className="mt-4 max-w-2xl font-display text-4xl font-700 uppercase leading-[0.95] sm:text-6xl">{contact.title}</h2></Reveal>
              <Reveal delay={80}><div className="mt-10"><ContactForms /></div></Reveal>
            </div>
          </section>
        </main>
        <LabFooter data={data} variant="studio" />
      </div>
    </I18nProvider>
  );
}
