"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  BadgePercent,
  BookOpen,
  CalendarDays,
  FileText,
  Package,
  Receipt,
} from "lucide-react";

const steps = [
  {
    icon: Package,
    title: "1. Send your demo paddles",
    text: "Send demo paddles separately to each country where you want to participate. Each country has its own receiving hub and country manager; the tour team registers every model received at that country hub in your portal.",
    image: "/images/pickleball-paddles-brand-demo-kit.webp",
    alt: "Brand sending pickleball demo paddles to the tour",
  },
  {
    icon: BookOpen,
    title: "2. Publish approved content",
    text: "Only registered demo paddles can be listed. Add descriptions, up to 8 images, technical specifications and technologies & features. Every submission is reviewed by admin before going live.",
    image: "/images/pickleball-brand-portal-content-publishing.webp",
    alt: "Brand publishing paddle content from the portal",
  },
  {
    icon: BadgePercent,
    title: "3. Add attribution codes & optional offers",
    text: "Add an attribution code for tester emails plus optional public discount or perk offers. Discounts are never mandatory; your brand controls the code type. Players are always redirected to your own website to buy - the tour never sells paddles, processes orders or takes sales commissions.",
    image: "/images/pickleball-brand-discount-offers.webp",
    alt: "Brand managing promotional offers online",
  },
  {
    icon: CalendarDays,
    title: "4. Select your events",
    text: "Open your Schedule tab, open an event card and select the events you want to join. A selection is locked once clicked, so the tour team can plan demo collections.",
    image: "/images/pickleball-brand-event-selection.webp",
    alt: "Brand selecting pickleball tour events online",
  },
  {
    icon: Receipt,
    title: "5. Request your invoice",
    text: "Request an invoice for your selected events. Each event uses the participation fee for its region and category (Tournament or Club Demo). The tour team generates your quote PDF and confirms payment in your portal.",
    image: "/images/pickleball-event-invoice-payment.webp",
    alt: "Brand managing invoice payment online",
  },
  {
    icon: FileText,
    title: "6. Confirm payment & attend",
    text: "Download your quote and final invoice PDF from the Billing section. Once payment is confirmed, your participation is validated and your paddles join the event demo collection.",
    image: "/images/pickleball-demo-tour-brand-event-attendance.webp",
    alt: "Players sharing pickleball paddles at a demo event",
  },
];

export default function BrandHowItWorksSteps() {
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
    <div>
      <div
        ref={scrollRef}
        className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-3 no-scrollbar sm:mx-0 sm:px-0 md:mt-10 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 md:pt-0 xl:grid-cols-3"
      >
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <article
              key={step.title}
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
                  sizes="(max-width: 768px) 82vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover object-[center_30%]"
                />
              </div>
              <div className="p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-xl font-800 uppercase text-navy">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {step.text}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted md:hidden">
        Swipe to explore the 6 steps.
      </p>
    </div>
  );
}
