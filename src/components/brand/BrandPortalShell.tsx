"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Receipt,
  Store,
} from "lucide-react";
import Logo from "@/components/Logo";
import { brandSignOutAction } from "@/actions/brand-auth";
import { buildWhatsAppUrl } from "@/lib/settings";

const navItems = [
  { href: "/brand-portal", label: "Brand page", icon: Store },
  { href: "/brand-portal/products", label: "Paddles", icon: Package },
  { href: "/brand-portal/offers", label: "Offers", icon: BadgePercent },
  { href: "/brand-portal/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/brand-portal/testers", label: "Testers", icon: ClipboardList },
  { href: "/brand-portal/billing", label: "Billing", icon: Receipt },
  { href: "/brand-portal/how-it-works", label: "How it works", icon: BookOpen },
];

export default function BrandPortalShell({
  brandName,
  contactEmail,
  whatsappNumber,
  badges = {},
  portalStage = "live",
  children,
}: {
  brandName: string;
  contactEmail?: string;
  whatsappNumber?: string;
  badges?: Record<string, number>;
  portalStage?: "draft" | "prelaunch" | "live";
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [contactOpen, setContactOpen] = useState(false);
  const contactRef = useRef<HTMLDivElement>(null);
  const isActive = (href: string) =>
    href === "/brand-portal" ? pathname === href : pathname.startsWith(href);
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    "Hello Pickleball Demo Tour team!",
  );

  useEffect(() => {
    if (!contactOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        contactRef.current &&
        !contactRef.current.contains(event.target as Node)
      ) {
        setContactOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setContactOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [contactOpen]);

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-line bg-white">
        <div className="container-page flex min-h-16 items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/brand-portal" className="shrink-0">
              <Logo alt="Pickleball Demo Tour" />
            </Link>
            <span className="hidden h-8 w-px shrink-0 bg-line sm:block" />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 font-display text-[0.62rem] font-700 uppercase tracking-[0.14em] text-muted">
                Brand portal
                <span
                  className={`rounded-full px-2 py-0.5 text-[0.58rem] tracking-[0.08em] ${
                    portalStage === "live"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {portalStage === "live" ? "Live" : "Pre-launch"}
                </span>
              </p>
              <p
                className="max-w-[9.5rem] truncate font-display text-base font-800 uppercase leading-tight text-navy sm:max-w-[16rem] sm:text-xl"
                title={brandName}
              >
                {brandName}
              </p>
            </div>
          </div>

          <form action={brandSignOutAction} className="shrink-0 lg:hidden">
            <button
              type="submit"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-navy"
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </form>
        </div>

        <div className="border-t border-line/70">
          <div className="container-page flex items-center gap-1.5 py-2">
            <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
              <nav
                className="flex w-max items-center gap-1 sm:gap-1.5"
                aria-label="Brand portal navigation"
              >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const badge = badges[item.href];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-display text-[0.72rem] font-700 uppercase tracking-[0.04em] transition-colors sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm sm:tracking-[0.06em] ${
                      active
                        ? "bg-brand-ink text-white"
                        : "bg-ice text-navy hover:bg-mist"
                    }`}
                  >
                    <Icon size={15} className="shrink-0" />
                    {item.label}
                    {typeof badge === "number" && badge > 0 && (
                      <span className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-ball px-1.5 py-0.5 text-[0.62rem] font-700 leading-none tracking-normal text-navy">
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              </nav>
            </div>

            <div className="relative flex shrink-0 items-center gap-2 pl-1">
              <div className="relative" ref={contactRef}>
                <button
                  type="button"
                  onClick={() => setContactOpen((value) => !value)}
                  aria-expanded={contactOpen}
                  aria-haspopup="menu"
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-display text-[0.72rem] font-700 uppercase tracking-[0.04em] transition-colors sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm sm:tracking-[0.06em] ${
                    contactOpen
                      ? "bg-brand-ink text-white"
                      : "bg-ice text-navy hover:bg-mist"
                  }`}
                >
                  <Mail size={15} className="shrink-0" />
                  Contact
                  <ChevronDown
                    size={14}
                    className={`shrink-0 transition-transform ${
                      contactOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {contactOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-card"
                  >
                    {contactEmail ? (
                      <a
                        role="menuitem"
                        href={`mailto:${contactEmail}`}
                        onClick={() => setContactOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-600 text-navy transition-colors hover:bg-ice"
                      >
                        <Mail size={16} className="shrink-0 text-brand-ink" />
                        <span className="min-w-0">
                          <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                            Email
                          </span>
                          <span className="block truncate">{contactEmail}</span>
                        </span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted">
                        <Mail size={16} />
                        Email not configured
                      </span>
                    )}
                    {whatsappUrl ? (
                      <a
                        role="menuitem"
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setContactOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-600 text-navy transition-colors hover:bg-ice"
                      >
                        <MessageCircle
                          size={16}
                          className="shrink-0 text-brand-ink"
                        />
                        <span className="min-w-0">
                          <span className="block text-[0.62rem] font-700 uppercase tracking-[0.12em] text-muted">
                            WhatsApp
                          </span>
                          <span className="block">Chat with the tour team</span>
                        </span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted">
                        <MessageCircle size={16} />
                        WhatsApp not configured
                      </span>
                    )}
                  </div>
                )}
              </div>
              <form action={brandSignOutAction} className="hidden lg:block">
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-display text-[0.72rem] font-700 uppercase tracking-[0.04em] text-muted transition-colors hover:text-brand-ink sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm sm:tracking-[0.06em]"
                >
                  <LogOut size={15} className="shrink-0" />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="container-page py-8 lg:py-10">
        {portalStage !== "live" && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950">
            <strong className="font-700">Pre-launch mode.</strong> Your brand page and portal are being prepared.
            You can edit content now; event selection, billing and live tester data activate when the tour team switches your portal to live.
          </div>
        )}
        {children}
      </main>
      <footer className="border-t border-line">
        <div className="container-page flex flex-wrap items-center gap-x-4 gap-y-1 py-5 text-xs text-muted">
          <Link href="/en/privacy" className="underline underline-offset-2 hover:text-brand-ink">
            Privacy Policy
          </Link>
          <Link href="/en/cookies" className="underline underline-offset-2 hover:text-brand-ink">
            Cookie Policy
          </Link>
          <Link href="/en/terms" className="underline underline-offset-2 hover:text-brand-ink">
            Terms &amp; Conditions
          </Link>
          <Link href="/en/accessibility" className="underline underline-offset-2 hover:text-brand-ink">
            Accessibility
          </Link>
        </div>
      </footer>
    </div>
  );
}
