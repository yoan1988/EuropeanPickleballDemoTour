"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import type { LabEvent, LabFaqItem, LabStep } from "@/lib/lab-data";

/* ---------------- Reveal ---------------- */
export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={`lab-reveal ${className}`} style={{ "--lab-delay": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}

/* ---------------- Scroll progress ---------------- */
export function ScrollProgress({ barClass = "bg-[#d9ff4a]" }: { barClass?: string }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent">
      <div className={`h-full origin-left transition-transform duration-150 ${barClass}`} style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

/* ---------------- Cursor layers ---------------- */
export function CursorLayer({ mode }: { mode: "spotlight" | "ball" | "cross" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (event: PointerEvent) => {
      el.style.setProperty("--cx", `${event.clientX}px`);
      el.style.setProperty("--cy", `${event.clientY}px`);
    };
    const over = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (mode === "ball" && target?.closest?.("a, button, [role='button']")) el.classList.add("is-hover");
      else el.classList.remove("is-hover");
    };
    window.addEventListener("pointermove", move, { passive: true });
    if (mode === "ball") window.addEventListener("pointerover", over, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (mode === "ball") window.removeEventListener("pointerover", over);
    };
  }, [mode]);
  if (mode === "spotlight") return <div ref={ref} className="lab-cursor-glow" aria-hidden="true" />;
  if (mode === "ball") return <div ref={ref} className="lab-cursor-ball" aria-hidden="true" />;
  return <div ref={ref} className="lab-cursor-cross" aria-hidden="true" />;
}

/* ---------------- Cycling region headline ---------------- */
export function RegionHeadline({
  template,
  regions,
  className = "",
  regionClassName = "",
}: {
  template: string;
  regions: string[];
  className?: string;
  regionClassName?: string;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (regions.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % regions.length), 2300);
    return () => window.clearInterval(timer);
  }, [regions.length]);
  const parts = template.split("{region}");
  if (parts.length === 1) return <span className={className}>{template}</span>;
  return (
    <span className={className}>
      {parts[0]}
      <span key={regions[index] ?? index} className={`lab-region-in ${regionClassName}`}>
        {regions[index] ?? ""}
      </span>
      {parts.slice(1).join("{region}")}
    </span>
  );
}

/* ---------------- Interactive steps ---------------- */
export function LabSteps({ variant, steps }: { variant: "editorial" | "neon" | "cards" | "grid"; steps: LabStep[] }) {
  const [active, setActive] = useState(0);
  const current = steps[active] ?? steps[0];

  if (variant === "editorial") {
    return (
      <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border-2 border-[#101114] bg-[#e7e2d8]">
            {steps.map((step, index) => (
              <div key={step.number} className={`absolute inset-0 transition-all duration-700 ${index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={step.image} alt={step.alt} className="h-full w-full object-cover" />
              </div>
            ))}
            <div className="absolute left-5 top-5 rounded-full border-2 border-[#101114] bg-[#d9ff4a] px-4 py-1.5 font-display text-lg font-800">
              {current.number} / 04
            </div>
            <div className="absolute bottom-5 right-5 max-w-[16rem] rounded-2xl border-2 border-[#101114] bg-[#f7f4ee]/95 p-4 text-sm font-600 text-[#101114] shadow-[4px_4px_0_#101114] backdrop-blur">
              {current.text}
            </div>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="divide-y-2 divide-[#101114] border-y-2 border-[#101114]">
            {steps.map((step, index) => {
              const isActive = index === active;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={isActive}
                  className={`group flex w-full items-start gap-4 px-4 py-5 text-left transition-colors sm:px-6 ${isActive ? "bg-[#101114] text-[#f7f4ee]" : "bg-transparent text-[#101114] hover:bg-[#ece7dc]"}`}
                >
                  <span className={`font-display text-2xl font-800 leading-none ${isActive ? "text-[#d9ff4a]" : "text-[#1746ff]"}`}>{step.number}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-2xl font-800 uppercase leading-none sm:text-3xl">{step.title}</span>
                    <span className={`mt-1 block text-sm leading-relaxed ${isActive ? "text-[#f7f4ee]/70" : "text-[#5c5b56]"}`}>{step.text}</span>
                  </span>
                  <span className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-transform ${isActive ? "translate-x-0 border-[#d9ff4a] text-[#d9ff4a]" : "border-[#101114] text-[#101114] group-hover:translate-x-1"}`}>→</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "neon") {
    return (
      <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-5">
          {steps.map((step, index) => {
            const isActive = index === active;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={isActive}
                className={`group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 sm:p-5 ${isActive ? "border-[#d6ff3f] bg-[#d6ff3f] text-[#07110f] shadow-[0_0_45px_-12px_rgba(214,255,63,0.7)]" : "border-white/12 bg-white/[0.03] text-[#f4f7ff] hover:border-white/30 hover:bg-white/[0.07]"}`}
              >
                <span className={`font-display text-3xl font-800 leading-none ${isActive ? "text-[#07110f]" : "text-[#d6ff3f]"}`}>{step.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-800 uppercase leading-none sm:text-2xl">{step.title}</span>
                  <span className={`mt-1 block text-sm leading-relaxed ${isActive ? "text-[#07110f]/75" : "text-[#f4f7ff]/55"}`}>{step.text}</span>
                </span>
                <span className={`h-2 w-2 shrink-0 rounded-full ${isActive ? "bg-[#07110f]" : "bg-white/25"}`} />
              </button>
            );
          })}
        </div>
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/15 bg-[#0b1728] p-2">
            <div className="relative h-full w-full overflow-hidden rounded-[1.6rem]">
              {steps.map((step, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={step.number} src={step.image} alt={step.alt} className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${index === active ? "scale-100 opacity-100" : "scale-110 opacity-0"}`} />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-[#050b14] via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-xs font-700 uppercase tracking-[0.24em] text-[#d6ff3f]">{current.number} — {current.title}</p>
                  <p className="mt-1 max-w-lg text-sm leading-relaxed text-white/80">{current.text}</p>
                </div>
                <div className="flex gap-1.5">
                  {steps.map((step, index) => (
                    <button key={step.number} type="button" aria-label={`Step ${step.number}`} onClick={() => setActive(index)} className={`h-1.5 rounded-full transition-all ${index === active ? "w-8 bg-[#d6ff3f]" : "w-3 bg-white/30"}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    const colors = ["bg-[#ff5a36] text-white", "bg-[#1f4bff] text-white", "bg-[#ffd447] text-[#161616]", "bg-[#161616] text-[#fff4df]"];
    return (
      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => {
          const isActive = index === active;
          return (
            <button
              key={step.number}
              type="button"
              onClick={() => setActive(index)}
              aria-pressed={isActive}
              className={`group relative flex flex-col overflow-hidden rounded-[2rem] border-[3px] border-[#161616] text-left transition-all duration-300 ${colors[index % colors.length]} ${isActive ? "-translate-y-2 shadow-[10px_10px_0_#161616]" : "shadow-[5px_5px_0_#161616] hover:-translate-y-1"}`}
            >
              <div className="flex items-center justify-between px-5 pt-5">
                <span className="font-display text-4xl font-800 leading-none">{step.number}</span>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-current transition-transform ${isActive ? "rotate-45" : "group-hover:rotate-90"}`}>
                  <Plus size={16} />
                </span>
              </div>
              <div className="px-5 pb-5 pt-4">
                <h3 className="font-display text-2xl font-800 uppercase leading-none sm:text-3xl">{step.title}</h3>
                <p className="mt-2 text-sm font-500 leading-relaxed opacity-80">{step.text}</p>
              </div>
              <div className={`grid transition-all duration-500 ${isActive ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className="relative mx-5 mb-5 aspect-[4/3] overflow-hidden rounded-2xl border-2 border-[#161616] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={step.image} alt={step.alt} className="h-full w-full object-cover" />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:items-stretch">
      <div className="grid grid-cols-2 gap-0 border-2 border-[#0a0a0a] lg:col-span-7">
        {steps.map((step, index) => {
          const isActive = index === active;
          return (
            <button
              key={step.number}
              type="button"
              onClick={() => setActive(index)}
              aria-pressed={isActive}
              className={`group relative min-h-[12rem] border-b-2 border-r-2 border-[#0a0a0a] p-5 text-left transition-colors last:border-b-0 sm:min-h-[15rem] sm:p-6 ${isActive ? "bg-[#1f3cff] text-white" : "bg-[#f8f8f5] text-[#0a0a0a] hover:bg-[#ff4d00] hover:text-white"}`}
            >
              <span className={`font-display text-5xl font-800 leading-none sm:text-7xl ${isActive ? "text-white" : "text-[#0a0a0a]"}`}>{step.number}</span>
              <span className="mt-4 block font-display text-2xl font-800 uppercase leading-none sm:text-3xl">{step.title}</span>
              <span className={`mt-2 block text-sm leading-relaxed ${isActive ? "text-white/80" : "text-[#0a0a0a]/65 group-hover:text-white/80"}`}>{step.text}</span>
              <span className="absolute right-4 top-4 font-display text-xs font-700 uppercase tracking-[0.16em]">{isActive ? "● ACTIVE" : "○"}</span>
            </button>
          );
        })}
      </div>
      <div className="relative min-h-[22rem] overflow-hidden border-2 border-[#0a0a0a] bg-[#0a0a0a] lg:col-span-5">
        {steps.map((step, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={step.number} src={step.image} alt={step.alt} className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
        ))}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/70 to-transparent p-5">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#ff4d00]">STEP {current.number}</p>
            <p className="mt-1 font-display text-2xl font-800 uppercase leading-none text-white">{current.title}</p>
          </div>
          <span className="font-display text-5xl font-800 leading-none text-white/25">{current.number}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Interactive FAQ ---------------- */
export function LabFaq({
  variant,
  items,
  eyebrow,
  title,
  showLabel,
  hideLabel,
}: {
  variant: "editorial" | "dark" | "cards" | "rows";
  items: LabFaqItem[];
  eyebrow: string;
  title: string;
  showLabel: string;
  hideLabel: string;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const dark = variant === "dark";

  if (variant === "cards") {
    return (
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <span className="inline-flex rounded-full border-2 border-[#161616] bg-[#ffd447] px-4 py-1.5 font-display text-xs font-800 uppercase tracking-[0.16em] text-[#161616]">{eyebrow}</span>
          <h2 className="mt-4 font-display text-4xl font-800 uppercase leading-[0.92] text-[#161616] sm:text-5xl">{title}</h2>
          <div className="mt-6 hidden h-24 w-24 rounded-full border-[3px] border-[#161616] bg-[#ff5a36] shadow-[5px_5px_0_#161616] lg:block" />
        </div>
        <div className="space-y-4 lg:col-span-8">
          {items.map((item, index) => {
            const isOpen = open === index;
            const palette = ["bg-[#ff5a36] text-white", "bg-[#1f4bff] text-white", "bg-[#ffd447] text-[#161616]", "bg-[#161616] text-[#fff4df]", "bg-[#ff5a36] text-white", "bg-[#1f4bff] text-white"];
            return (
              <article key={item.question} className={`overflow-hidden rounded-[1.75rem] border-[3px] border-[#161616] transition-all ${isOpen ? "shadow-[7px_7px_0_#161616]" : "shadow-[4px_4px_0_#161616]"}`}>
                <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className="flex w-full items-center gap-4 bg-white p-5 text-left">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] font-display text-lg font-800 ${palette[index % palette.length]}`}>{index + 1}</span>
                  <span className="min-w-0 flex-1 font-display text-xl font-800 uppercase leading-tight text-[#161616] sm:text-2xl">{item.question}</span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#161616] bg-[#fff4df] text-[#161616]">{isOpen ? <Minus size={17} /> : <Plus size={17} />}</span>
                </button>
                <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <div className="border-t-2 border-[#161616] bg-[#fff4df] px-5 py-4 text-sm leading-relaxed text-[#161616]/80 sm:pl-19">
                      {item.answer}
                      <p className="mt-2 font-display text-[0.7rem] font-700 uppercase tracking-[0.14em] text-[#161616]/50">{isOpen ? hideLabel : showLabel}</p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === "rows") {
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#0a0a0a] pb-5">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.24em] text-[#1f3cff]">{eyebrow}</p>
            <h2 className="mt-2 max-w-2xl font-display text-4xl font-800 uppercase leading-[0.9] text-[#0a0a0a] sm:text-6xl">{title}</h2>
          </div>
          <span className="font-display text-sm font-700 uppercase tracking-[0.16em] text-[#0a0a0a]/50">01 — 06</span>
        </div>
        <div className="divide-y-2 divide-[#0a0a0a] border-b-2 border-[#0a0a0a]">
          {items.map((item, index) => {
            const isOpen = open === index;
            return (
              <article key={item.question}>
                <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className={`group grid w-full grid-cols-[auto_1fr_auto] items-start gap-4 px-2 py-5 text-left transition-colors sm:gap-6 sm:px-4 ${isOpen ? "bg-[#1f3cff] text-white" : "hover:bg-[#0a0a0a] hover:text-white"}`}>
                  <span className={`font-display text-xl font-800 ${isOpen ? "text-[#ff4d00]" : "text-[#1f3cff] group-hover:text-[#ff4d00]"}`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className="font-display text-xl font-800 uppercase leading-tight sm:text-3xl">{item.question}</span>
                  <span className="flex h-8 w-8 items-center justify-center border-2 border-current">{isOpen ? <Minus size={16} /> : <Plus size={16} />}</span>
                </button>
                <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <p className="max-w-3xl px-2 pb-6 text-sm leading-relaxed text-[#0a0a0a]/70 sm:pl-14 sm:px-4">{item.answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <span className={`inline-flex items-center gap-2 font-display text-xs font-700 uppercase tracking-[0.2em] ${dark ? "text-[#d6ff3f]" : "text-[#1746ff]"}`}>
          <span className="h-2 w-2 rounded-full bg-current" /> {eyebrow}
        </span>
        <h2 className={`mt-4 font-display text-4xl font-800 uppercase leading-[0.92] sm:text-5xl ${dark ? "text-white" : "text-[#101114]"}`}>{title}</h2>
        <p className={`mt-4 max-w-xs text-sm leading-relaxed ${dark ? "text-white/50" : "text-[#5c5b56]"}`}>{showLabel} / {hideLabel}</p>
      </div>
      <div className={`lg:col-span-8 ${dark ? "divide-y divide-white/12 border-y border-white/12" : "divide-y-2 divide-[#101114] border-y-2 border-[#101114]"}`}>
        {items.map((item, index) => {
          const isOpen = open === index;
          return (
            <article key={item.question}>
              <button type="button" onClick={() => setOpen(isOpen ? null : index)} aria-expanded={isOpen} className="flex w-full items-start gap-4 py-5 text-left">
                <span className={`mt-0.5 font-display text-sm font-800 ${dark ? "text-[#d6ff3f]" : "text-[#1746ff]"}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className={`min-w-0 flex-1 font-display text-xl font-800 uppercase leading-tight sm:text-2xl ${dark ? "text-white" : "text-[#101114]"}`}>{item.question}</span>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${dark ? (isOpen ? "border-[#d6ff3f] bg-[#d6ff3f] text-[#07110f]" : "border-white/25 text-white") : (isOpen ? "border-[#101114] bg-[#101114] text-[#f7f4ee]" : "border-[#101114] text-[#101114]")}`}>{isOpen ? <Minus size={15} /> : <Plus size={15} />}</span>
              </button>
              <div className={`grid transition-all duration-500 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <p className={`max-w-2xl pb-6 pl-9 pr-8 text-sm leading-relaxed ${dark ? "text-white/60" : "text-[#5c5b56]"}`}>{item.answer}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Interactive schedule ---------------- */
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
  variant: "editorial" | "neon" | "cards" | "table";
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
  const filtered = events.filter((event) => {
    if (filter === "all") return true;
    if (filter === "tournament") return event.category !== "CLUB_DEMO";
    return event.category === "CLUB_DEMO";
  });
  const filterLabels: [typeof filter, string][] = [["all", allEvents], ["tournament", tournaments], ["club", clubDemos]];

  const emptyState = (
    <div className={`mt-8 rounded-3xl border p-8 text-center text-sm leading-relaxed ${variant === "neon" ? "border-white/12 bg-white/[0.03] text-white/65" : variant === "cards" ? "border-[3px] border-dashed border-[#161616] bg-white text-[#161616] shadow-[5px_5px_0_#161616]" : variant === "table" ? "border-2 border-dashed border-[#0a0a0a] text-[#0a0a0a]/65" : "border-2 border-dashed border-[#101114] text-[#101114]/65"}`}>
      {empty}
    </div>
  );

  const filterBar = (
    <div className={`mt-7 flex flex-wrap items-center gap-2 ${variant === "neon" ? "" : ""}`}>
      {filterLabels.map(([value, label]) => (
        <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-full border px-4 py-2 font-display text-xs font-700 uppercase tracking-[0.1em] transition-colors ${
          variant === "neon"
            ? filter === value ? "border-[#d6ff3f] bg-[#d6ff3f] text-[#07110f]" : "border-white/15 text-white/65 hover:border-white/40 hover:text-white"
            : variant === "cards"
              ? `border-2 border-[#161616] ${filter === value ? "bg-[#161616] text-[#fff4df]" : "bg-white text-[#161616] hover:bg-[#ffd447]"}`
              : variant === "table"
                ? `rounded-none border-2 border-[#0a0a0a] ${filter === value ? "bg-[#0a0a0a] text-white" : "bg-transparent text-[#0a0a0a] hover:bg-[#1f3cff] hover:text-white"}`
                : filter === value ? "border-[#101114] bg-[#101114] text-[#f7f4ee]" : "border-[#101114] text-[#101114] hover:bg-[#d9ff4a]"
        }`}>{label}</button>
      ))}
    </div>
  );

  if (variant === "neon") {
    return (
      <div>
        {filterBar}
        {filtered.length === 0 ? emptyState : (
          <div className="lab-noscrollbar mt-7 flex snap-x gap-4 overflow-x-auto pb-3">
            {filtered.map((event) => {
              const open = selected === event.id;
              return (
                <button key={event.id} type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group relative min-h-[20rem] w-[82vw] max-w-[24rem] shrink-0 snap-start overflow-hidden rounded-[1.75rem] border p-5 text-left transition-all duration-300 sm:w-[23rem] ${open ? "border-[#d6ff3f] bg-[#0e1f33] shadow-[0_0_55px_-18px_rgba(214,255,63,0.6)]" : "border-white/12 bg-white/[0.035] hover:border-white/35"}`}>
                  <div className="relative h-36 overflow-hidden rounded-2xl bg-[#0b1728]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={event.image} alt={event.title} className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-[#050b14]/80 px-3 py-1 font-display text-[0.65rem] font-700 uppercase tracking-[0.14em] text-[#d6ff3f] backdrop-blur">{event.categoryLabel}</span>
                  </div>
                  <p className="mt-4 font-display text-xs font-700 uppercase tracking-[0.18em] text-[#d6ff3f]">{event.dateLabel}</p>
                  <h3 className="mt-1 font-display text-2xl font-800 uppercase leading-none text-white">{event.title}</h3>
                  <p className="mt-2 text-sm text-white/55">{event.city}, {event.country}</p>
                  <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <div className="mt-4 border-t border-white/12 pt-3 text-sm leading-relaxed text-white/65">
                        {event.venue && <p className="font-600 text-white/85">{event.venue}</p>}
                        {event.description && <p className="mt-1">{event.description}</p>}
                      </div>
                    </div>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-display text-xs font-700 uppercase tracking-[0.12em] text-[#d6ff3f]">{open ? "Close details" : "View details"} <span className="transition-transform group-hover:translate-x-1">→</span></span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <span className="inline-flex rounded-full border-2 border-[#161616] bg-[#1f4bff] px-4 py-1 font-display text-xs font-800 uppercase tracking-[0.16em] text-white">{eyebrow}</span>
            <h2 className="mt-3 font-display text-4xl font-800 uppercase leading-[0.92] text-[#161616] sm:text-5xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#161616]/65">{text}</p>
          </div>
          {filterBar}
        </div>
        {filtered.length === 0 ? emptyState : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((event, index) => {
              const open = selected === event.id;
              const bg = ["bg-[#ff5a36]", "bg-[#1f4bff]", "bg-[#ffd447]"][index % 3];
              return (
                <button key={event.id} type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group flex flex-col overflow-hidden rounded-[2rem] border-[3px] border-[#161616] bg-white text-left transition-all duration-300 ${open ? "-translate-y-2 shadow-[10px_10px_0_#161616]" : "shadow-[5px_5px_0_#161616] hover:-translate-y-1"}`}>
                  <div className={`flex items-center justify-between p-4 text-white ${bg}`}>
                    <span className="font-display text-xs font-800 uppercase tracking-[0.16em]">{event.categoryLabel}</span>
                    <span className="font-display text-lg font-800">{event.dateLabel}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-2xl font-800 uppercase leading-none text-[#161616]">{event.title}</h3>
                    <p className="mt-2 text-sm font-600 text-[#161616]/70">{event.city}, {event.country}</p>
                    <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <div className="overflow-hidden">
                        <div className="mt-3 border-t-2 border-[#161616]/15 pt-3 text-sm leading-relaxed text-[#161616]/70">
                          {event.venue && <p className="font-600 text-[#161616]">{event.venue}</p>}
                          {event.description && <p className="mt-1">{event.description}</p>}
                        </div>
                      </div>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#1f4bff]">{open ? "Close details" : "View details"} →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.22em] text-[#1f3cff]">{eyebrow}</p>
            <h2 className="mt-2 font-display text-4xl font-800 uppercase leading-[0.9] text-[#0a0a0a] sm:text-5xl">{title}</h2>
            <p className="mt-2 text-sm text-[#0a0a0a]/60">{text}</p>
          </div>
          {filterBar}
        </div>
        {filtered.length === 0 ? emptyState : (
          <div className="mt-8 border-2 border-[#0a0a0a]">
            {filtered.map((event, index) => {
              const open = selected === event.id;
              return (
                <article key={event.id} className="border-b-2 border-[#0a0a0a] last:border-b-0">
                  <button type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group grid w-full grid-cols-1 items-center gap-3 p-4 text-left transition-colors sm:grid-cols-12 sm:px-6 ${open ? "bg-[#1f3cff] text-white" : "hover:bg-[#0a0a0a] hover:text-white"}`}>
                    <span className={`font-display text-sm font-700 sm:col-span-2 ${open ? "text-[#ff4d00]" : "text-[#1f3cff] group-hover:text-[#ff4d00]"}`}>{String(index + 1).padStart(2, "0")} / {event.categoryLabel}</span>
                    <span className="font-display text-xl font-800 uppercase leading-none sm:col-span-4 sm:text-2xl">{event.title}</span>
                    <span className="text-sm opacity-75 sm:col-span-3">{event.dateLabel}</span>
                    <span className="text-sm opacity-75 sm:col-span-2">{event.city}, {event.country}</span>
                    <span className="flex justify-end sm:col-span-1">{open ? <Minus size={18} /> : <Plus size={18} />}</span>
                  </button>
                  <div className={`grid bg-[#ff4d00] text-white transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <div className="grid gap-3 border-t-2 border-[#0a0a0a] px-5 py-5 text-sm sm:grid-cols-2 sm:px-14">
                        <div>
                          {event.venue && <p className="font-display text-lg font-800 uppercase">{event.venue}</p>}
                          {event.description && <p className="mt-1 max-w-xl leading-relaxed text-white/85">{event.description}</p>}
                        </div>
                        {event.brands.length > 0 && <p className="text-white/80"><span className="font-700 uppercase">Brands:</span> {event.brands.map((brand) => brand.name).join(", ")}</p>}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="font-display text-xs font-700 uppercase tracking-[0.2em] text-[#1746ff]">{eyebrow}</span>
          <h2 className="mt-2 font-display text-4xl font-800 uppercase leading-[0.92] text-[#101114] sm:text-5xl">{title}</h2>
          <p className="mt-2 text-base text-[#5c5b56]">{text}</p>
        </div>
        {filterBar}
      </div>
      {filtered.length === 0 ? emptyState : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => {
            const open = selected === event.id;
            return (
              <button key={event.id} type="button" onClick={() => setSelected(open ? null : event.id)} aria-expanded={open} className={`group flex flex-col overflow-hidden rounded-[1.75rem] border-2 border-[#101114] bg-[#f7f4ee] text-left transition-all duration-300 ${open ? "shadow-[8px_8px_0_#1746ff]" : "hover:-translate-y-1 hover:shadow-[6px_6px_0_#101114]"}`}>
                <div className="relative h-40 overflow-hidden bg-[#e7e2d8]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={event.image} alt={event.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute left-4 top-4 rounded-full border-2 border-[#101114] bg-[#d9ff4a] px-3 py-1 font-display text-[0.68rem] font-800 uppercase tracking-[0.1em] text-[#101114]">{event.categoryLabel}</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-[#1746ff]">{event.dateLabel}</p>
                  <h3 className="mt-1 font-display text-2xl font-800 uppercase leading-none text-[#101114]">{event.title}</h3>
                  <p className="mt-2 text-sm text-[#5c5b56]">{event.city}, {event.country}</p>
                  <div className={`grid transition-all duration-500 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <div className="mt-3 border-t-2 border-[#101114] pt-3 text-sm leading-relaxed text-[#5c5b56]">
                        {event.venue && <p className="font-600 text-[#101114]">{event.venue}</p>}
                        {event.description && <p className="mt-1">{event.description}</p>}
                      </div>
                    </div>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-display text-xs font-800 uppercase tracking-[0.12em] text-[#1746ff]">{open ? "Close details" : "View details"} <span className="transition-transform group-hover:translate-x-1">→</span></span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
