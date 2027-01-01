"use client";

import { useEffect, useRef, useState } from "react";

export interface BrandComparisonCard {
  number: string;
  title: string;
  adsLabel: string;
  adsValue: string;
  ambassadorsLabel: string;
  ambassadorsValue: string;
  repsLabel: string;
  repsValue: string;
  tourLabel: string;
  tourValue: string;
}

export default function BrandComparisonCards({
  cards,
}: {
  cards: BrandComparisonCard[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const pulseIndex =
    cards.length === 0 ? -1 : Math.min(activeIndex + 1, cards.length - 1);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    let frame = 0;

    const update = () => {
      frame = 0;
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
    <div className="relative md:hidden">
      <div
        ref={scrollRef}
        className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 pt-5 no-scrollbar sm:mx-0 sm:px-0"
      >
        {cards.map((card, index) => (
          <article
            key={card.title}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            className={`w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl border border-line bg-white transition-colors ${
              pulseIndex === index ? "step-pulse relative z-10" : ""
            }`}
          >
            <div className="p-5">
              <span className="font-display text-sm font-700 tracking-[0.12em] text-brand-ink">
                {card.number}
              </span>
              <h3 className="mt-1 font-display text-2xl font-800 uppercase leading-tight text-navy">
                {card.title}
              </h3>
              <dl className="mt-4 space-y-2">
                <div className="rounded-xl bg-[#F1F3F5] px-3 py-2.5">
                  <dt className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-muted">
                    {card.adsLabel}
                  </dt>
                  <dd className="mt-1 text-sm leading-snug text-navy">
                    {card.adsValue}
                  </dd>
                </div>
                <div className="rounded-xl px-3 py-2.5">
                  <dt className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-muted">
                    {card.ambassadorsLabel}
                  </dt>
                  <dd className="mt-1 text-sm leading-snug text-navy">
                    {card.ambassadorsValue}
                  </dd>
                </div>
                <div className="rounded-xl bg-[#F1F3F5] px-3 py-2.5">
                  <dt className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-muted">
                    {card.repsLabel}
                  </dt>
                  <dd className="mt-1 text-sm leading-snug text-navy">
                    {card.repsValue}
                  </dd>
                </div>
                <div className="rounded-xl bg-[#52B1E8] px-3 py-2.5 text-white">
                  <dt className="font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-white">
                    {card.tourLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-600 leading-snug text-white">
                    {card.tourValue}
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
        {cards.map((card, index) => (
          <span
            key={card.title}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              activeIndex === index ? "w-5 bg-brand" : "w-1.5 bg-line"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
