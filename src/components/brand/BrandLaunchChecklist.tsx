import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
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
  const required = items.filter((item) => !item.optional && !item.atLaunch);
  const completedRequired = required.filter((item) => item.done).length;
  const progress = required.length > 0
    ? Math.round((completedRequired / required.length) * 100)
    : 100;

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
            {stage === "prelaunch" ? "Launch checklist" : "Getting started checklist"}
          </p>
          <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">
            {stage === "prelaunch" ? "Get ready before launch" : "Make the most of your portal"}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            {stage === "prelaunch"
              ? "Complete these steps while your portal is in pre-launch. Event selection, billing and live tester data unlock when the tour team switches your portal to live."
              : "A quick overview of the actions that make your tour participation effective."}
          </p>
        </div>
        <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] text-navy">
          {completedRequired}/{required.length} done
        </span>
      </div>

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
    </section>
  );
}
