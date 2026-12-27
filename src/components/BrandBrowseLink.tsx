"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function BrandBrowseLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Link
      ref={ref}
      href={href}
      className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-navy transition-colors hover:text-brand"
    >
      <span className="relative inline-block">
        {label}
        <span
          aria-hidden="true"
          style={{ transform: visible ? "scaleX(1)" : "scaleX(0.12)" }}
          className="pointer-events-none absolute -bottom-1 left-0 h-[2px] w-full origin-left bg-ball transition-transform duration-[1400ms] ease-out motion-reduce:transition-none"
        />
      </span>
      <ArrowRight size={15} />
    </Link>
  );
}
