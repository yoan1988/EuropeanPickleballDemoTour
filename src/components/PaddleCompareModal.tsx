"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ExternalLink, X } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import {
  PLAY_STYLE_LABEL_KEYS,
  RATING_CRITERIA,
  hasPublicRatings,
} from "@/lib/paddles";
import { SPEC_FIELDS } from "@/lib/specs";
import type { CatalogProduct } from "@/lib/types";

export default function PaddleCompareModal({
  products,
  onClose,
}: {
  products: CatalogProduct[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-navy/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-paddles-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[93vh] w-full max-w-7xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-card sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <h2 id="compare-paddles-title" className="font-display text-2xl font-800 uppercase text-navy sm:text-3xl">
            {t("compare.title")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
          >
            <X size={15} />
            {t("common.close")}
          </button>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left align-top text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-20 w-40 border-b border-r border-line bg-ice px-4 py-3 font-display text-xs font-700 uppercase tracking-[0.1em] text-navy">
                  {t("compare.feature")}
                </th>
                {products.map((product) => {
                  const image =
                    product.image_urls?.[0] ||
                    product.image_url ||
                    "/images/pickleball-event-placeholder.svg";
                  return (
                    <th
                      key={product.id}
                      className="sticky top-0 z-10 min-w-[200px] border-b border-line bg-white px-4 py-4 align-top"
                    >
                      <div className="relative mx-auto aspect-[4/3] w-full max-w-[210px] overflow-hidden rounded-xl bg-white">
                        <Image
                          src={image}
                          alt={product.name}
                          fill
                          sizes="220px"
                          className="object-contain p-3"
                        />
                      </div>
                      <p className="mt-3 font-display text-xs font-700 uppercase tracking-[0.1em] text-brand-ink">
                        {product.brand_name}
                      </p>
                      <p className="mt-1 font-display text-xl font-800 uppercase leading-tight text-navy">
                        {product.name}
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-ice px-4 py-3 text-xs font-700 uppercase tracking-[0.08em] text-navy">
                  {t("compare.playStyle")}
                </th>
                {products.map((product) => (
                  <td key={product.id} className="border-b border-line px-4 py-3 align-top">
                    {product.play_style ? (
                      <span className="inline-flex rounded-full bg-brand/10 px-2.5 py-1 font-display text-[0.68rem] font-700 uppercase tracking-[0.08em] text-navy">
                        {t(PLAY_STYLE_LABEL_KEYS[product.play_style])}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                ))}
              </tr>
              {SPEC_FIELDS.map((field) => (
                <tr key={field.key}>
                  <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-ice px-4 py-3 text-xs font-700 uppercase tracking-[0.08em] text-navy">
                    {t(`spec.${field.key}`)}
                  </th>
                  {products.map((product) => (
                    <td key={product.id} className="border-b border-line px-4 py-3 align-top font-600 text-navy">
                      {product.specifications?.[field.key] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-ice px-4 py-3 align-top text-xs font-700 uppercase tracking-[0.08em] text-navy">
                  {t("ratings.playerRatings")}
                </th>
                {products.map((product) => (
                  <td key={product.id} className="border-b border-line px-4 py-3 align-top">
                    {hasPublicRatings(product.ratings) ? (
                      <div className="space-y-1.5">
                        {RATING_CRITERIA.map((criterion) => (
                          <div key={criterion.key} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-muted">{t(criterion.labelKey)}</span>
                            <span className="font-mono font-700 text-navy">
                              {product.ratings[criterion.key].toFixed(1)} / 10
                            </span>
                          </div>
                        ))}
                        <p className="pt-1 text-xs font-600 text-muted">
                          {t("ratings.reviewCount", { count: product.ratings.reviewCount })}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs font-600 text-muted">{t("compare.notEnoughRatings")}</p>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="sticky left-0 z-10 border-r border-line bg-ice px-4 py-3 text-xs font-700 uppercase tracking-[0.08em] text-navy">
                  {t("compare.shop")}
                </th>
                {products.map((product) => {
                  const url = product.product_url || product.brand_website;
                  return (
                    <td key={product.id} className="px-4 py-3 align-top">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-700 text-brand-ink hover:underline"
                        >
                          {t("brands.visitWebsite")}
                          <ExternalLink size={14} />
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
