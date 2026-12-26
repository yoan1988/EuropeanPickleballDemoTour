"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import type { LabEvent, LabFaqItem, LabStep } from "@/lib/lab-data";

export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { el.classList.add("is-visible"); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`lab-reveal ${className}`} style={{ "--lab-delay": `${delay}ms` } as React.CSSProperties}>{children}</div>;
}

export function ScrollProgress({ barClass = "bg-[#1f5cff]" }: { barClass?: string }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px]"><div className={`h-full origin-left ${barClass}`} style={{ transform: `scaleX(${progress})` }} /></div>;
}

export function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (event: PointerEvent) => {
      el.style.setProperty("--cx", `${event.clientX}px`);
      el.style.setProperty("--cy", `${event.clientY}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return <div ref={ref} className="lab-spotlight" aria-hidden="true" />;
}

export function Tilt({ children, className = "", strength = 4 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty("--ry", `${x * strength}deg`);
      el.style.setProperty("--rx", `${-y * strength}deg`);
    };
    const leave = () => { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [strength]);
  return <div ref={ref} className={`lab-tilt ${className}`}>{children}</div>;
}

export function RegionHeadline({ template, regions, className = "", regionClassName = "" }: { template: string; regions: string[]; className?: string; regionClassName?: string }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (regions.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % regions.length), 2600);
    return () => window.clearInterval(timer);
  }, [regions.length]);
  const parts = template.split("{region}");
  if (parts.length === 1) return <span className={className}>{template}</span>;
  return (
    <span className={className}>
      {parts[0]}
      <span key={regions[index] ?? index} className={`lab-region-in ${regionClassName}`}>{regions[index] ?? ""}</span>
      {parts.slice(1).join("{region}")}
    </span>
  );
}

/* ---------------- Steps ---------------- */
export function LabSteps({ variant, steps }: { variant: "studio" | "cinema" | "kinetic" | "swiss"; steps: LabStep[] }) {
  const [active, setActive] = useState(0);
  const current = steps[active] ?? steps[0];

  if (variant === "studio") {
    return (
      <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-[#eaf1fb]">
            {steps.map((step, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={step.number} src={step.image} alt={step.alt} className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
            ))}
            <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-full bg-white/90 px-4 py-2 text-xs font-600 text-[#0a1a2f] backdrop-blur">
              <span className="font-display text-sm font-800 text-[#1f5cff]">{current.number}</span> {current.title}
            </div>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="border-t border-[#0a1a2f]/10">
            {steps.map((step, index) => {
              const isActive = index === active;
              return (
                <button key={step.number} type="button" onClick={() => setActive(index)} aria-pressed={isActive} className="group grid w-full grid-cols-[3rem_1fr] gap-4 border-b border-[#0a1a2f]/10 py-6 text-left">
                  <span className={`font-display text-sm font-700 transition-colors ${isActive ? "text-[#1f5cff]" : "text-[#0a1a2f]/35 group-hover:text-[#1f5cff]"}`}>{step.number}</span>
                  <span>
                    <span className={`block font-display text-2xl font-700 leading-tight transition-colors sm:text-3xl ${isActive ? "text-[#0a1a2f]" : "text-[#0a1a2f]/45 group-hover:text-[#0a1a2f]"}`}>{step.title}</span>
                    <span className={`grid transition-all duration-500 ${isActive ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <span className="overflow-hidden text-sm leading-relaxed text-[#0a1a2f]/60">{step.text}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "cinema") {
    return (
      <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/10 lg:col-span-7">
          {steps.map((step, index) => {
            const isActive = index === active;
            return (
              <button key={step.number} type="button" onClick={() => setActive(index)} aria-pressed={isActive} className={`group relative flex min-h-[12rem] flex-col justify-between p-6 text-left transition-colors duration-300 sm:min-h-[14rem] ${isActive ? "bg-[#d6ff3f] text-[#06120f]" : "bg-[#081523] text-white hover:bg-[#0d2035]"}`}>
                <span className={`font-display text-xs font-700 tracking-[0.16em] ${isActive ? "text-[#06120f]/55" : "text-white/35"}`}>{step.number}</span>
                <span>
                  <span className="block font-display text-2xl font-700 leading-none sm:text-3xl">{step.title}</span>
                  <span className={`mt-2 block text-sm leading-relaxed ${isActive ? "text-[#06120f]/70" : "text-white/45"}`}>{step.text}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative min-h-[20rem] overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0b1a2c] lg:col-span-5">
          {steps.map((step, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={step.number} src={step.image} alt={step.alt} className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${index === active ? "scale-100 opacity-85" : "scale-105 opacity-0"}`} />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050b14] via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 right-5">
            <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#d6ff3f]">{current.number}</p>
            <p className="mt-1 font-display text-2xl font-700 leading-none text-white">{current.title}</p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "kinetic") {
    return (
      <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-5">
          {steps.map((step, index) => {
            const isActive = index === active;
            return (
              <button key={step.number} type="button" onClick={() => setActive(index)} aria-pressed={isActive} className={`flex w-full items-start gap-5 rounded-[1.5rem] border p-6 text-left transition-all duration-300 ${isActive ? "border-[#1437ff] bg-[#1437ff] text-white shadow-[0_24px_50px_-28px_rgba(20,55,255,0.65)]" : "border-[#0b1b38]/10 bg-white text-[#0b1b38] hover:border-[#1437ff]/35"}`}>
                <span className={`font-display text-sm font-700 ${isActive ? "text-[#d7ff3f]" : "text-[#1437ff]"}`}>{step.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-2xl font-700 leading-none">{step.title}</span>
                  <span className={`mt-2 block text-sm leading-relaxed ${isActive ? "text-white/70" : "text-[#0b1b38]/55"}`}>{step.text}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-[#eef2f8]">
            {steps.map((step, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={step.number} src={step.image} alt={step.alt} className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-14 border-t-2 border-[#0a0a0a]">
      {steps.map((step, index) => {
        const isActive = index === active;
        return (
          <div key={step.number} className="border-b-2 border-[#0a0a0a]">
            <button type="button" onClick={() => setActive(index)} aria-expanded={isActive} className="grid w-full grid-cols-[3rem_1fr_auto] items-baseline gap-4 py-6 text-left transition-colors sm:grid-cols-[5rem_1fr_auto] sm:py-8">
              <span className={`font-display text-sm font-700 ${isActive ? "text-[#1f3cff]" : "text-[#0a0a0a]/35"}`}>{step.number}</span>
              <span className={`font-display text-3xl font-700 uppercase leading-[0.9] sm:text-5xl ${isActive ? "text-[#0a0a0a]" : "text-[#0a0a0a]/35"}`}>{step.title}</span>
              <span className={`flex h-8 w-8 items-center justify-center border ${isActive ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-[#0a0a0a]/20 text-[#0a0a0a]"}`}>{isActive ? <Minus size={15} /> : <Plus size={15} />}</span>
            </button>
            <div className={`grid transition-all duration-500 ${isActive ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                <div className="grid gap-6 pb-8 sm:grid-cols-12 sm:pl-20">
                  <p className="max-w-md text-sm leading-relaxed text-[#0a0a0a]/60 sm:col-span-5">{step.text}</p>
                  <div className="sm:col-span-7"><div className="relative aspect-[16/7] overflow-hidden bg-[#e9e9e4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={step.image} alt={step.alt} className="h-full w-full object-cover" />
                  </div></div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- FAQ ---------------- */
export function LabFaq({ variant, items, eyebrow, title }: { variant: "studio" | "cinema" | "kinetic" | "swiss"; items: LabFaqItem[]; eyebrow: string; title: string; showLabel: string; hideLabel: string }) {
  const [open, setOpen] = useState<number | null>(0);
  const dark = variant === "cinema";

  if (variant === "kinetic") {
    return (
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1437ff]">{eyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-700 uppercase leading-[0.95] text-[#0b1b38] sm:text-5xl">{title}</h2>
        </div>
        <div className="space-y-3 lg:col-span-8">
          {items.map((item, index) => {
            const isOpen = open === index;
            return (
              <article key={item.question} className={`rounded-[1.25rem] border transition-colors ${isOpen ? "border-[#1437ff]/30 bg-white" : "border-[#0b1b38]/10 bg-white/50"}`}>
                <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-5 py-4 text-left">
                  <span className="font-display text-xs font-700 text-[#1437ff]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="flex-1 font-display text-lg font-700 leading-snug text-[#0b1b38] sm:text-xl">{item.question}</span>
                  <span className="text-[#0b1b38]/45">{isOpen ? <Minus size={17} /> : <Plus size={17} />}</span>
                </button>
                <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden"><p className="px-5 pb-5 pl-[3.6rem] text-sm leading-relaxed text-[#0b1b38]/60">{item.answer}</p></div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === "swiss") {
    return (
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1f3cff]">{eyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-700 uppercase leading-[0.92] sm:text-5xl">{title}</h2>
        </div>
        <div className="border-t-2 border-[#0a0a0a] lg:col-span-8">
          {items.map((item, index) => {
            const isOpen = open === index;
            return (
              <article key={item.question} className="border-b-2 border-[#0a0a0a]">
                <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className="grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 py-5 text-left">
                  <span className="font-display text-xs font-700 text-[#1f3cff]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="font-display text-xl font-700 uppercase leading-tight sm:text-2xl">{item.question}</span>
                  <span>{isOpen ? <Minus size={17} /> : <Plus size={17} />}</span>
                </button>
                <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden"><p className="max-w-2xl pb-6 pl-14 text-sm leading-relaxed text-[#0a0a0a]/55">{item.answer}</p></div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className={`font-display text-xs font-700 uppercase tracking-[0.2em] ${dark ? "text-[#d6ff3f]" : "text-[#1f5cff]"}`}>{eyebrow}</p>
        <h2 className={`mt-3 font-display text-4xl font-700 uppercase leading-[0.95] sm:text-5xl ${dark ? "text-white" : "text-[#0a1a2f]"}`}>{title}</h2>
      </div>
      <div className={`lg:col-span-8 ${dark ? "border-y border-white/12" : "border-y border-[#0a1a2f]/10"}`}>
        {items.map((item, index) => {
          const isOpen = open === index;
          return (
            <article key={item.question} className={dark ? "border-b border-white/12 last:border-b-0" : "border-b border-[#0a1a2f]/10 last:border-b-0"}>
              <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className="flex w-full items-center gap-5 py-5 text-left">
                <span className={`font-display text-xs font-700 ${dark ? "text-[#d6ff3f]" : "text-[#1f5cff]"}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className={`flex-1 font-display text-xl font-600 leading-snug sm:text-2xl ${dark ? "text-white/90" : "text-[#0a1a2f]"}`}>{item.question}</span>
                <span className={dark ? "text-white/50" : "text-[#0a1a2f]/40"}>{isOpen ? <Minus size={17} /> : <Plus size={17} />}</span>
              </button>
              <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden"><p className={`max-w-2xl pb-5 pl-9 text-sm leading-relaxed ${dark ? "text-white/50" : "text-[#0a1a2f]/55"}`}>{item.answer}</p></div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Schedule ---------------- */
export function LabSchedule({
  variant,
  events,
  eyebrow,
  title,
  text,
  empty,
  allEvents,
  tournaments,
  clubDemos,
}: {
  variant: "studio" | "cinema" | "kinetic" | "swiss";
  events: LabEvent[];
  eyebrow: string;
  title: string;
  text: string;
  empty: string;
  allEvents: string;
  tournaments: string;
  clubDemos: string;
}) {
  const [filter, setFilter] = useState<"all" | "tournament" | "club">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const filtered = events.filter((event) => filter === "all" || (filter === "tournament" ? event.category !== "CLUB_DEMO" : event.category === "CLUB_DEMO"));
  const options: [typeof filter, string][] = [["all", allEvents], ["tournament", tournaments], ["club", clubDemos]];
  const dark = variant === "cinema";

  const header = (
    <div className={`flex flex-wrap items-end justify-between gap-6 ${variant === "kinetic" ? "" : ""}`}>
      <div className="max-w-2xl">
        <p className={`font-display text-xs font-700 uppercase tracking-[0.2em] ${dark ? "text-[#d6ff3f]" : variant === "kinetic" ? "text-[#1437ff]" : variant === "swiss" ? "text-[#1f3cff]" : "text-[#1f5cff]"}`}>{eyebrow}</p>
        <h2 className={`mt-3 font-display text-4xl font-700 uppercase leading-[0.94] sm:text-5xl ${dark ? "text-white" : "text-[#0a1a2f]"}`}>{title}</h2>
        <p className={`mt-3 text-sm leading-relaxed sm:text-base ${dark ? "text-white/50" : "text-[#0a1a2f]/55"}`}>{text}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-full border px-4 py-2 font-display text-[0.68rem] font-700 uppercase tracking-[0.12em] transition-colors ${
            dark
              ? filter === value ? "border-[#d6ff3f] bg-[#d6ff3f] text-[#06120f]" : "border-white/15 text-white/60 hover:border-white/40 hover:text-white"
              : variant === "kinetic"
                ? filter === value ? "border-[#1437ff] bg-[#1437ff] text-white" : "border-[#0b1b38]/15 text-[#0b1b38]/60 hover:border-[#1437ff]/40"
                : variant === "swiss"
                  ? `rounded-none border-[#0a0a0a] ${filter === value ? "bg-[#0a0a0a] text-white" : "text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white"}`
                  : filter === value ? "border-[#0a1a2f] bg-[#0a1a2f] text-white" : "border-[#0a1a2f]/15 text-[#0a1a2f]/60 hover:border-[#0a1a2f]/40"
          }`}>{label}</button>
        ))}
      </div>
    </div>
  );

  if (filtered.length === 0) {
    return (
      <div>
        {header}
        <div className={`mt-10 rounded-[1.5rem] border p-10 text-center text-sm leading-relaxed ${dark ? "border-white/10 bg-white/[0.03] text-white/50" : "border-[#0a1a2f]/10 bg-white/60 text-[#0a1a2f]/55"}`}>{empty}</div>
      </div>
    );
  }

  if (variant === "cinema") {
    return (
      <div>
        {header}
        <div className="lab-noscrollbar mt-10 flex snap-x gap-5 overflow-x-auto pb-2">
          {filtered.map((event) => {
            const open = selected === event.id;
            return (
              <button key={event.id} type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group w-[82vw] max-w-[23rem] shrink-0 snap-start overflow-hidden rounded-[1.5rem] border bg-[#081523] text-left transition-all duration-300 sm:w-[22rem] ${open ? "border-[#d6ff3f]/60" : "border-white/10 hover:border-white/30"}`}>
                <div className="relative h-40 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={event.image} alt={event.title} className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-[1.04]" />
                  <span className="absolute left-4 top-4 rounded-full bg-[#050b14]/70 px-3 py-1 font-display text-[0.6rem] font-700 uppercase tracking-[0.14em] text-[#d6ff3f] backdrop-blur">{event.categoryLabel}</span>
                </div>
                <div className="p-5">
                  <p className="font-display text-[0.65rem] font-700 uppercase tracking-[0.16em] text-[#d6ff3f]">{event.dateLabel}</p>
                  <h3 className="mt-1.5 font-display text-xl font-700 leading-tight text-white">{event.title}</h3>
                  <p className="mt-2 text-sm text-white/45">{event.city}, {event.country}</p>
                  <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden"><div className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/55">{event.venue && <p className="text-white/80">{event.venue}</p>}{event.description && <p className="mt-1">{event.description}</p>}</div></div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === "swiss") {
    return (
      <div>
        {header}
        <div className="mt-10 border-t-2 border-[#0a0a0a]">
          {filtered.map((event, index) => {
            const open = selected === event.id;
            return (
              <article key={event.id} className="border-b-2 border-[#0a0a0a]">
                <button type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 px-1 py-6 text-left transition-colors sm:grid-cols-[4rem_1fr_1fr_auto] sm:gap-6 sm:px-3 ${open ? "bg-[#1f3cff] text-white" : "hover:bg-[#0a0a0a] hover:text-white"}`}>
                  <span className={`font-display text-xs font-700 ${open ? "text-white/70" : "text-[#1f3cff]"}`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className="font-display text-2xl font-700 uppercase leading-[0.95] sm:text-3xl">{event.title}</span>
                  <span className="hidden text-sm opacity-65 sm:block">{event.dateLabel} — {event.city}, {event.country}</span>
                  <span>{open ? <Minus size={18} /> : <Plus size={18} />}</span>
                </button>
                <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden"><div className="grid gap-5 px-1 pb-7 sm:grid-cols-12 sm:px-20"><div className="sm:col-span-6"><p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-[#1f3cff] sm:hidden">{event.dateLabel}</p>{event.venue && <p className="font-display text-lg font-700">{event.venue}</p>}{event.description && <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#0a0a0a]/55">{event.description}</p>}</div><div className="relative aspect-[16/8] overflow-hidden bg-[#e9e9e4] sm:col-span-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={event.image} alt={event.title} className="h-full w-full object-cover" /></div></div></div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}
      <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((event) => {
          const open = selected === event.id;
          return (
            <button key={event.id} type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group overflow-hidden rounded-[1.5rem] border bg-white text-left transition-all duration-300 ${variant === "kinetic" ? (open ? "border-[#1437ff]/50 shadow-[0_28px_60px_-38px_rgba(20,55,255,0.45)]" : "border-[#0b1b38]/10 hover:border-[#1437ff]/30") : open ? "border-[#1f5cff]/50 shadow-[0_28px_60px_-38px_rgba(31,92,255,0.35)]" : "border-[#0a1a2f]/10 hover:border-[#1f5cff]/30"}`}>
              <div className="relative h-40 overflow-hidden bg-[#eaf1fb]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={event.image} alt={event.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="p-5 sm:p-6">
                <p className={`font-display text-[0.65rem] font-700 uppercase tracking-[0.16em] ${variant === "kinetic" ? "text-[#1437ff]" : "text-[#1f5cff]"}`}>{event.categoryLabel} · {event.dateLabel}</p>
                <h3 className="mt-2 font-display text-xl font-700 leading-tight text-[#0a1a2f] sm:text-2xl">{event.title}</h3>
                <p className="mt-1.5 text-sm text-[#0a1a2f]/50">{event.city}, {event.country}</p>
                <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden"><div className="mt-4 border-t border-[#0a1a2f]/10 pt-4 text-sm leading-relaxed text-[#0a1a2f]/55">{event.venue && <p className="font-600 text-[#0a1a2f]">{event.venue}</p>}{event.description && <p className="mt-1">{event.description}</p>}</div></div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
