"use client";

import { useState } from "react";
import Image from "next/image";

export default function FoundingCohortSection({
  title,
  text,
  tourText,
  imageAlt,
  notice,
}: {
  title: string;
  text: string;
  tourText?: string;
  imageAlt: string;
  notice: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section id="schedule" className="section bg-white">
      <div id="founding-cohort" className="container-page">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="max-w-2xl">
              <div className="flex items-start justify-between gap-4">
                <h2 className="display-section max-w-xl text-4xl text-navy sm:text-5xl">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen((value) => !value)}
                  aria-expanded={open}
                  aria-controls="founding-cohort-disclaimer"
                  aria-label={notice}
                  className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-2xl font-800 leading-none text-muted transition-colors hover:bg-ice hover:text-muted"
                >
                  !
                </button>
              </div>
              {open && (
                <p
                  id="founding-cohort-disclaimer"
                  className="mt-3 text-xs leading-relaxed text-muted"
                >
                  {notice}
                </p>
              )}
            </div>
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
              {text}
            </p>
            {tourText && (
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
                {tourText}
              </p>
            )}
          </div>
          <div className="lg:col-span-5">
            <div className="relative mx-auto aspect-square w-full max-w-[520px] md:max-w-[260px]">
              <Image
                src="/images/app-tour-ppa-tour-pickleball-logo-bicolor.webp"
                alt={imageAlt}
                fill
                sizes="(max-width: 768px) 100vw, 260px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
