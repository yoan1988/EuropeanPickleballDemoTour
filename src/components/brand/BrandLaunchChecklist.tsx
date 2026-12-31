import Link from "next/link";
import { CheckCircle2, ChevronDown, Circle, ClipboardList } from "lucide-react";
import type { BrandPortalStage } from "@/lib/types";

export interface LaunchChecklistItem {
  key: string;
  label: string;
  description: string;
  href: string;
  done: boolean;
  optional?: boolean;
  atLaunch?: boolean;
}

export default function BrandLaunchChecklist({
  stage,
  items,
}: {
  stage: BrandPortalStage;
  items: LaunchChecklistItem[];
}) {
  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 100;
  const nextItem =
    items.find((item) => !item.done && !item.optional && !item.atLaunch) ??
    items.find((item) => !item.done && !item.atLaunch);
  const title = stage === "prelaunch" ? "Launch checklist" : "Getting started checklist";
  const subtitle =
    completed === total
      ? "All steps complete — open to review."
      : nextItem
        ? `Next: ${nextItem.label}`
        : "Everything available now is done.";

  return (
    <details className="group rounded-2xl border border-line bg-white shadow-soft">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
            <ClipboardList size={20} />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-xl font-800 uppercase leading-tight text-navy">
              {title}
            </span>
            <span className="mt-0.5 block truncate text-xs leading-relaxed text-muted">
              {subtitle}
            </span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] text-navy">
            {completed}/{total} done
          </span>
          <ChevronDown
            size={18}
            className="text-brand-ink transition-transform group-open:rotate-180"
          />
        </span>
      </summary>

      <div className="border-t border-line px-5 pb-5 pt-4">
        <p className="text-sm leading-relaxed text-muted">
          {stage === "prelaunch"
            ? "Complete these steps while your portal is in pre-launch. Event selection, billing and live tester data unlock when the tour team switches your portal to live."
            : "A quick overview of the actions that make your tour participation effective."}
        </p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-ice">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                className={`flex h-full items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  item.done
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-line bg-white hover:border-brand/50"
                }`}
              >
                {item.done ? (
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle size={19} className="mt-0.5 shrink-0 text-muted" />
                )}
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`block text-sm font-700 ${item.done ? "text-emerald-900" : "text-navy"}`}>
                      {item.label}
                    </span>
                    {(item.optional || item.atLaunch) && (
                      <span className="rounded-full bg-ice px-2 py-0.5 text-[0.62rem] font-700 uppercase tracking-[0.06em] text-muted">
                        {item.atLaunch ? "At launch" : "Optional"}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    {item.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
