"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  BookOpen,
  CalendarDays,
  ChevronDown,
  LogOut,
  Mail,
  MessageCircle,
  Package,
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
  { href: "/brand-portal/how-it-works", label: "How it works", icon: BookOpen },
];

export default function BrandPortalShell({
  brandName,
  contactEmail,
  whatsappNumber,
  children,
}: {
  brandName: string;
  contactEmail?: string;
  whatsappNumber?: string;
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
    <div className="min-h-screen bg-[#f7f8fa]">
      <header className="border-b border-line bg-white">
        <div className="container-page flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/brand-portal">
                <Logo alt="Pickleball Demo Tour" />
              </Link>
              <span className="hidden h-8 w-px bg-line sm:block" />
              <div className="hidden sm:block">
                <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-muted">
                  Brand portal
                </p>
                <p className="font-display text-xl font-800 uppercase leading-none text-navy">
                  {brandName}
                </p>
              </div>
            </div>
            <form action={brandSignOutAction} className="lg:hidden">
              <button
                type="submit"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-navy"
                aria-label="Sign out"
              >
                <LogOut size={17} />
              </button>
            </form>
          </div>

          <nav className="flex flex-wrap items-center gap-2" aria-label="Brand portal navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
                    active
                      ? "bg-brand text-white"
                      : "bg-ice text-navy hover:bg-mist"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
            <div className="relative" ref={contactRef}>
              <button
                type="button"
                onClick={() => setContactOpen((value) => !value)}
                aria-expanded={contactOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
                  contactOpen
                    ? "bg-brand text-white"
                    : "bg-ice text-navy hover:bg-mist"
                }`}
              >
                <Mail size={16} />
                Contact
                <ChevronDown
                  size={14}
                  className={`transition-transform ${
                    contactOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {contactOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-card"
                >
                  {contactEmail ? (
                    <a
                      role="menuitem"
                      href={`mailto:${contactEmail}`}
                      onClick={() => setContactOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-600 text-navy transition-colors hover:bg-ice"
                    >
                      <Mail size={16} className="shrink-0 text-brand" />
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
                        className="shrink-0 text-brand"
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
                className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 font-display text-sm font-700 uppercase tracking-[0.06em] text-muted transition-colors hover:text-brand"
              >
                <LogOut size={16} />
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className="container-page py-8 lg:py-10">{children}</main>
    </div>
  );
}
