"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export interface BrandLogoItem {
  id: string;
  name: string;
  logo: string | null;
}

export default function BrandLogoFader({ brands }: { brands: BrandLogoItem[] }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (brands.length === 0) return;
    if (brands.length === 1) {
      let timeout = 0;
      const timer = window.setInterval(() => {
        setVisible(false);
        timeout = window.setTimeout(() => setVisible(true), 500);
      }, 1000);
      return () => {
        window.clearInterval(timer);
        window.clearTimeout(timeout);
      };
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % brands.length);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [brands.length]);

  const active = brands[index] ?? brands[0];
  if (!active) return null;

  return (
    <div
      className="relative h-64 w-full sm:h-80"
      role="img"
      aria-label={active.name}
    >
      {brands.map((brand, i) => (
        <div
          key={brand.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 ease-in-out ${
            i === index && visible ? "opacity-100" : "opacity-0"
          }`}
        >
          {brand.logo ? (
            <Image
              src={brand.logo}
              alt={brand.name}
              width={960}
              height={384}
              priority={i === 0}
              className="h-auto max-h-full w-auto max-w-full object-contain"
            />
          ) : (
            <span className="font-display text-5xl font-800 uppercase tracking-[0.06em] text-navy sm:text-7xl">
              {brand.name}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
