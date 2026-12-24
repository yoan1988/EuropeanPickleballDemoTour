"use client";

import { useState } from "react";
import { HelpCircle, Minus, Plus } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

export default function FaqSection({
  eyebrow,
  title,
  items,
  showLabel,
  hideLabel,
}: {
  eyebrow: string;
  title: string;
  items: FaqItem[];
  showLabel: string;
  hideLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <section id="faq" className="section bg-white">
      <div className="container-page">
        <div className="max-w-2xl">
          <span className="eyebrow">{eyebrow}</span>
          <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
            {title}
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => {
            const isActive = active === index;
            return (
              <article
                key={item.question}
                className={isActive ? "md:col-span-2 lg:col-span-3" : ""}
              >
                <button
                  type="button"
                  onClick={() => setActive(isActive ? null : index)}
                  aria-expanded={isActive}
                  aria-controls={`faq-answer-${index}`}
                  className={`block h-full w-full rounded-2xl border p-5 text-left transition-colors ${
                    isActive
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white hover:border-brand/40"
                  }`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isActive ? "bg-white/15 text-white" : "bg-ice text-brand"
                        }`}
                      >
                        <HelpCircle size={20} />
                      </span>
                      <span
                        className={`font-display text-xl font-800 uppercase leading-tight ${
                          isActive ? "text-white" : "text-navy"
                        }`}
                      >
                        {item.question}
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
                  {isActive && (
                    <span
                      id={`faq-answer-${index}`}
                      className="mt-4 block border-t border-white/20 pt-4 text-sm leading-relaxed text-white/85 sm:pl-[3.25rem]"
                    >
                      {item.answer}
                    </span>
                  )}
                  <span
                    className={`mt-3 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] ${
                      isActive ? "text-white" : "text-brand"
                    }`}
                  >
                    {isActive ? hideLabel : showLabel}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
