import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Sparkles } from "lucide-react";
import "../lab.css";
import { I18nProvider } from "@/components/I18nProvider";
import ContactForms from "@/components/ContactForms";
import Logo from "@/components/Logo";
import { CursorLayer, LabFaq, LabSchedule, LabSteps, RegionHeadline, Reveal, ScrollProgress } from "@/components/lab/LabKit";
import { LabBrandsMarquee, LabFooter } from "@/components/lab/LabParts";
import { getLabData } from "@/lib/lab-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Landing concept 03 — Playground", robots: { index: false, follow: false } };

export default async function LabThree() {
  const data = await getLabData();
  const { hero, nav, concept, steps, players, brands, schedule, brandSection, clubs, faq, contact } = data;
  return (
    <I18nProvider locale="en" languages={data.i18n.languages} regions={data.i18n.regions} messages={data.i18n.messages}>
      <div className="min-h-screen overflow-hidden bg-[#fff4df] font-sans text-[#161616] selection:bg-[#ff5a36] selection:text-white">
        <ScrollProgress barClass="bg-[#ff5a36]" />
        <CursorLayer mode="ball" />

        <header className="fixed inset-x-0 top-4 z-50 px-4">
          <div className="mx-auto flex h-16 w-full max-w-[1260px] items-center justify-between gap-4 rounded-full border-[3px] border-[#161616] bg-white px-4 shadow-[5px_5px_0_#161616] sm:px-5">
            <Link href="#home" aria-label="Pickleball Demo Tour"><Logo alt="Pickleball Demo Tour" /></Link>
            <nav className="hidden items-center gap-6 font-display text-xs font-800 uppercase tracking-[0.1em] md:flex">
              <a href="#concept" className="hover:text-[#ff5a36]">{concept.eyebrow}</a>
              <a href="#brands" className="hover:text-[#ff5a36]">{nav.brands}</a>
              <a href="#schedule" className="hover:text-[#ff5a36]">{nav.schedule}</a>
              <a href="#contact" className="hover:text-[#ff5a36]">{nav.contact}</a>
            </nav>
            <a href="#schedule" className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#161616] bg-[#ff5a36] px-4 py-2 font-display text-xs font-800 uppercase tracking-[0.08em] text-white shadow-[3px_3px_0_#161616] transition-transform hover:-translate-y-0.5">
              {nav.findEvent} <ArrowRight size={14} />
            </a>
          </div>
        </header>

        <main>
          {/* HERO */}
          <section id="home" className="relative overflow-hidden pb-16 pt-32 sm:pt-40">
            <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-[#ffd447]/70 blur-3xl" />
            <div className="pointer-events-none absolute -right-24 top-20 h-96 w-96 rounded-full bg-[#1f4bff]/20 blur-3xl" />
            <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Reveal><div className="inline-flex flex-wrap items-center gap-2"><span className="inline-flex -rotate-2 items-center gap-1.5 rounded-full border-2 border-[#161616] bg-[#ffd447] px-3.5 py-1.5 font-display text-xs font-800 uppercase tracking-[0.08em] shadow-[3px_3px_0_#161616]"><Sparkles size={13} /> {hero.freeForPlayers}</span><span className="rounded-full border-2 border-[#161616] bg-white px-3.5 py-1.5 font-display text-xs font-800 uppercase tracking-[0.08em]">2027 — Worldwide</span></div></Reveal>
                <Reveal delay={70}>
                  <RegionHeadline template={hero.template} regions={data.regions} className="mt-6 block font-display text-[clamp(3.2rem,7.8vw,7rem)] font-800 uppercase leading-[0.84] tracking-[-0.015em]" regionClassName="relative inline-block rounded-2xl bg-[#1f4bff] px-3 pb-1 text-white [box-decoration-break:clone]" />
                </Reveal>
                <Reveal delay={130}>
                  <p className="mt-6 max-w-lg text-base leading-relaxed text-[#161616]/65 sm:text-lg">{hero.subtitle}</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <a href="#schedule" className="inline-flex items-center gap-2 rounded-full border-[3px] border-[#161616] bg-[#ff5a36] px-6 py-3.5 font-display text-sm font-800 uppercase tracking-[0.08em] text-white shadow-[5px_5px_0_#161616] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5">{hero.ctaEvent} <ArrowRight size={16} /></a>
                    <a href="#contact-brands" className="inline-flex items-center gap-2 rounded-full border-[3px] border-[#161616] bg-[#ffd447] px-6 py-3.5 font-display text-sm font-800 uppercase tracking-[0.08em] shadow-[5px_5px_0_#161616] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5">{hero.ctaBrands} <ArrowUpRight size={16} /></a>
                  </div>
                </Reveal>
              </div>
              <Reveal className="lg:col-span-5" delay={120}>
                <div className="relative mx-auto h-[27rem] w-full max-w-[26rem] sm:h-[32rem]">
                  <div className="absolute left-0 top-2 h-56 w-44 -rotate-6 overflow-hidden rounded-[2rem] border-[3px] border-[#161616] bg-white shadow-[7px_7px_0_#161616] sm:h-64 sm:w-52">
                    <Image src="/images/pickleball-demo-tour-find-us.webp" alt="Pickleball Demo Tour" fill sizes="220px" className="object-cover" />
                  </div>
                  <div className="absolute right-0 top-0 h-64 w-48 rotate-3 overflow-hidden rounded-[2rem] border-[3px] border-[#161616] bg-white shadow-[7px_7px_0_#1f4bff] sm:h-72 sm:w-56">
                    <Image src="/images/hero-home.webp" alt="Pickleball paddle and ball" fill sizes="240px" className="object-cover" />
                  </div>
                  <div className="absolute bottom-0 left-8 right-6 h-44 rotate-1 overflow-hidden rounded-[2rem] border-[3px] border-[#161616] bg-white shadow-[7px_7px_0_#161616] sm:h-52">
                    <Image src="/images/pickleball-paddle-testing-demo.webp" alt="Player testing paddle" fill sizes="420px" className="object-cover" />
                  </div>
                  <div className="lab-float absolute -right-1 top-44 flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-[#161616] bg-[#ffd447] font-display text-center text-[0.68rem] font-800 uppercase leading-tight shadow-[4px_4px_0_#161616] sm:right-2 sm:h-24 sm:w-24">Try.<br />Feel.<br />Choose.</div>
                  <svg className="pointer-events-none absolute -bottom-5 -left-8 h-20 w-36" viewBox="0 0 150 70" fill="none" aria-hidden="true"><path d="M4 52C28 8 72 6 101 38C114 52 132 51 146 28" stroke="#161616" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 7" /></svg>
                </div>
              </Reveal>
            </div>
          </section>

          {/* MARQUEE STRIPE */}
          <div className="rotate-[-1.2deg] border-y-[3px] border-[#161616] bg-[#1f4bff] py-3 text-white">
            <div className="lab-marquee-wrap overflow-hidden">
              <div className="lab-marquee-track-fast flex w-max gap-8 font-display text-sm font-800 uppercase tracking-[0.14em]">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex gap-8 pr-8" aria-hidden={copy === 1 ? "true" : undefined}>
                    {[hero.test, hero.power, hero.pop, hero.spin, hero.control].map((word) => <span key={`${copy}-${word}`} className="flex items-center gap-8 whitespace-nowrap">{word} <span className="text-[#ffd447]">✦</span></span>)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CONCEPT */}
          <section id="concept" className="py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
              <Reveal><div className="flex flex-wrap items-end justify-between gap-4"><div><span className="inline-flex rounded-full border-2 border-[#161616] bg-[#ffd447] px-4 py-1 font-display text-xs font-800 uppercase tracking-[0.12em]">{concept.eyebrow}</span><h2 className="mt-4 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{concept.title}</h2></div><p className="max-w-xs text-sm font-600 text-[#161616]/55">{concept.swipe}</p></div></Reveal>
              <Reveal delay={100}><LabSteps variant="cards" steps={steps} /></Reveal>
            </div>
          </section>

          {/* PLAYERS */}
          <section id="players" className="px-3 sm:px-5">
            <div className="mx-auto max-w-[1360px] overflow-hidden rounded-[2.5rem] border-[3px] border-[#161616] bg-[#1f4bff] px-5 py-16 text-white shadow-[8px_8px_0_#161616] sm:px-10 sm:py-20">
              <div className="grid items-center gap-10 lg:grid-cols-12">
                <Reveal className="lg:col-span-6">
                  <span className="inline-flex rounded-full border-2 border-white/70 px-3.5 py-1 font-display text-xs font-800 uppercase tracking-[0.12em]">{players.eyebrow}</span>
                  <h2 className="mt-4 max-w-xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{players.title}</h2>
                  <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75">{players.text}</p>
                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    {players.benefits.map((benefit) => <div key={benefit} className="flex items-start gap-2.5 rounded-2xl border-2 border-white/20 bg-white/10 px-3.5 py-3 text-sm font-600"><Check size={16} className="mt-0.5 shrink-0 text-[#ffd447]" />{benefit}</div>)}
                  </div>
                  <a href="#schedule" className="mt-8 inline-flex items-center gap-2 rounded-full border-[3px] border-[#161616] bg-[#ffd447] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.1em] text-[#161616] shadow-[4px_4px_0_#161616]">{players.cta} <ArrowRight size={15} /></a>
                </Reveal>
                <Reveal className="lg:col-span-6" delay={100}>
                  <div className="relative ml-auto aspect-[4/3] max-w-xl overflow-hidden rounded-[2rem] border-[3px] border-[#161616] bg-[#ffd447] p-2 shadow-[8px_8px_0_#161616]">
                    <div className="relative h-full w-full overflow-hidden rounded-[1.5rem]"><Image src="/images/pickleball-court.webp" alt="Pickleball court" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" /></div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* BRANDS */}
          <section id="brands" className="py-20 sm:py-28">
            <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
              <Reveal><div className="flex flex-wrap items-end justify-between gap-4"><div><span className="inline-flex rounded-full border-2 border-[#161616] bg-[#ff5a36] px-4 py-1 font-display text-xs font-800 uppercase tracking-[0.12em] text-white">{brands.eyebrow}</span><h2 className="mt-4 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{brands.title}</h2></div><div className="flex flex-wrap gap-3"><Link href="/en/brands" className="rounded-full border-[3px] border-[#161616] bg-white px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.08em] shadow-[3px_3px_0_#161616]">{brands.browse}</Link><a href="#contact-brands" className="rounded-full border-[3px] border-[#161616] bg-[#161616] px-4 py-2.5 font-display text-xs font-800 uppercase tracking-[0.08em] text-[#fff4df]">{brands.yourBrand}</a></div></div></Reveal>
              <Reveal delay={80}><LabBrandsMarquee brands={brands.items} destinations={brands.destinations} variant="cards" emptyText={brands.empty} /></Reveal>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><span className="font-display text-xs font-800 uppercase tracking-[0.14em] text-[#161616]/60">{brands.tourTitle}</span><p className="max-w-xl text-xs leading-relaxed text-[#161616]/50">{brands.disclaimer}</p></div>
            </div>
          </section>

          {/* SCHEDULE */}
          <section id="schedule" className="px-3 sm:px-5">
            <div className="mx-auto max-w-[1360px] rounded-[2.5rem] border-[3px] border-[#161616] bg-[#ff5a36] px-5 py-16 shadow-[8px_8px_0_#161616] sm:px-10 sm:py-20">
              <Reveal><LabSchedule variant="cards" events={schedule.events} eyebrow={schedule.eyebrow} title={schedule.title} text={schedule.text} empty={schedule.empty} allEvents={schedule.allEvents} tournaments={schedule.tournaments} clubDemos={schedule.clubDemos} /></Reveal>
            </div>
          </section>

          {/* FOR BRANDS + CLUBS */}
          <section id="for-brands" className="py-20 sm:py-28">
            <div className="mx-auto grid w-full max-w-[1280px] gap-6 px-5 sm:px-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-7">
                <div className="h-full rounded-[2.5rem] border-[3px] border-[#161616] bg-[#161616] p-7 text-[#fff4df] shadow-[8px_8px_0_#1f4bff] sm:p-10">
                  <span className="inline-flex rounded-full border border-[#fff4df]/30 px-3.5 py-1 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#ffd447]">{brandSection.eyebrow}</span>
                  <h2 className="mt-4 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{brandSection.title}</h2>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-[#fff4df]/65">{brandSection.text}</p>
                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    {brandSection.services.map((service, index) => <div key={service} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-600"><span className="font-display text-xs font-800 text-[#ffd447]">0{index + 1}</span>{service}</div>)}
                  </div>
                  <a href="#contact-brands" className="mt-8 inline-flex items-center gap-2 rounded-full border-[3px] border-[#161616] bg-[#ffd447] px-5 py-3 font-display text-xs font-800 uppercase tracking-[0.1em] text-[#161616] shadow-[4px_4px_0_#161616]">{brandSection.cta} <ArrowRight size={15} /></a>
                </div>
              </Reveal>
              <Reveal className="lg:col-span-5" delay={100}>
                <div className="flex h-full flex-col justify-between rounded-[2.5rem] border-[3px] border-[#161616] bg-[#ffd447] p-7 shadow-[8px_8px_0_#161616] sm:p-10">
                  <div><p className="font-display text-3xl font-800 uppercase leading-[0.9] sm:text-4xl">{brandSection.cardTitle1}<br />{brandSection.cardTitle2}</p><p className="mt-4 text-sm leading-relaxed text-[#161616]/70">{brandSection.cardText}</p></div>
                  <div className="mt-8 flex justify-end"><span className="font-display text-8xl font-800 leading-none text-[#161616]/15">02</span></div>
                </div>
              </Reveal>
            </div>
          </section>

          <section id="for-clubs" className="px-3 pb-20 sm:px-5 sm:pb-28">
            <div className="mx-auto max-w-[1360px] rounded-[2.5rem] border-[3px] border-[#161616] bg-[#1f4bff] px-6 py-14 text-white shadow-[8px_8px_0_#161616] sm:px-10">
              <Reveal><div className="grid items-center gap-8 lg:grid-cols-12"><div className="lg:col-span-8"><span className="inline-flex rounded-full border border-white/50 px-3.5 py-1 font-display text-xs font-800 uppercase tracking-[0.12em]">{clubs.eyebrow}</span><h2 className="mt-4 max-w-3xl font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{clubs.title}</h2><p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75">{clubs.text}</p><div className="mt-5 flex flex-wrap gap-2.5">{clubs.items.map((item) => <span key={item} className="rounded-full border-2 border-white/25 bg-white/10 px-4 py-1.5 text-sm font-600">{item}</span>)}</div></div><div className="lg:col-span-4 lg:text-right"><a href="#contact-clubs" className="inline-flex items-center gap-2 rounded-full border-[3px] border-[#161616] bg-[#ffd447] px-6 py-3.5 font-display text-xs font-800 uppercase tracking-[0.1em] text-[#161616] shadow-[4px_4px_0_#161616]">{clubs.cta} <ArrowRight size={15} /></a></div></div></Reveal>
            </div>
          </section>

          {/* FAQ */}
          <section className="px-3 pb-20 sm:px-5 sm:pb-28">
            <div className="mx-auto max-w-[1360px] rounded-[2.5rem] border-[3px] border-[#161616] bg-white px-5 py-14 shadow-[8px_8px_0_#161616] sm:px-10 sm:py-16">
              <LabFaq variant="cards" items={faq.items} eyebrow={faq.eyebrow} title={faq.title} showLabel={faq.showLabel} hideLabel={faq.hideLabel} />
            </div>
          </section>

          {/* CONTACT */}
          <section id="contact" className="px-3 pb-20 sm:px-5 sm:pb-24">
            <span id="contact-players" className="block" aria-hidden="true" />
            <span id="contact-brands" className="block" aria-hidden="true" />
            <span id="contact-clubs" className="block" aria-hidden="true" />
            <div className="mx-auto max-w-[1000px] text-center">
              <Reveal><span className="inline-flex rounded-full border-2 border-[#161616] bg-[#ffd447] px-4 py-1 font-display text-xs font-800 uppercase tracking-[0.12em]">{contact.eyebrow}</span><h2 className="mt-4 font-display text-4xl font-800 uppercase leading-[0.88] sm:text-6xl">{contact.title}</h2></Reveal>
              <Reveal delay={80}><div className="mt-8 text-left"><ContactForms /></div></Reveal>
            </div>
          </section>
        </main>
        <LabFooter data={data} variant="cards" />
      </div>
    </I18nProvider>
  );
}
