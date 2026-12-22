"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";

export default function FormDisclosure({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openIfHash = () => {
      if (window.location.hash === `#${id}`) setOpen(true);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest?.(`a[href="#${id}"]`);
      if (link) setOpen(true);
    };
    openIfHash();
    window.addEventListener("hashchange", openIfHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", openIfHash);
      document.removeEventListener("click", onClick);
    };
  }, [id]);

  return (
    <div id={id} ref={ref} className="scroll-mt-24">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-white px-5 py-4 text-left transition-colors hover:border-brand/40"
      >
        <span>
          <span className="block font-display text-xl font-800 uppercase leading-tight text-navy">
            {title}
          </span>
          {subtitle && (
            <span className="mt-1 block text-sm text-muted">{subtitle}</span>
          )}
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
          {open ? <Minus size={18} /> : <Plus size={18} />}
        </span>
      </button>
      {open && (
        <div id={`${id}-panel`} className="mt-3">
          {children}
        </div>
      )}
    </div>
  );
}
