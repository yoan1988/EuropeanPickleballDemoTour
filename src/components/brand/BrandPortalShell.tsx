"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  ExternalLink,
  LogOut,
  Package,
  Store,
} from "lucide-react";
import Logo from "@/components/Logo";
import { brandSignOutAction } from "@/actions/brand-auth";

const navItems = [
  { href: "/brand-portal", label: "Brand page", icon: Store },
  { href: "/brand-portal/products", label: "Paddles", icon: Package },
  { href: "/brand-portal/offers", label: "Offers", icon: BadgePercent },
];

export default function BrandPortalShell({
  brandName,
  brandSlug,
  children,
}: {
  brandName: string;
  brandSlug?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/brand-portal" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <header className="border-b border-line bg-white">
        <div className="container-page flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/brand-portal">
                <Logo />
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
            {brandSlug && (
              <Link
                href={`/brands/${brandSlug}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2.5 font-display text-sm font-700 uppercase tracking-[0.06em] text-navy transition-colors hover:border-brand/40"
              >
                <ExternalLink size={15} />
                Public page
              </Link>
            )}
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
