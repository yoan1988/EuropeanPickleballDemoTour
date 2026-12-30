"use client";

import { useI18n } from "@/components/I18nProvider";
import {
  RATING_CRITERIA,
  hasPublicRatings,
  type ProductRatingSummary,
} from "@/lib/paddles";

export default function PaddleRatingSummary({
  summary,
  className = "",
}: {
  summary?: ProductRatingSummary | null;
  className?: string;
}) {
  const { t } = useI18n();
  if (!hasPublicRatings(summary) || !summary) return null;
  return (
    <div className={`rounded-xl border border-line bg-ice/40 p-4 ${className}`}>
      <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-brand-ink">
        {t("ratings.playerRatings")}
      </p>
      <dl className="mt-3 space-y-2">
        {RATING_CRITERIA.map((criterion) => {
          const value = summary[criterion.key];
          return (
            <div key={criterion.key} className="grid grid-cols-[minmax(80px,120px)_1fr_auto] items-center gap-2 text-xs">
              <dt className="font-600 text-navy">{t(criterion.labelKey)}</dt>
              <dd className="h-1.5 overflow-hidden rounded-full bg-white">
                <span
                  className="block h-full rounded-full bg-brand-ink"
                  style={{ width: `${Math.max(0, Math.min(100, (value / 10) * 100))}%` }}
                />
              </dd>
              <dd className="font-mono text-[0.7rem] font-700 text-navy">
                {value.toFixed(1)} / 10
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-3 text-xs font-600 text-muted">
        {t("ratings.reviewCount", { count: summary.reviewCount })}
      </p>
    </div>
  );
}
