"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";

const links = [
  { label: "Home", href: "#home" },
  { label: "The Concept", href: "#concept" },
  { label: "For Players", href: "#for-players" },
  { label: "For Brands", href: "#for-brands" },
  { label: "For Clubs", href: "#for-clubs" },
  { label: "Schedule", href: "#schedule" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const hrefFor = (hash: string) => (pathname === "/" ? hash : `/${hash}`);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-white">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-[4.5rem]">
        <a
          href={hrefFor("#home")}
          className="shrink-0 rounded-lg"
          aria-label="European Pickleball Demo Tour — home"
          onClick={() => setOpen(false)}
        >
          <Logo />
        </a>

        <nav
          className="hidden items-center gap-5 lg:flex"
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={hrefFor(link.href)}
              className="font-display text-[0.92rem] font-700 uppercase tracking-[0.07em] text-navy/80 transition-colors hover:text-brand"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={hrefFor("#schedule")}
            className="btn btn-primary btn-sm hidden sm:inline-flex"
          >
            Find an event
          </a>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-navy lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="border-t border-line bg-white lg:hidden"
        >
          <nav
            className="container-page flex flex-col gap-1 py-4"
            aria-label="Mobile navigation"
          >
            {links.map((link) => (
              <a
                key={link.href}
                href={hrefFor(link.href)}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 font-display text-lg font-700 uppercase tracking-[0.06em] text-navy transition-colors hover:bg-ice hover:text-brand"
              >
                {link.label}
              </a>
            ))}
            <a
              href={hrefFor("#schedule")}
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-3 w-full"
            >
              Find an event
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
