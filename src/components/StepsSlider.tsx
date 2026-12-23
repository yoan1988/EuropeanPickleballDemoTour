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
  const [pulse, setPulse] = useState<number[]>([]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      if (!isMobile) {
        setPulse((prev) => (prev.length ? [] : prev));
        return;
      }
      const containerRect = container.getBoundingClientRect();
      const rightSideStart = containerRect.left + containerRect.width * 0.35;
      const next: number[] = [];
      cardRefs.current.forEach((el, index) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const visible =
          rect.right > containerRect.left + 8 &&
          rect.left < containerRect.right - 8;
        const onRightSide = rect.left > rightSideStart;
        if (visible && onRightSide) next.push(index);
      });
      setPulse((prev) =>
        prev.length === next.length && prev.every((value, i) => value === next[i])
          ? prev
          : next,
      );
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
    <div
      ref={scrollRef}
      className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-3 no-scrollbar sm:mx-0 sm:px-0 md:mt-10 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 md:pt-0 lg:grid-cols-4"
    >
      {steps.map((step, index) => (
        <article
          key={step.number}
          ref={(el) => {
            cardRefs.current[index] = el;
          }}
          className={`w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40 sm:w-[62%] md:w-auto md:shrink ${
            pulse.includes(index) ? "step-pulse" : ""
          }`}
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-ice">
            <Image
              src={step.image}
              alt={step.alt}
              fill
              sizes="(max-width: 768px) 82vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover object-[center_30%]"
            />
          </div>
          <div className="p-5">
            <span className="font-display text-sm font-700 tracking-[0.12em] text-brand">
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
  );
}
