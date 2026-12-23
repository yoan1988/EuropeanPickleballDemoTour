"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink, Plus, X } from "lucide-react";
import TesterForm from "@/components/TesterForm";
import type { Brand, CatalogProduct } from "@/lib/types";

export default function BrandsDirectory({
  brands,
  products,
}: {
  brands: Brand[];
  products: CatalogProduct[];
}) {
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [showTesterForm, setShowTesterForm] = useState(false);
  const selectedBrand = brands.find((brand) => brand.id === selectedBrandId) ?? null;
  const filteredProducts = selectedBrandId
    ? products.filter((product) => product.brand_id === selectedBrandId)
    : products;

  return (
    <div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setSelectedBrandId(null)}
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
          Select one brand to see its details and filter its paddles.
        </p>
      </div>

      {brands.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-ice px-6 py-8 text-center text-sm text-muted">
          Participating brands will appear here soon.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {brands.map((brand) => {
            const selected = selectedBrandId === brand.id;
            return (
              <div
                key={brand.id}
                className={`rounded-2xl border transition-colors ${
                  selected
                    ? "col-span-2 border-brand bg-white shadow-soft md:col-span-2"
                    : "col-span-1 border-line bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setSelectedBrandId(selected ? null : brand.id)
                  }
                  aria-pressed={selected}
                  className="flex w-full flex-col items-center gap-2.5 p-4 text-center"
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
                {selected && (
                  <div className="border-t border-line px-4 pb-4 pt-3">
                    <p className="text-sm leading-relaxed text-muted">
                      {brand.description || "Brand description coming soon."}
                    </p>
                    {brand.website_url && (
                      <div className="mt-2">
                        <a
                          href={brand.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 break-all text-sm font-600 text-brand hover:underline"
                        >
                          {brand.website_url}
                          <ExternalLink size={14} className="shrink-0" />
                        </a>
                      </div>
                    )}
                    {brand.slug && (
                      <div className="mt-3">
                        <Link
                          href={`/brands/${brand.slug}`}
                          className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.06em] text-navy hover:text-brand"
                        >
                          View brand page
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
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
              const productUrl =
                product.product_url || product.brand_website;
              return (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                >
                  <div className="relative aspect-[16/10] bg-ice">
                    <Image
                      src={product.image_url || "/images/event-placeholder.svg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-contain p-4"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                      {product.brand_name}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-800 uppercase text-navy">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                        {product.description}
                      </p>
                    )}
                    {product.specs && (
                      <p className="mt-2 line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-muted">
                        {product.specs}
                      </p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                      {product.brand_slug && (
                        <Link
                          href={`/brands/${product.brand_slug}`}
                          className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.06em] text-navy hover:text-brand"
                        >
                          Brand page
                          <ArrowRight size={15} />
                        </Link>
                      )}
                      {productUrl && (
                        <a
                          href={productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.06em] text-brand hover:underline"
                        >
                          Visit website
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

      <section className="mt-16 rounded-2xl border border-line bg-ice p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <span className="eyebrow">Tested gear?</span>
            <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
              Share your tester information
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Tested paddles at a demo? Add your details and select the brands
              you tested. Brand partners may contact you with marketing
              information.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowTesterForm((value) => !value)}
            aria-expanded={showTesterForm}
            className="btn btn-primary shrink-0"
          >
            {showTesterForm ? <X size={17} /> : <Plus size={17} />}
            {showTesterForm ? "Close form" : "Add tester information"}
          </button>
        </div>
        {showTesterForm && (
          <div className="mt-6">
            <TesterForm
              brands={brands}
              defaultBrandId={selectedBrandId}
            />
          </div>
        )}
      </section>
    </div>
  );
}
