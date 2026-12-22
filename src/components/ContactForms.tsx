"use client";

import { Fragment, useEffect, useState } from "react";
import { Building2, Megaphone, Minus, Plus, Users } from "lucide-react";
import EnquiryForm from "@/components/EnquiryForm";
import type { EnquiryType } from "@/lib/types";

const cards = [
  {
    key: "player" as const,
    hash: "#contact-players",
    icon: Users,
    title: "Players",
    text: "Questions about events or paddle testing?",
    cta: "Ask a question",
    formTitle: "Player enquiry",
  },
  {
    key: "brand" as const,
    hash: "#contact-brands",
    icon: Megaphone,
    title: "Brands",
    text: "Want your paddles on tour?",
    cta: "Brand enquiry",
    formTitle: "Brand enquiry",
  },
  {
    key: "club" as const,
    hash: "#contact-clubs",
    icon: Building2,
    title: "Clubs & organizers",
    text: "Host a demo at your venue.",
    cta: "Host a demo",
    formTitle: "Club & organizer enquiry",
  },
];

const hashMap: Record<string, EnquiryType> = {
  "#contact-players": "player",
  "#contact-brands": "brand",
  "#contact-clubs": "club",
};

export default function ContactForms() {
  const [active, setActive] = useState<EnquiryType | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const applyHash = () => {
      const key = hashMap[window.location.hash];
      if (key) setActive(key);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest?.("a[href^='#contact-']");
      if (!link) return;
      const key = hashMap[link.getAttribute("href") ?? ""];
      if (key) setActive(key);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const activeCard = cards.find((card) => card.key === active);

  const formPanel =
    active && activeCard ? (
      <div id="contact-form-panel" className="mt-0 md:mt-4">
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-line bg-ice px-5 py-3">
          <p className="font-display text-lg font-800 uppercase text-navy">
            {activeCard.formTitle}
          </p>
          <button
            type="button"
            onClick={() => setActive(null)}
            className="inline-flex items-center gap-1.5 text-sm font-600 text-brand transition-colors hover:text-brand-dark"
          >
            Close
            <Minus size={15} />
          </button>
        </div>
        <EnquiryForm key={active} type={active} />
      </div>
    ) : null;

  return (
    <div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const isActive = active === card.key;
          const button = (
            <button
              type="button"
              onClick={() => setActive(isActive ? null : card.key)}
              aria-expanded={isActive}
              aria-controls="contact-form-panel"
              className={`group rounded-2xl border p-5 text-left transition-colors ${
                isActive
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-white hover:border-brand/40"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive ? "bg-white/15 text-white" : "bg-ice text-brand"
                    }`}
                  >
                    <Icon size={20} />
                  </span>
                  <span
                    className={`font-display text-xl font-800 uppercase ${
                      isActive ? "text-white" : "text-navy"
                    }`}
                  >
                    {card.title}
                  </span>
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    isActive
                      ? "bg-white text-brand"
                      : `bg-brand text-white ${active === null ? "pulse-plus" : ""}`
                  }`}
                >
                  {isActive ? <Minus size={15} /> : <Plus size={15} />}
                </span>
              </span>
              <span
                className={`mt-1 block text-sm ${
                  isActive ? "text-white/80" : "text-muted"
                }`}
              >
                {card.text}
              </span>
              <span
                className={`mt-3 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] ${
                  isActive ? "text-white" : "text-brand"
                }`}
              >
                {isActive ? "Close form" : card.cta}
              </span>
            </button>
          );

          return (
            <Fragment key={card.key}>
              {button}
              {isMobile && isActive && formPanel}
            </Fragment>
          );
        })}
      </div>

      {!isMobile && formPanel}
    </div>
  );
}
