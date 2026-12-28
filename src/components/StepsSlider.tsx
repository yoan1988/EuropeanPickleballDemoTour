"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export interface Step {
  number: string;
  title: string;
  text: string;
  image: string;
  alt: string;
}

export default function StepsSlider({ steps }: { steps: Step[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const pulseIndex =
    steps.length === 0 ? -1 : Math.min(activeIndex + 1, steps.length - 1);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      setIsMobile(mobile);
      if (!mobile) return;
      const containerRect = container.getBoundingClientRect();
      const center = containerRect.left + containerRect.width / 2;
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      cardRefs.current.forEach((el, index) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const distance = Math.abs(cardCenter - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });
      setActiveIndex(bestIndex);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative">
    <div
      ref={scrollRef}
      className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 pt-5 no-scrollbar sm:mx-0 sm:px-0 md:mt-10 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 md:pt-0 lg:grid-cols-4"
    >
      {steps.map((step, index) => (
        <article
          key={step.number}
          ref={(el) => {
            cardRefs.current[index] = el;
          }}
          className={`w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40 sm:w-[62%] md:w-auto md:shrink ${
            isMobile && pulseIndex === index ? "step-pulse relative z-10" : ""
          }`}
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-ice">
            <Image
              src={step.image}
              alt={step.alt}
              fill
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              sizes="(max-width: 768px) 82vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover object-[center_30%]"
            />
          </div>
          <div className="p-5">
            <span className="font-display text-sm font-700 tracking-[0.12em] text-brand-ink">
              {step.number}
            </span>
            <h3 className="mt-1 font-display text-2xl font-800 uppercase text-navy">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {step.text}
            </p>
          </div>
        </article>
      ))}
    </div>
    <div className="mt-4 flex items-center justify-center gap-1.5 md:hidden" aria-hidden="true">
      {steps.map((step, index) => (
        <span
          key={step.number}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            activeIndex === index ? "w-5 bg-brand" : "w-1.5 bg-line"
          }`}
        />
      ))}
    </div>
    </div>
  );
}
