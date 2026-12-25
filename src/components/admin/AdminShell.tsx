"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Languages,
  LogOut,
  Mail,
  Receipt,
  Settings,
  Tags,
  Users,
} from "lucide-react";
import Logo from "@/components/Logo";
import { signOutAction } from "@/actions/auth";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/event-requests", label: "Event requests", icon: CalendarCheck },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
  { href: "/admin/brands", label: "Brands", icon: Tags },
  { href: "/admin/approvals", label: "Approvals", icon: ClipboardCheck },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/emails", label: "Emails", icon: Mail },
  { href: "/admin/pipeline", label: "Pipeline", icon: CalendarCheck },
  { href: "/admin/contacts", label: "Contacts", icon: ClipboardCheck },
  { href: "/admin/testers", label: "Testers", icon: Users },
  { href: "/admin/staff", label: "Staff", icon: Users },
  { href: "/admin/translations", label: "Translations", icon: Languages },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];
const staffAllowed = new Set([
  "/admin/enquiries",
  "/admin/emails",
  "/admin/pipeline",
  "/admin/contacts",
  "/admin/testers",
]);

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-600 transition-colors ${
        active
          ? "bg-white/12 text-white"
          : "text-white/65 hover:bg-white/8 hover:text-white"
      }`}
    >
      <Icon size={18} />
      {label}
    </Link>
  );
}

export default function AdminShell({
  email,
  role = "admin",
  scopeLabel,
  children,
}: {
  email: string;
  role?: "admin" | "staff";
  scopeLabel?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const items =
    role === "staff"
      ? navItems.filter((item) => staffAllowed.has(item.href))
      : navItems;
  const homeHref = role === "staff" ? "/admin/enquiries" : "/admin";
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const logo = <Logo variant="light" alt="Pickleball Demo Tour" />;

  return (
    <div className="min-h-screen bg-[#f5f8fc]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-navy px-4 py-6 text-white lg:flex">
        <Link href={homeHref} className="rounded-lg px-2">
          {logo}
        </Link>
        <p className="mt-1 px-2 font-display text-xs uppercase tracking-[0.18em] text-sky">
          {role === "staff" ? "Staff dashboard" : "Admin dashboard"}
        </p>
        {scopeLabel && (
          <p className="mt-2 px-2 text-xs leading-relaxed text-white/50">{scopeLabel}</p>
        )}
        <nav className="mt-8 flex-1 space-y-1" aria-label="Admin navigation">
          {items.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={isActive(item.href)}
            />
          ))}
        </nav>
        <div className="space-y-3 border-t border-white/10 pt-4">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/65 transition-colors hover:bg-white/8 hover:text-white"
          >
            <ExternalLink size={16} />
            View public website
          </Link>
          <p className="truncate px-3 text-xs text-white/45" title={email}>{email}</p>
          <form action={signOutAction}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-600 text-white/70 transition-colors hover:bg-white/10 hover:text-white">
              <LogOut size={17} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="sticky top-0 z-30 border-b border-line bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href={homeHref}>
            <Logo alt="Pickleball Demo Tour" />
          </Link>
          <form action={signOutAction}>
            <button type="submit" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy" aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </form>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Admin navigation">
          {items.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-600 transition-colors ${
                  active ? "bg-navy text-white" : "bg-ice text-navy hover:bg-mist"
                }`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="lg:pl-64">
        <div className="w-full px-4 py-6 sm:px-6 lg:px-6 lg:py-8">{children}</div>
      </div>
    </div>
  );
}
