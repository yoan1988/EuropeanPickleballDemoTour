import Link from "next/link";

export interface AdminTab {
  href: string;
  label: string;
  active?: boolean;
  count?: number | string;
  badge?: number;
}

export default function AdminTabs({
  tabs,
  ariaLabel,
}: {
  tabs: AdminTab[];
  ariaLabel: string;
}) {
  return (
    <nav aria-label={ariaLabel} className="-mx-4 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
      <div className="flex w-max items-center gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
              tab.active
                ? "bg-navy text-white"
                : "bg-white text-navy shadow-soft hover:bg-ice"
            }`}
          >
            {tab.label}
            {typeof tab.count !== "undefined" && (
              <span className={`rounded-full px-1.5 py-0.5 text-[0.65rem] ${tab.active ? "bg-white/15 text-white" : "bg-ice text-brand-ink"}`}>
                {tab.count}
              </span>
            )}
            {typeof tab.badge === "number" && tab.badge > 0 && (
              <span className="rounded-full bg-ball px-1.5 py-0.5 text-[0.65rem] font-700 text-navy">
                {tab.badge}
              </span>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
