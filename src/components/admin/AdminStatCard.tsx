import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export default function AdminStatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  icon?: LucideIcon;
  tone?: "default" | "amber" | "emerald";
}) {
  const toneClass =
    tone === "amber"
      ? "border-amber-200 bg-amber-50/70"
      : tone === "emerald"
        ? "border-emerald-200 bg-emerald-50/70"
        : "border-line bg-white";
  const content = (
    <div className={`h-full rounded-2xl border ${toneClass} p-4 shadow-soft`}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">{label}</p>
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-ink">
            <Icon size={16} />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-3xl font-800 leading-none text-navy">{value}</p>
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full transition-transform hover:-translate-y-0.5">
      {content}
    </Link>
  ) : (
    content
  );
}
