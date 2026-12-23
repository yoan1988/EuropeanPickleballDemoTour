"use client";

import { useState } from "react";
import Image from "next/image";
import { ExternalLink, Plus, X } from "lucide-react";
import TesterForm from "@/components/TesterForm";
import { formatShortDate } from "@/lib/format";
import { SPEC_FIELDS } from "@/lib/specs";
import { richTextForDisplay } from "@/lib/rich-text";
import type { Brand, CatalogOffer, CatalogProduct } from "@/lib/types";

export default function BrandsDirectory({
  brands,
  products,
  offers,
  initialBrandId,
}: {
  brands: Brand[];
  products: CatalogProduct[];
  offers: CatalogOffer[];
  initialBrandId?: string | null;
}) {
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(
    initialBrandId && brands.some((brand) => brand.id === initialBrandId)
      ? initialBrandId
      : null,
  );
  const [showTesterForm, setShowTesterForm] = useState(false);
  const selectedBrand =
    brands.find((brand) => brand.id === selectedBrandId) ?? null;
  const filteredProducts = selectedBrandId
    ? products.filter((product) => product.brand_id === selectedBrandId)
    : products;
  const brandOffers = selectedBrand
    ? offers.filter((offer) => offer.brand_id === selectedBrand.id)
    : [];

  const chooseBrand = (brandId: string | null) => {
    setSelectedBrandId(brandId);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        brandId ? `/brands?brand=${brandId}` : "/brands",
      );
    }
  };

  return (
    <div>
      {showTesterForm && (
        <div className="mb-8">
          <TesterForm brands={brands} defaultBrandId={selectedBrandId} />
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="max-w-3xl">
          <span className="eyebrow">Directory</span>
          <h1 className="display-section mt-3 text-3xl text-navy sm:text-5xl">
            Brands &amp; paddles
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Discover every brand and compare approved demo paddles. Select a
            brand to see its full details and coupon codes, or browse all
            brands.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTesterForm((value) => !value)}
          aria-expanded={showTesterForm}
          className="btn btn-primary btn-sm shrink-0"
        >
          {showTesterForm ? <X size={16} /> : <Plus size={16} />}
          {showTesterForm ? "Close form" : "Tested gear?"}
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => chooseBrand(null)}
          aria-pressed={!selectedBrandId}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.08em] transition-colors ${
            !selectedBrandId
              ? "bg-brand text-white"
              : "border border-line bg-white text-navy hover:border-brand/40"
          }`}
        >
          All brands
        </button>
        <p className="text-sm text-muted">
          {selectedBrand
            ? `Showing ${selectedBrand.name}. Click All brands to select another brand.`
            : "Select one brand to see its details and paddles."}
        </p>
      </div>

      {brands.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line bg-ice px-6 py-8 text-center text-sm text-muted">
          Participating brands will appear here soon.
        </p>
      ) : selectedBrand ? (
        <section className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-soft sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            <div className="flex h-16 w-[150px] shrink-0 items-center justify-center bg-white">
              {selectedBrand.logo_url ? (
                <Image
                  src={selectedBrand.logo_url}
                  alt={`${selectedBrand.name} logo`}
                  width={150}
                  height={56}
                  className="h-12 w-auto max-w-[150px] object-contain"
                />
              ) : (
                <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                  Logo coming soon
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
                {selectedBrand.name}
              </h2>
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
                {selectedBrand.description ||
                  "Brand description coming soon."}
              </p>
              {selectedBrand.website_url && (
                <a
                  href={selectedBrand.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 break-all text-sm font-600 text-brand hover:underline"
                >
                  {selectedBrand.website_url}
                  <ExternalLink size={15} className="shrink-0" />
                </a>
              )}
            </div>
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <h3 className="font-display text-2xl font-800 uppercase text-navy">
              Coupon codes
            </h3>
            {brandOffers.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No coupon code is currently available for this brand.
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
                          Use on brand site
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {offer.expires_at
                        ? `Expires ${formatShortDate(offer.expires_at)}`
                        : "No expiry date"}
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
                    alt={`${brand.name} logo`}
                    width={150}
                    height={56}
                    className="h-12 w-auto max-w-[150px] object-contain"
                  />
                ) : (
                  <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                    Logo coming soon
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

      <section className="mt-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">Paddles</span>
            <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
              {selectedBrand
                ? `${selectedBrand.name} paddles`
                : "All demo paddles"}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-muted md:text-right">
            Only approved paddles sent by brands for demo are listed. Purchases
            are completed directly with each brand.
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-ice px-6 py-10 text-center text-sm text-muted">
            {selectedBrand
              ? `Paddles from ${selectedBrand.name} are coming soon.`
              : "Paddles are coming soon."}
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
              const specRows = SPEC_FIELDS.map((field) => ({
                label: field.label,
                value: product.specifications?.[field.key],
              })).filter((row) => Boolean(row.value));
              return (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                >
                  <div className="relative aspect-[16/10] bg-ice">
                    <Image
                      src={images[0] || "/images/event-placeholder.svg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-contain p-4"
                    />
                  </div>
                  {images.length > 1 && (
                    <div className="grid grid-cols-4 gap-1.5 border-t border-line bg-white p-2">
                      {images.slice(0, 8).map((url, index) => (
                        <div
                          key={`${url}-${index}`}
                          className="relative aspect-square overflow-hidden rounded-lg bg-ice"
                        >
                          <Image
                            src={url}
                            alt={`${product.name} image ${index + 1}`}
                            fill
                            sizes="120px"
                            className="object-contain p-1"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                      {product.brand_name}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-800 uppercase text-navy">
                      {product.name}
                    </h3>
                    {product.description && (
                      <div
                        className="rich-text mt-2 text-sm leading-relaxed text-muted"
                        dangerouslySetInnerHTML={{
                          __html: richTextForDisplay(product.description),
                        }}
                      />
                    )}
                    {specRows.length > 0 && (
                      <div className="mt-4 overflow-hidden rounded-xl border border-line">
                        <p className="border-b border-line bg-ice px-3 py-2 font-display text-xs font-700 uppercase tracking-[0.1em] text-navy">
                          Technical specifications
                        </p>
                        <table className="w-full text-left text-xs">
                          <thead className="bg-ice/60 text-navy">
                            <tr>
                              <th className="px-3 py-1.5 font-600">Specification</th>
                              <th className="px-3 py-1.5 font-600">Value</th>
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
                      <div className="mt-4">
                        <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-brand">
                          Technologies &amp; features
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
                        className="mt-auto inline-flex items-center gap-1.5 pt-4 font-display text-sm font-700 uppercase tracking-[0.06em] text-brand hover:underline"
                      >
                        Visit website
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
