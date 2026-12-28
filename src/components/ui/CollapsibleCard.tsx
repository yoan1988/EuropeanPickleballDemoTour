import type { ReactNode } from "react";
import { Minus, Plus, type LucideIcon } from "lucide-react";

export default function CollapsibleCard({
  title,
  description,
  icon: Icon,
  defaultOpen = false,
  openLabel = "Open",
  closeLabel = "Close",
  hideToggleLabel = false,
  badge,
  compact = false,
  children,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  defaultOpen?: boolean;
  openLabel?: string;
  closeLabel?: string;
  hideToggleLabel?: boolean;
  badge?: ReactNode;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group" open={defaultOpen || undefined}>
      <summary className="block cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span
          className={`flex items-start justify-between gap-3 rounded-2xl border border-line bg-white text-navy transition-colors hover:border-brand/40 group-open:border-brand group-open:bg-brand group-open:text-white ${
            compact ? "p-4" : "p-5"
          }`}
        >
          <span className="flex min-w-0 items-start gap-3">
            <span
              className={`flex shrink-0 items-center justify-center rounded-xl bg-ice text-brand-ink group-open:bg-white/15 group-open:text-white ${
                compact ? "h-8 w-8" : "h-10 w-10"
              }`}
            >
              <Icon size={compact ? 16 : 20} />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span
                  className={`block font-display font-800 uppercase leading-tight text-navy group-open:text-white ${
                    compact ? "text-base" : "text-xl"
                  }`}
                >
                  {title}
                </span>
                {badge}
              </span>
              {description && (
                <span
                  className={`mt-1 block text-muted group-open:text-white/80 ${
                    compact ? "text-xs" : "text-sm"
                  }`}
                >
                  {description}
                </span>
              )}
              {!hideToggleLabel && (
                <span className="mt-3 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand-ink group-open:text-white">
                  <span className="group-open:hidden">{openLabel}</span>
                  <span className="hidden group-open:inline">{closeLabel}</span>
                </span>
              )}
            </span>
          </span>
          <span
            className={`flex shrink-0 items-center justify-center rounded-full bg-brand-ink text-white group-open:bg-white group-open:text-brand-ink ${
              compact ? "h-6 w-6" : "h-7 w-7"
            }`}
          >
            <Plus size={compact ? 13 : 15} className="group-open:hidden" />
            <Minus size={compact ? 13 : 15} className="hidden group-open:block" />
          </span>
        </span>
      </summary>
      <div
        className={`mt-3 rounded-2xl border border-line bg-white shadow-soft ${
          compact ? "p-4" : "p-5"
        }`}
      >
        {children}
      </div>
    </details>
  );
}
