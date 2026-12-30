"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, ExternalLink, Plus, X } from "lucide-react";
import TesterForm from "@/components/TesterForm";
import BentoEventCard from "@/components/BentoEventCard";
import PaddleRatingSummary from "@/components/PaddleRatingSummary";
import PaddleCompareModal from "@/components/PaddleCompareModal";
import {
  PLAY_STYLES,
  PLAY_STYLE_LABEL_KEYS,
  type PlayStyle,
} from "@/lib/paddles";
import { formatShortDate } from "@/lib/format";
import { SPEC_FIELDS } from "@/lib/specs";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import { richTextForDisplay } from "@/lib/rich-text";
import type {
  Brand,
  CatalogOffer,
  CatalogProduct,
  EventWithBrands,
} from "@/lib/types";
import type { OngoingTesterEvent, TesterCatalogModel } from "@/lib/tester-catalog";

export default function BrandsDirectory({
  brands,
  products,
  offers,
  models = [],
  events = [],
  eventsByBrand = {},
  initialBrandId,
  canUseTesterForm = false,
}: {
  brands: Brand[];
  products: CatalogProduct[];
  offers: CatalogOffer[];
  models?: TesterCatalogModel[];
  events?: OngoingTesterEvent[];
  eventsByBrand?: Record<string, EventWithBrands[]>;
  initialBrandId?: string | null;
  canUseTesterForm?: boolean;
}) {
  const { locale, languages, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(
    initialBrandId && brands.some((brand) => brand.id === initialBrandId)
      ? initialBrandId
      : null,
  );
  const [showTesterForm, setShowTesterForm] = useState(false);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<Record<string, string>>({});
  const [selectedStyle, setSelectedStyle] = useState<"all" | PlayStyle>("all");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const selectedBrand =
    brands.find((brand) => brand.id === selectedBrandId) ?? null;
  const filteredProducts = products.filter(
    (product) =>
      (!selectedBrandId || product.brand_id === selectedBrandId) &&
      (selectedStyle === "all" || product.play_style === selectedStyle),
  );
  const compareProducts = compareIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is CatalogProduct => Boolean(product));
  const brandOffers = selectedBrand
    ? offers.filter((offer) => offer.brand_id === selectedBrand.id)
    : [];
  const brandEvents = selectedBrand
    ? eventsByBrand[selectedBrand.id] ?? []
    : [];

  const toggleCompare = (productId: string) => {
    setCompareIds((current) => {
      if (current.includes(productId)) {
        return current.filter((id) => id !== productId);
      }
      if (current.length >= 3) return current;
      return [...current, productId];
    });
  };

  const chooseBrand = (brandId: string | null) => {
    setSelectedBrandId(brandId);
    setExpandedProductId(null);
    setSelectedImages({});
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        brandId
          ? `${localePath(locale, "/brands/directory")}?brand=${brandId}`
          : localePath(locale, "/brands/directory"),
      );
    }
  };

  return (
    <div>
      {canUseTesterForm && showTesterForm && (
        <div className="mb-8">
          <TesterForm
            brands={brands}
            models={models}
            events={events}
            defaultBrandId={selectedBrandId}
          />
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="max-w-3xl">
          <span className="eyebrow">{t("brands.eyebrow")}</span>
          <h1 className="display-section mt-3 text-3xl text-navy sm:text-5xl">
            {t("brands.title")}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t("brands.intro")}
          </p>
        </div>
        {canUseTesterForm && (
          <button
            type="button"
            onClick={() => setShowTesterForm((value) => !value)}
            aria-expanded={showTesterForm}
            className="btn btn-primary btn-sm shrink-0"
          >
            {showTesterForm ? <X size={16} /> : <Plus size={16} />}
            {showTesterForm ? t("common.closeForm") : t("brands.testedGear")}
          </button>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => chooseBrand(null)}
          aria-pressed={!selectedBrandId}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.08em] transition-colors ${
            !selectedBrandId
              ? "bg-brand-ink text-white"
              : "border border-line bg-white text-navy hover:border-brand/40"
          }`}
        >
          {t("brands.allBrands")}
        </button>
        <p className="text-sm text-muted">
          {selectedBrand
            ? t("brands.showing", { brand: selectedBrand.name })
            : t("brands.selectBrand")}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-700 uppercase tracking-[0.08em] text-muted">
          {t("brands.filterByStyle")}
        </span>
        <button
          type="button"
          onClick={() => setSelectedStyle("all")}
          aria-pressed={selectedStyle === "all"}
          className={`rounded-lg px-3.5 py-2 font-display text-xs font-700 uppercase tracking-[0.08em] transition-colors ${
            selectedStyle === "all"
              ? "bg-brand-ink text-white"
              : "border border-line bg-white text-navy hover:border-brand/40"
          }`}
        >
          {t("brands.allStyles")}
        </button>
        {PLAY_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            onClick={() => setSelectedStyle(style)}
            aria-pressed={selectedStyle === style}
            className={`rounded-lg px-3.5 py-2 font-display text-xs font-700 uppercase tracking-[0.08em] transition-colors ${
              selectedStyle === style
                ? "bg-brand-ink text-white"
                : "border border-line bg-white text-navy hover:border-brand/40"
            }`}
          >
            {t(PLAY_STYLE_LABEL_KEYS[style])}
          </button>
        ))}
      </div>

      {brands.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line bg-ice px-6 py-8 text-center text-sm text-muted">
          {t("brands.comingSoon")}
        </p>
      ) : selectedBrand ? (
        <section className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-soft sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            <div className="flex h-16 w-[150px] shrink-0 items-center justify-center bg-white">
              {selectedBrand.logo_url ? (
                <Image
                  src={selectedBrand.logo_url}
                  alt={t("common.brandLogoAlt", { name: selectedBrand.name })}
                  width={150}
                  height={56}
                  className="h-12 w-auto max-w-[150px] object-contain"
                />
              ) : (
                <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                  {t("common.logoComingSoon")}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
                {selectedBrand.name}
              </h2>
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
                {selectedBrand.description || t("brands.descriptionComingSoon")}
              </p>
              {selectedBrand.website_url && (
                <a
                  href={selectedBrand.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 break-all text-sm font-600 text-brand-ink hover:underline"
                >
                  {selectedBrand.website_url}
                  <ExternalLink size={15} className="shrink-0" />
                </a>
              )}
            </div>
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <h3 className="font-display text-2xl font-800 uppercase text-navy">
              {t("brands.couponCodes")}
            </h3>
            {brandOffers.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                {t("brands.noCoupon")}
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {brandOffers.map((offer) => (
                  <article
                    key={offer.id}
                    className="flex flex-col rounded-2xl border border-line bg-white p-5"
                  >
                    <h4 className="font-display text-xl font-800 uppercase text-navy">
                      {offer.title}
                    </h4>
                    {offer.description && (
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {offer.description}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-lg border-2 border-dashed border-brand/40 bg-ice px-4 py-2 font-mono text-base font-700 tracking-[0.08em] text-navy">
                        {offer.code}
                      </span>
                      {selectedBrand.website_url && (
                        <a
                          href={selectedBrand.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                        >
                          {t("brands.useOnSite")}
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {offer.expires_at
                        ? t("brands.expires", {
                            date: formatShortDate(offer.expires_at, intlLocale),
                          })
                        : t("brands.noExpiry")}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {brands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => chooseBrand(brand.id)}
              className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white p-4 text-center transition-colors hover:border-brand/40"
            >
              <span className="flex h-16 w-full items-center justify-center">
                {brand.logo_url ? (
                  <Image
                    src={brand.logo_url}
                    alt={t("common.brandLogoAlt", { name: brand.name })}
                    width={150}
                    height={56}
                    className="h-12 w-auto max-w-[150px] object-contain"
                  />
                ) : (
                  <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                    {t("common.logoComingSoon")}
                  </span>
                )}
              </span>
              <span className="font-display text-base font-800 uppercase leading-tight text-navy">
                {brand.name}
              </span>
            </button>
          ))}
        </div>
      )}

      {selectedBrand && brandEvents.length > 0 && (
        <section className="mt-14">
          <span className="eyebrow">{t("home.schedule.eyebrow")}</span>
          <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
            {t("brands.upcomingEvents")}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {brandEvents.map((event) => (
              <BentoEventCard
                key={event.id}
                event={event}
                showConfirmedBrands={false}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">{t("brands.paddlesEyebrow")}</span>
            <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
              {selectedBrand
                ? t("brands.brandPaddles", { brand: selectedBrand.name })
                : t("brands.allPaddles")}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-muted md:text-right">
            {t("brands.paddlesNote")}
          </p>
        </div>

        {compareProducts.length > 0 && (
          <div className="sticky bottom-4 z-30 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
            <div className="min-w-0">
              <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">
                {t("compare.selectedCount", { count: compareProducts.length })}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {compareProducts.map((product) => (
                  <span key={product.id} className="inline-flex items-center gap-1 rounded-full bg-ice px-2.5 py-1 text-xs font-600 text-navy">
                    {product.name}
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      aria-label={t("compare.remove")}
                      className="rounded-full p-0.5 text-muted hover:text-navy"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              {compareIds.length >= 3 && (
                <p className="mt-1.5 text-xs text-muted">{t("compare.maxReached")}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
              >
                {t("compare.clear")}
              </button>
              <button
                type="button"
                disabled={compareProducts.length < 2}
                onClick={() => setCompareOpen(true)}
                className="btn btn-primary btn-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("compare.open", { count: compareProducts.length })}
              </button>
            </div>
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-ice px-6 py-10 text-center text-sm text-muted">
            {selectedBrand
              ? t("brands.brandPaddlesSoon", { brand: selectedBrand.name })
              : t("brands.paddlesSoon")}
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const productUrl = product.product_url || product.brand_website;
              const images =
                product.image_urls && product.image_urls.length > 0
                  ? product.image_urls
                  : product.image_url
                    ? [product.image_url]
                    : [];
              const placeholder = "/images/pickleball-event-placeholder.svg";
              const isExpanded = expandedProductId === product.id;
              const selectedImage =
                selectedImages[product.id] || images[0] || placeholder;
              const specRows = SPEC_FIELDS.map((field) => ({
                label: t(`spec.${field.key}`),
                value: product.specifications?.[field.key],
              })).filter((row) => Boolean(row.value));

              const isCompared = compareIds.includes(product.id);
              if (!isExpanded) {
                return (
                  <article
                    key={product.id}
                    className="relative overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedProductId(product.id)}
                      className="flex w-full flex-col text-left"
                      aria-label={t("brands.viewProduct", { name: product.name })}
                    >
                      <span className="relative block aspect-[16/10] w-full overflow-hidden bg-white">
                        <Image
                          src={images[0] || placeholder}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          className="object-contain p-4"
                        />
                      </span>
                      <span className="flex w-full items-center justify-between gap-3 p-5">
                        <span className="min-w-0">
                          <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
                            {product.brand_name}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="font-display text-2xl font-800 uppercase leading-tight text-navy">
                              {product.name}
                            </span>
                            {product.play_style && (
                              <span className="rounded-full bg-brand/10 px-2 py-0.5 font-display text-[0.62rem] font-700 uppercase tracking-[0.06em] text-navy">
                                {t(PLAY_STYLE_LABEL_KEYS[product.play_style])}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white">
                          <Plus size={17} />
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      aria-pressed={isCompared}
                      disabled={!isCompared && compareIds.length >= 3}
                      className={`absolute left-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        isCompared
                          ? "border-brand-ink bg-brand-ink text-white"
                          : "border-line bg-white/95 text-navy hover:border-brand/50"
                      }`}
                    >
                      {isCompared ? <Check size={12} /> : <Plus size={12} />}
                      {isCompared ? t("compare.selected") : t("compare.add")}
                    </button>
                  </article>
                );
              }

              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:col-span-2 xl:col-span-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
                          {product.brand_name}
                        </p>
                        {product.play_style && (
                          <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.08em] text-navy">
                            {t(PLAY_STYLE_LABEL_KEYS[product.play_style])}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-0.5 font-display text-2xl font-800 uppercase leading-tight text-navy sm:text-3xl">
                        {product.name}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(product.id)}
                        aria-pressed={isCompared}
                        disabled={!isCompared && compareIds.length >= 3}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-600 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          isCompared
                            ? "border-brand-ink bg-brand-ink text-white"
                            : "border-line text-navy hover:bg-ice"
                        }`}
                      >
                        {isCompared ? <Check size={15} /> : <Plus size={15} />}
                        {isCompared ? t("compare.selected") : t("compare.add")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedProductId(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
                      >
                        <X size={15} />
                        {t("common.close")}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
                        <Image
                          key={selectedImage}
                          src={selectedImage}
                          alt={product.name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 60vw"
                          className="object-contain p-4"
                        />
                      </div>
                      {images.length > 1 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {images.map((url, index) => {
                            const selected = selectedImage === url;
                            return (
                              <button
                                key={`${url}-${index}`}
                                type="button"
                                onClick={() =>
                                  setSelectedImages((prev) => ({
                                    ...prev,
                                    [product.id]: url,
                                  }))
                                }
                                aria-label={t("brands.showImage", {
                                  name: product.name,
                                  number: index + 1,
                                })}
                                aria-pressed={selected}
                                className={`relative h-20 w-24 overflow-hidden rounded-lg border-2 bg-white p-1 transition-colors ${
                                  selected
                                    ? "border-brand"
                                    : "border-line hover:border-brand/40"
                                }`}
                              >
                                <Image
                                  src={url}
                                  alt={t("brands.showImage", {
                                    name: product.name,
                                    number: index + 1,
                                  })}
                                  fill
                                  sizes="96px"
                                  className="object-contain p-1"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col lg:col-span-5">
                      {product.description && (
                        <div
                          className="rich-text text-sm leading-relaxed text-muted"
                          dangerouslySetInnerHTML={{
                            __html: richTextForDisplay(product.description),
                          }}
                        />
                      )}
                      <PaddleRatingSummary summary={product.ratings} className="mt-5" />
                      {specRows.length > 0 && (
                        <div className="mt-5 overflow-hidden rounded-xl border border-line">
                          <p className="border-b border-line bg-ice px-3 py-2 font-display text-xs font-700 uppercase tracking-[0.1em] text-navy">
                            {t("brands.technicalSpecs")}
                          </p>
                          <table className="w-full text-left text-xs">
                            <thead className="bg-ice/60 text-navy">
                              <tr>
                                <th className="px-3 py-1.5 font-600">{t("brands.specification")}</th>
                                <th className="px-3 py-1.5 font-600">{t("brands.value")}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {specRows.map((row) => (
                                <tr key={row.label}>
                                  <td className="px-3 py-1.5 text-muted">
                                    {row.label}
                                  </td>
                                  <td className="px-3 py-1.5 font-600 text-navy">
                                    {row.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {product.features && (
                        <div className="mt-5">
                          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-brand-ink">
                            {t("brands.features")}
                          </p>
                          <div
                            className="rich-text mt-1 text-sm leading-relaxed text-muted"
                            dangerouslySetInnerHTML={{
                              __html: richTextForDisplay(product.features),
                            }}
                          />
                        </div>
                      )}
                      {productUrl && (
                        <a
                          href={productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm mt-6 self-start"
                        >
                          {t("brands.visitWebsite")}
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {compareOpen && compareProducts.length >= 2 && (
        <PaddleCompareModal
          products={compareProducts}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
}
