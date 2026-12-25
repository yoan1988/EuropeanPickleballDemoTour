"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  CalendarDays,
  ClipboardCheck,
  Contact,
  ExternalLink,
  Inbox,
  Languages,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Mail,
  Menu,
  Receipt,
  Settings,
  Tags,
  UserCog,
  Users,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { signOutAction } from "@/actions/auth";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

type NavGroup = {
  label?: string;
  items: NavItem[];
};

const adminGroups: NavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }] },
  {
    label: "CRM",
    items: [
      { href: "/admin/enquiries", label: "Website enquiries", icon: Inbox },
      { href: "/admin/emails", label: "Mailbox", icon: Mail },
      { href: "/admin/pipeline", label: "Follow-up pipeline", icon: ListTodo },
      { href: "/admin/contacts", label: "Contact directory", icon: Contact },
      { href: "/admin/testers", label: "Testers", icon: Users },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays },
      { href: "/admin/invoices", label: "Billing & invoices", icon: Receipt },
      { href: "/admin/accounting", label: "Accounting", icon: Calculator },
    ],
  },
  {
    label: "Partners",
    items: [
      { href: "/admin/brands", label: "Brands", icon: Tags },
      { href: "/admin/approvals", label: "Approvals", icon: ClipboardCheck },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/staff", label: "Staff", icon: UserCog },
      { href: "/admin/translations", label: "Translations", icon: Languages },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const staffGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin/enquiries", label: "Website enquiries", icon: Inbox },
      { href: "/admin/emails", label: "Mailbox", icon: Mail },
      { href: "/admin/pipeline", label: "Follow-up pipeline", icon: ListTodo },
      { href: "/admin/contacts", label: "Contact directory", icon: Contact },
      { href: "/admin/testers", label: "Testers", icon: Users },
    ],
  },
  {
    label: "Operations",
    items: [{ href: "/admin/accounting", label: "Accounting", icon: Calculator }],
  },
];

export default function AdminShell({
  email,
  role = "admin",
  scopeLabel,
  badges = {},
  children,
}: {
  email: string;
  role?: "admin" | "staff";
  scopeLabel?: string;
  badges?: Record<string, number>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const groups = role === "staff" ? staffGroups : adminGroups;
  const homeHref = role === "staff" ? "/admin/enquiries" : "/admin";
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  const logo = <Logo variant="light" alt="Pickleball Demo Tour" />;

  const renderNav = (onNavigate?: () => void) => (
    <div className="space-y-5">
      {groups.map((group, groupIndex) => (
        <div key={group.label ?? `group-${groupIndex}`}>
          {group.label && (
            <p className="mb-1.5 px-3 font-display text-[0.62rem] font-700 uppercase tracking-[0.16em] text-white/40">
              {group.label}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const badge = badges[item.href];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-600 transition-colors ${
                    active
                      ? "bg-white/12 text-white"
                      : "text-white/65 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  <span className="min-w-0 flex-1 leading-tight">{item.label}</span>
                  {typeof badge === "number" && badge > 0 && (
                    <span className="shrink-0 rounded-full bg-ball px-2 py-0.5 text-[0.65rem] font-700 text-navy">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const footer = (
    <div className="shrink-0 space-y-3 border-t border-white/10 pt-4">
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
  );

  return (
    <div className="min-h-screen bg-[#f5f8fc]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-navy px-4 py-6 text-white lg:flex">
        <div className="shrink-0">
          <Link href={homeHref} className="block rounded-lg px-2">
            {logo}
          </Link>
          <p className="mt-1 px-2 font-display text-xs uppercase tracking-[0.18em] text-sky">
            {role === "staff" ? "Staff dashboard" : "Admin dashboard"}
          </p>
          {scopeLabel && (
            <p className="mt-2 px-2 text-xs leading-relaxed text-white/50">{scopeLabel}</p>
          )}
        </div>
        <nav
          className="mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-color:rgba(255,255,255,0.35)_transparent] [scrollbar-width:thin]"
          aria-label="Admin navigation"
        >
          {renderNav()}
        </nav>
        {footer}
      </aside>

      <div className="sticky top-0 z-30 border-b border-line bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href={homeHref}>
            <Logo alt="Pickleball Demo Tour" />
          </Link>
          <div className="flex items-center gap-2">
            <form action={signOutAction}>
              <button type="submit" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy" aria-label="Sign out">
                <LogOut size={18} />
              </button>
            </form>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-navy px-3 text-sm font-600 text-white"
              aria-label="Open admin navigation"
              aria-expanded={menuOpen}
              aria-controls="admin-mobile-drawer"
            >
              <Menu size={18} />
              Menu
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" id="admin-mobile-drawer">
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-navy/50"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[82%] max-w-sm flex-col bg-navy px-4 py-5 text-white shadow-2xl">
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div>
                <Link href={homeHref} onClick={() => setMenuOpen(false)} className="block rounded-lg px-2">
                  {logo}
                </Link>
                <p className="mt-1 px-2 font-display text-xs uppercase tracking-[0.18em] text-sky">
                  {role === "staff" ? "Staff dashboard" : "Admin dashboard"}
                </p>
                {scopeLabel && (
                  <p className="mt-2 px-2 text-xs leading-relaxed text-white/50">{scopeLabel}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white"
                aria-label="Close navigation"
              >
                <X size={19} />
              </button>
            </div>
            <nav className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1" aria-label="Mobile admin navigation">
              {renderNav(() => setMenuOpen(false))}
            </nav>
            {footer}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <div className="w-full px-4 py-6 sm:px-6 lg:px-6 lg:py-8">{children}</div>
      </div>
    </div>
  );
}
