"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Mail, Menu, MessageCircle, X } from "lucide-react";
import Logo from "./Logo";
import { InstagramIcon } from "./InstagramIcon";
import LanguageSwitcher from "./LanguageSwitcher";
import { useI18n } from "@/components/I18nProvider";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, instagramHandle, isConfigured } from "@/lib/settings";

const linkDefs = [
  { key: "nav.home", href: "#home" },
  { key: "nav.concept", href: "#concept" },
  { key: "nav.players", href: "#for-players" },
  { key: "nav.brands", href: "#for-brands" },
  { key: "nav.clubs", href: "#for-clubs" },
  { key: "nav.schedule", href: "#schedule" },
  { key: "nav.contact", href: "#contact" },
];

export default function Navbar({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);
  const navLocked = useRef(false);
  const navLockTimer = useRef<number | undefined>(undefined);
  const homePath = `/${locale}`;
  const isHome = pathname === homePath || pathname === `${homePath}/`;
  const hrefFor = (hash: string) => (isHome ? hash : `${homePath}/${hash}`);
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    t("common.whatsAppGreeting"),
  );

  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const lockNav = () => {
      navLocked.current = true;
      setNavHidden(false);
      window.clearTimeout(navLockTimer.current);
      navLockTimer.current = window.setTimeout(() => {
        navLocked.current = false;
      }, 1800);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      try {
        const url = new URL(anchor.href, window.location.href);
        if (
          url.pathname === window.location.pathname &&
          url.search === window.location.search &&
          url.hash
        ) {
          lockNav();
        }
      } catch {
        // ignore malformed links
      }
    };
    const onScroll = () => {
      const y = window.scrollY;
      const last = lastScrollY.current;
      if (Math.abs(y - last) < 6) return;
      if (navLocked.current) {
        lastScrollY.current = y;
        setNavHidden(false);
        return;
      }
      if (y <= 80) setNavHidden(false);
      else if (y > last) setNavHidden(true);
      else setNavHidden(false);
      lastScrollY.current = y;
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("pdt:nav-lock", lockNav);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pdt:nav-lock", lockNav);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(navLockTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-white shadow-[0_1px_0_0_var(--color-line)]">
      <div className="container-page flex h-16 items-center justify-between gap-2 md:h-[4.25rem]">
        <a
          href={hrefFor("#home")}
          className="min-w-0 shrink-0 rounded-lg"
          aria-label={t("common.homeAria")}
          onClick={() => setOpen(false)}
        >
          <Logo alt={t("site.name")} />
        </a>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <LanguageSwitcher compact />
          <a
            href={hrefFor("#schedule")}
            className="btn btn-primary btn-sm hidden md:inline-flex"
          >
            {t("nav.findEvent")}
          </a>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center text-navy sm:h-10 sm:w-10 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t("common.closeMenu") : t("common.openMenu")}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={30} /> : <Menu size={30} />}
          </button>
        </div>
      </div>

      <div
        className={`hidden overflow-hidden border-t transition-all duration-300 ease-out lg:block ${
          navHidden
            ? "max-h-0 -translate-y-1 border-transparent opacity-0"
            : "max-h-12 translate-y-0 border-line/70 opacity-100"
        }`}
        aria-hidden={navHidden || undefined}
      >
        <nav
          className="container-page flex h-11 items-center justify-between gap-1"
          aria-label={t("common.mainNav")}
        >
          {linkDefs.map((link) => (
            <a
              key={link.href}
              href={hrefFor(link.href)}
              className="flex h-full flex-1 items-center justify-center whitespace-nowrap px-1 text-center font-display text-[0.72rem] font-700 uppercase leading-none tracking-[0.045em] text-navy/80 transition-colors hover:text-brand xl:text-[0.8rem] xl:tracking-[0.055em] 2xl:text-[0.84rem]"
            >
              {t(link.key)}
            </a>
          ))}
        </nav>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-line bg-white lg:hidden"
        >
          <nav
            className="container-page flex flex-col gap-1 py-4"
            aria-label={t("common.mobileNav")}
          >
            {linkDefs.map((link) => (
              <a
                key={link.href}
                href={hrefFor(link.href)}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 font-display text-lg font-700 uppercase tracking-[0.06em] text-navy transition-colors hover:bg-ice hover:text-brand"
              >
                {t(link.key)}
              </a>
            ))}
            <a
              href={hrefFor("#schedule")}
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-3 w-full"
            >
              {t("nav.findEvent")}
            </a>

            <div className="mt-3 border-t border-line pt-3">
              <p className="px-1 text-[0.62rem] font-700 uppercase tracking-[0.14em] text-muted">
                {t("nav.contact")}
              </p>
              <div className="mt-2 grid gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-sm font-600 text-navy"
                  >
                    <MessageCircle size={16} className="shrink-0 text-brand" />
                    {t("common.chatWhatsApp")}
                  </a>
                ) : null}
                {isConfigured(settings.contactEmail) && (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-sm font-600 text-navy"
                  >
                    <Mail size={16} className="shrink-0 text-brand" />
                    <span className="truncate">{settings.contactEmail}</span>
                  </a>
                )}
                <a
                  href={settings.instagramTourUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-sm font-600 text-navy"
                >
                  <InstagramIcon size={16} />
                  <span className="truncate">
                    {instagramHandle(settings.instagramTourUrl)}
                  </span>
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
