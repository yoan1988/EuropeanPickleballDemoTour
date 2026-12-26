import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { CursorLayer, LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 01 — Court/01", robots: { index: false, follow: false } };

export default async function LabOne() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="lab-grain min-h-screen overflow-hidden bg-[#f2eee6] font-sans text-[#101114] selection:bg-[#1746ff] selection:text-white">
        <ScrollProgress barClass="bg-[#1746ff]" />
        <CursorLayer mode="spotlight" />

        <header className="fixed inset-x-0 top-0 z-50 border-b-2 border-[#101114] bg-[#f2eee6]/90 backdrop-blur-md">
          <div className="mx-auto flex h-20 w-full max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden items-center gap-7 font-display text-xs font-700 uppercase tracking-[0.16em] lg:flex">
              <a href="#concept" className="transition-colors hover:text-[#1746ff]"><span className="mr-1.5 text-[#1746ff]">01</span>{concept.eyebrow}</a>
              <a href="#players" className="transition-colors hover:text-[#1746ff]"><span className="mr-1.5 text-[#1746ff]">02</span>{players.eyebrow}</a>
              <a href="#brands" className="transition-colors hover:text-[#1746ff]"><span className="mr-1.5 text-[#1746ff]">03</span>{nav.brands}</a>
              <a href="#schedule" className="transition-colors hover:text-[#1746ff]"><span className="mr-1.5 text-[#1746ff]">04</span>{nav.schedule}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-2 rounded-full border-2 border-[#101114] bg-[#d9ff4a] px-5 py-2.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#101114] transition-transform hover:-translate-y-0.5">
              {nav.findEvent} <ArrowRight size={14} />
            </a>
          </div>
        </header>

        <main>
          {/* HERO */}
          <section id="home" className="relative border-b-2 border-[#101114] pb-14 pt-28 sm:pt-36">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <div className="flex items-center justify-between gap-4 border-b border-[#101114]/25 pb-4 font-display text-[0.68rem] font-700 uppercase tracking-[0.22em] text-[#101114]/60">
                <span>Pickleball Demo Tour — Vol. 01</span>
                <span className="hidden sm:inline">Worldwide · 2027</span>
                <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#1746ff]" /> {hero.freeForPlayers}</span>
              </div>
              <div className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-7">
                  <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1746ff]">Try before you buy — on court</p>
                  <RegionHeadline
                    template={hero.template}
                    regions={data.regions}
                    className="mt-4 block font-display text-[clamp(3.5rem,8.2vw,7.8rem)] font-800 uppercase leading-[0.81] tracking-[-0.015em]"
                    regionClassName="text-[#1746ff]"
                  />
                  <div className="mt-7 flex max-w-2xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <p className="max-w-md text-base leading-relaxed text-[#101114]/65 sm:text-lg">{hero.subtitle}</p>
                    <div className="flex shrink-0 flex-wrap gap-2.5">
                      <a href="#schedule" className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#f7f4ee] transition-transform hover:-translate-y-0.5">{hero.ctaEvent} <ArrowRight size={15} /></a>
                      <a href="#contact-brands" className="inline-flex items-center gap-2 rounded-full border-2 border-[#101114] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] transition-colors hover:bg-[#d9ff4a]">{hero.ctaBrands} <ArrowUpRight size={15} /></a>
                    </div>
                  </div>
                  <p className="mt-5 inline-flex items-center gap-2 text-xs font-700 uppercase tracking-[0.1em] text-[#101114]/65"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d9ff4a]"><Check size={12} /></span>{hero.freeForPlayers}</p>
                </div>

                <div className="relative lg:col-span-5">
                  <div className="relative ml-auto aspect-[4/5] w-[92%] overflow-hidden rounded-[2.2rem] border-2 border-[#101114] bg-[#d9ff4a]">
                    <Image src="/images/hero-home.webp" alt="Pickleball paddle and ball on a blue court" fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" priority />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/35 via-transparent to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 text-white">
                      <span className="font-display text-5xl font-800 leading-none">01</span>
                      <span className="max-w-[9rem] text-right text-xs font-600 uppercase leading-tight tracking-[0.1em]">Test the best. Choose with confidence.</span>
                    </div>
                  </div>
                  <div className="absolute -left-1 top-8 -rotate-6 rounded-full border-2 border-[#101114] bg-[#d9ff4a] px-4 py-2 font-display text-xs font-800 uppercase tracking-[0.12em] shadow-[4px_4px_0_#101114] sm:-left-4">100% Free for players</div>
                  <div className="lab-float absolute -bottom-4 right-0 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#101114] bg-[#f7f4ee] shadow-[5px_5px_0_#1746ff] sm:h-28 sm:w-28">
                    <div className="text-center font-display text-xs font-800 uppercase leading-tight tracking-[0.08em]">Test<br /><span className="text-[#1746ff]">Compare</span><br />Play</div>
                  </div>
                  <div className="lab-spin-slow pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full border border-dashed border-[#101114]/60" />
                </div>
              </div>
            </div>
          </section>

          {/* TICKER */}
          <div className="lab-marquee-wrap overflow-hidden border-b-2 border-[#101114] bg-[#101114] py-3 text-[#f7f4ee]">
            <div className="lab-marquee-track flex w-max gap-8 font-display text-sm font-800 uppercase tracking-[0.16em]">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-8 pr-8" aria-hidden={copy === 1 ? "true" : undefined}>
                  {[hero.test, hero.power, hero.pop, hero.spin, hero.control, hero.freeForPlayers].map((word) => (
                    <span key={`${copy}-${word}`} className="flex items-center gap-8 whitespace-nowrap"><span>{word}</span><span className="text-[#d9ff4a]">✳</span></span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* HOW IT WORKS */}
          <section id="concept" className="border-b-2 border-[#101114] bg-[#f7f4ee] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1746ff]">01 / {concept.eyebrow}</p>
                    <h2 className="mt-2 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.9] sm:text-6xl">{concept.title}</h2>
                  </div>
                  <p className="max-w-xs text-right text-xs font-600 uppercase tracking-[0.12em] text-[#101114]/50">{concept.swipe}</p>
                </div>
              </Reveal>
              <Reveal delay={100}><LabSteps variant="editorial" steps={steps} /></Reveal>
            </div>
          </section>

          {/* PLAYERS */}
          <section id="players" className="border-b-2 border-[#101114] bg-[#1746ff] py-20 text-white sm:py-28">
            <div className="mx-auto grid w-full max-w-[1360px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-6">
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d9ff4a]">02 / {players.eyebrow}</p>
                <h2 className="mt-3 max-w-xl font-display text-4xl font-800 uppercase leading-[0.9] sm:text-6xl">{players.title}</h2>
                <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75">{players.text}</p>
                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {players.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-sm font-600 leading-snug text-white/90"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d9ff4a] text-[#101114]"><Check size={12} /></span>{benefit}</li>
                  ))}
                </ul>
                <a href="#schedule" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d9ff4a] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#101114]">{players.cta} <ArrowRight size={15} /></a>
              </Reveal>
              <Reveal className="lg:col-span-6" delay={120}>
                <div className="relative ml-auto max-w-xl overflow-hidden rounded-[2rem] border-2 border-[#101114] bg-[#f7f4ee] p-2 shadow-[8px_8px_0_#101114]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                    <Image src="/images/hero-home.webp" alt="Pickleball paddle and ball on court" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
                  </div>
                  <div className="absolute -bottom-1 -left-3 -rotate-3 rounded-xl border-2 border-[#101114] bg-[#d9ff4a] px-4 py-2 font-display text-sm font-800 uppercase text-[#101114]">No hype. Just feel.</div>
                </div>
              </Reveal>
            </div>
          </section>

          {/* BRANDS */}
          <section id="brands" className="border-b-2 border-[#101114] bg-[#e7e2d8] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-5">
                  <div>
                    <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1746ff]">03 / {brands.eyebrow}</p>
                    <h2 className="mt-2 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.9] sm:text-6xl">{brands.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link href="/en/brands" className="inline-flex items-center gap-2 rounded-full border-2 border-[#101114] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.1em] transition-colors hover:bg-[#d9ff4a]">{brands.browse} <ArrowUpRight size={14} /></Link>
                    <a href="#contact-brands" className="rounded-full bg-[#101114] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#1746ff]">{brands.yourBrand}</a>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="editorial" emptyText={brands.empty} /></Reveal>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#101114]/25 pt-4">
                <p className="font-display text-xs font-700 uppercase tracking-[0.18em] text-[#101114]/60">{brands.tourTitle}</p>
                <p className="max-w-xl text-xs leading-relaxed text-[#101114]/50">{brands.disclaimer}</p>
              </div>
            </div>
          </section>

          {/* SCHEDULE */}
          <section id="schedule" className="border-b-2 border-[#101114] bg-[#f2eee6] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal><LabSchedule variant="editorial" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal>
            </div>
          </section>

          {/* FOR BRANDS */}
          <section id="for-brands" className="border-b-2 border-[#101114] bg-[#101114] py-20 text-[#f7f4ee] sm:py-28">
            <div className="mx-auto grid w-full max-w-[1360px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7">
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d9ff4a]">{brandSection.eyebrow}</p>
                <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{brandSection.title}</h2>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#f7f4ee]/65">{brandSection.text}</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {brandSection.services.map((service, index) => (
                    <div key={service} className="flex items-center gap-3 rounded-xl border border-[#f7f4ee]/15 px-4 py-3 text-sm font-600"><span className="font-display text-xs font-800 text-[#d9ff4a]">0{index + 1}</span>{service}</div>
                  ))}
                </div>
                <a href="#contact-brands" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d9ff4a] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#101114]">{brandSection.cta} <ArrowRight size={15} /></a>
              </Reveal>
              <Reveal className="lg:col-span-5" delay={100}>
                <div className="relative overflow-hidden rounded-[2rem] border-2 border-[#f7f4ee]/20 bg-[#1746ff] p-7">
                  <p className="font-display text-4xl font-800 uppercase leading-[0.9]">{brandSection.cardTitle1}<br />{brandSection.cardTitle2}</p>
                  <p className="mt-4 text-sm leading-relaxed text-white/70">{brandSection.cardText}</p>
                  <div className="mt-8 flex justify-end"><span className="font-display text-7xl font-800 leading-none text-[#d9ff4a]">02</span></div>
                </div>
              </Reveal>
            </div>
          </section>

          {/* CLUBS */}
          <section id="for-clubs" className="border-b-2 border-[#101114] bg-[#d9ff4a] py-20 sm:py-24">
            <div className="mx-auto grid w-full max-w-[1360px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-8">
                <p className="font-display text-xs font-700 uppercase tracking-[0.2em]">{clubs.eyebrow}</p>
                <h2 className="mt-3 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{clubs.title}</h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#101114]/70">{clubs.text}</p>
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  {clubs.items.map((item) => <li key={item} className="flex items-center gap-2 text-sm font-700"><span className="h-2 w-2 rounded-full bg-[#101114]" />{item}</li>)}
                </ul>
              </Reveal>
              <Reveal className="lg:col-span-4 lg:text-right" delay={100}>
                <a href="#contact-clubs" className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#f7f4ee]">{clubs.cta} <ArrowRight size={15} /></a>
              </Reveal>
            </div>
          </section>

          {/* FAQ */}
          <section className="border-b-2 border-[#101114] bg-[#f7f4ee] py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <LabFaq variant="editorial" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} />
            </div>
          </section>

          {/* CONTACT */}
          <section id="contact" className="bg-[#f2eee6] py-20 sm:py-28">
            <span id="contact-players" className="block" aria-hidden="true" />
            <span id="contact-brands" className="block" aria-hidden="true" />
            <span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8">
              <Reveal><div className="mb-8 max-w-2xl"><p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1746ff]">{contact.eyebrow}</p><h2 className="mt-2 font-display text-4xl font-800 uppercase leading-[0.9] sm:text-6xl">{contact.title}</h2></div></Reveal>
              <Reveal delay={80}><div className="[&_.text-navy]:!text-[#101114] [&_.bg-ice]:!bg-[#e7e2d8] [&_button]:!shadow-[4px_4px_0_#101114]"><ContactForms /></div></Reveal>
            </div>
          </section>
        </main>
        <LabFooter data={data} variant="editorial" />
      </div>
    </I18nProvider>
  );
}
