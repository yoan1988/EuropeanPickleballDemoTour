"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CalendarClock, Minus, Plus } from "lucide-react";

export default function StatusFollowUpCard({
  title,
  description,
  openLabel = "Update status",
  closeLabel = "Hide status",
  children,
}: {
  title: string;
  description?: string;
  openLabel?: string;
  closeLabel?: string;
  children: ReactNode;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      if (media.matches && detailsRef.current) detailsRef.current.open = true;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return (
    <details ref={detailsRef} className="group">
      <summary className="block cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-white p-5 text-navy transition-colors hover:border-brand/40 group-open:border-brand group-open:bg-brand group-open:text-white">
          <span className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ice text-brand-ink group-open:bg-white/15 group-open:text-white">
              <CalendarClock size={20} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl font-800 uppercase leading-tight text-navy group-open:text-white">
                {title}
              </span>
              {description && (
                <span className="mt-1 block text-sm text-muted group-open:text-white/80">
                  {description}
                </span>
              )}
              <span className="mt-3 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand-ink group-open:text-white">
                <span className="group-open:hidden">{openLabel}</span>
                <span className="hidden group-open:inline">{closeLabel}</span>
              </span>
            </span>
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white group-open:bg-white group-open:text-brand-ink">
            <Plus size={15} className="group-open:hidden" />
            <Minus size={15} className="hidden group-open:block" />
          </span>
        </span>
      </summary>
      <div className="mt-3 rounded-2xl border border-line bg-white p-5 shadow-soft">
        {children}
      </div>
    </details>
  );
}
