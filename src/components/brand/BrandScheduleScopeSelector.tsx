"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buildScheduleHref } from "@/lib/event-schedule";

export default function BrandScheduleScopeSelector({
  scope,
}: {
  scope: "all" | "mine";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const choose = (next: "all" | "mine") => {
    if (next === scope) return;
    const href = buildScheduleHref(pathname, searchParams, {
      scope: next === "mine" ? "mine" : null,
    });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  return (
    <div
      className="inline-flex rounded-xl border border-line bg-white p-1 shadow-soft"
      role="group"
      aria-label="Schedule visibility"
    >
      {(
        [
          ["all", "All events"],
          ["mine", "My events"],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => choose(value)}
          aria-pressed={scope === value}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
            scope === value
              ? "bg-navy text-white"
              : "text-navy hover:bg-ice"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
