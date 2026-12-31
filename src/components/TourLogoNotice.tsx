"use client";

import { useState } from "react";
import Image from "next/image";
import { Info } from "lucide-react";

export default function TourLogoNotice({
  imageAlt,
  notice,
}: {
  imageAlt: string;
  notice: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-square w-full max-w-[250px] overflow-hidden rounded-2xl bg-white p-4">
        <Image
          src="/images/app-tour-ppa-tour-pickleball-logo-bicolor.webp"
          alt={imageAlt}
          fill
          sizes="(max-width: 1024px) 60vw, 250px"
          className="object-contain p-3"
        />
      </div>
      <div className="mt-4 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="brands-tour-disclaimer"
          aria-label={notice}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 text-[#52B1E8] transition-colors hover:bg-white/10"
        >
          <Info size={16} strokeWidth={2.5} />
        </button>
        {open && (
          <p
            id="brands-tour-disclaimer"
            className="mt-3 max-w-xs text-center text-xs leading-relaxed text-white/75"
          >
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}
