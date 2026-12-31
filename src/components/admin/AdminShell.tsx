"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  Calculator,
  CalendarDays,
  CalendarPlus,
  Contact,
  ExternalLink,
  Globe,
  Inbox,
  LayoutDashboard,
  ListTodo,
  LogOut,
  MessageSquare,
  Mail,
  Menu,
  Receipt,
  Settings,
  Tags,
  UserCog,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { signOutAction } from "@/actions/auth";
import AdminQuickJump from "@/components/admin/AdminQuickJump";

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
      { href: "/admin/team-notes", label: "Team notes", icon: MessageSquare },
      { href: "/admin/contacts", label: "Contact directory", icon: Contact },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays },
      { href: "/admin/hiring", label: "Hiring", icon: Briefcase },
      { href: "/admin/invoices", label: "Billing & invoices", icon: Receipt },
      { href: "/admin/accounting", label: "Accounting", icon: Calculator },
    ],
  },
  {
    label: "Partners",
    items: [
      { href: "/admin/brands", label: "Brands", icon: Tags },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/team", label: "Team & Network", icon: Globe },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/account", label: "My signature", icon: UserCog },
    ],
  },
];

const staffGroups: NavGroup[] = [
  {
    label: "Start here",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/how-it-works", label: "How it works", icon: BookOpen },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/admin/events/propose", label: "Events", icon: CalendarPlus },
      { href: "/admin/enquiries", label: "Website enquiries", icon: Inbox },
      { href: "/admin/emails", label: "Mailbox", icon: Mail },
      { href: "/admin/pipeline", label: "Follow-up pipeline", icon: ListTodo },
      { href: "/admin/team-notes", label: "Team notes", icon: MessageSquare },
      { href: "/admin/contacts", label: "Contact directory", icon: Contact },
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

  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.offsetParent !== null);
    const focusTimer = window.setTimeout(() => focusable()[0]?.focus(), 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [menuOpen]);
  const groups = role === "staff" ? staffGroups : adminGroups;
  const homeHref = "/admin";
  const activeAliases: Record<string, string[]> = {
    "/admin/events": ["/admin/event-proposals", "/admin/event-quality"],
    "/admin/brands": ["/admin/paddles", "/admin/approvals"],
    "/admin/emails": ["/admin/videos"],
    "/admin/settings": ["/admin/translations"],
  };
  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href ||
        pathname.startsWith(`${href}/`) ||
        (activeAliases[href] ?? []).some(
          (alias) => pathname === alias || pathname.startsWith(`${alias}/`),
        );
  const logo = <Logo alt="Pickleball Demo Tour" />;

  const renderNav = (onNavigate?: () => void) => (
    <div className="space-y-5">
      {groups.map((group, groupIndex) => (
        <div key={group.label ?? `group-${groupIndex}`}>
          {group.label && (
            <p className="mb-1.5 px-3 font-display text-[0.62rem] font-700 uppercase tracking-[0.16em] text-muted">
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
                      ? "bg-brand/10 text-brand-ink"
                      : "text-muted hover:bg-ice hover:text-navy"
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
    <div className="shrink-0 space-y-3 border-t border-line pt-4">
      <Link
        href="/"
        target="_blank"
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-ice hover:text-navy"
      >
        <ExternalLink size={16} />
        View public website
      </Link>
      <div className="flex items-center justify-between gap-2 px-3">
        <p className="truncate text-xs text-muted" title={email}>{email}</p>
        {role === "admin" && (
          <Link href="/admin/account" className="shrink-0 text-xs font-600 text-brand-ink hover:underline">Account</Link>
        )}
      </div>
      <form action={signOutAction}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-600 text-muted transition-colors hover:bg-ice hover:text-navy">
          <LogOut size={17} />
          Sign out
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-white px-4 py-6 text-navy lg:flex">
        <div className="shrink-0">
          <Link href={homeHref} className="block rounded-lg px-2">
            {logo}
          </Link>
          <p className="mt-1 px-2 font-display text-xs uppercase tracking-[0.18em] text-brand-ink">
            {role === "staff" ? "Staff dashboard" : "Admin dashboard"}
          </p>
          {scopeLabel && (
            <p className="mt-2 px-2 text-xs leading-relaxed text-muted">{scopeLabel}</p>
          )}
        </div>
        <div className="mt-4 shrink-0">
          <AdminQuickJump pages={groups.flatMap((group) => group.items.map((item) => ({ label: item.label, href: item.href, group: group.label })))} />
        </div>
        <nav
          className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-color:rgba(91,102,117,0.25)_transparent] [scrollbar-width:thin]"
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
          <aside ref={drawerRef} className="absolute inset-y-0 left-0 flex w-[82%] max-w-sm flex-col border-r border-line bg-white px-4 py-5 text-navy shadow-2xl">
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div>
                <Link href={homeHref} onClick={() => setMenuOpen(false)} className="block rounded-lg px-2">
                  {logo}
                </Link>
                <p className="mt-1 px-2 font-display text-xs uppercase tracking-[0.18em] text-brand-ink">
                  {role === "staff" ? "Staff dashboard" : "Admin dashboard"}
                </p>
                {scopeLabel && (
                  <p className="mt-2 px-2 text-xs leading-relaxed text-muted">{scopeLabel}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-navy"
                aria-label="Close navigation"
              >
                <X size={19} />
              </button>
            </div>
            <div className="mt-4 shrink-0">
              <AdminQuickJump pages={groups.flatMap((group) => group.items.map((item) => ({ label: item.label, href: item.href, group: group.label })))} />
            </div>
            <nav className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1" aria-label="Mobile admin navigation">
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
