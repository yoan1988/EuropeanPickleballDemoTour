"use client";

import { useState } from "react";

export default function TourNoticeHeading({
  eyebrow,
  title,
  notice,
}: {
  eyebrow: string;
  title: string;
  notice: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="max-w-2xl">
      <span className="eyebrow">{eyebrow}</span>
      <div className="mt-3 flex items-start justify-between gap-4">
        <h3 className="display-section max-w-xl text-4xl text-navy sm:text-5xl">
          {title}
        </h3>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="tour-disclaimer"
          aria-label={notice}
          className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-2xl font-800 leading-none text-[#b7c0cc] transition-colors hover:bg-ice hover:text-muted"
        >
          !
        </button>
      </div>
      {open && (
        <p id="tour-disclaimer" className="mt-3 text-xs leading-relaxed text-muted">
          {notice}
        </p>
      )}
    </div>
  );
}
