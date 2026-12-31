import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getProductRatingSummaries,
  normalizePlayStyle,
  ratingSummaryFor,
  RATING_CRITERIA,
  PUBLIC_REVIEW_THRESHOLD,
} from "@/lib/paddles";
import AdminPaddleEditForm from "@/components/admin/AdminPaddleEditForm";
import type { AdminPaddleRecord } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Paddles",
  robots: { index: false, follow: false },
};

function formatScore(value: number) {
  return value > 0 ? value.toFixed(2) : "—";
}

function playStyleLabel(style: string | null | undefined) {
  return style === "all_court" ? "All-Court" : style === "power" ? "Power" : style === "control" ? "Control" : "";
}

function criterionLabel(key: string) {
  return key === "forgiveness"
    ? "Forgiveness"
    : key === "power"
      ? "Power"
      : key === "pop"
        ? "Pop"
        : key === "control"
          ? "Control"
          : "Spin";
}

function returnPath(params: { brand?: string; sort?: string; product?: string }) {
  const search = new URLSearchParams();
  if (params.brand) search.set("brand", params.brand);
  if (params.sort) search.set("sort", params.sort);
  if (params.product) search.set("product", params.product);
  const query = search.toString();
  return `/admin/paddles${query ? `?${query}` : ""}`;
}

export default async function AdminPaddlesPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; sort?: string; product?: string; updated?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const admin = createAdminClient();
  const [brandsRes, productsRes, summaries] = await Promise.all([
    admin
      .from("brands")
      .select("id, name, logo_url, visible, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    admin
      .from("brand_products")
      .select(
        "id, brand_id, demo_paddle_id, name, description, specs, technologies, features, image_url, image_urls, specifications, product_url, play_style, updated_at, brands(name, website_url, visible)",
      )
      .order("name", { ascending: true }),
    getProductRatingSummaries(),
  ]);

  const brands = (brandsRes.data ?? []) as Array<{
    id: string;
    name: string;
    logo_url: string | null;
    visible: boolean;
    sort_order: number;
  }>;
  const selectedBrandId = brands.some((brand) => brand.id === params.brand) ? params.brand ?? null : null;
  const sort = params.sort === "worst" ? "worst" : "best";

  const products: AdminPaddleRecord[] = ((productsRes.data ?? []) as Array<Record<string, unknown>>).flatMap((row) => {
    const rawBrand = row.brands;
    const brand = Array.isArray(rawBrand) ? rawBrand[0] : rawBrand;
    const brandRecord = brand as { name?: string; website_url?: string | null; visible?: boolean } | null;
    const productId = String(row.id ?? "");
    if (!productId || !row.brand_id) return [];
    return [
      {
        id: productId,
        brand_id: String(row.brand_id),
        demo_paddle_id: typeof row.demo_paddle_id === "string" ? row.demo_paddle_id : null,
        name: String(row.name ?? ""),
        description: typeof row.description === "string" ? row.description : null,
        specs: typeof row.specs === "string" ? row.specs : null,
        technologies: typeof row.technologies === "string" ? row.technologies : null,
        features: typeof row.features === "string" ? row.features : null,
        image_url: typeof row.image_url === "string" ? row.image_url : null,
        image_urls: Array.isArray(row.image_urls) ? row.image_urls.filter((url): url is string => typeof url === "string") : [],
        specifications: (row.specifications as Record<string, string> | null) ?? {},
        product_url: typeof row.product_url === "string" ? row.product_url : null,
        play_style: normalizePlayStyle(row.play_style),
        ratings: ratingSummaryFor(summaries, productId),
        brand_name: brandRecord?.name ?? "Brand",
        brand_website: brandRecord?.website_url ?? null,
        updated_at: typeof row.updated_at === "string" ? row.updated_at : undefined,
      },
    ];
  });

  const filtered = products.filter((product) => !selectedBrandId || product.brand_id === selectedBrandId);
  const rated = filtered
    .filter((product) => product.ratings.reviewCount > 0)
    .sort((a, b) => {
      const diff = sort === "best" ? b.ratings.overall - a.ratings.overall : a.ratings.overall - b.ratings.overall;
      if (diff !== 0) return diff;
      if (a.ratings.reviewCount !== b.ratings.reviewCount) {
        return sort === "best" ? b.ratings.reviewCount - a.ratings.reviewCount : a.ratings.reviewCount - b.ratings.reviewCount;
      }
      return a.name.localeCompare(b.name);
    });
  const unrated = filtered
    .filter((product) => product.ratings.reviewCount === 0)
    .sort((a, b) => a.name.localeCompare(b.name));
  const sorted = [...rated, ...unrated];
  const selectedProduct = params.product ? products.find((product) => product.id === params.product) ?? null : null;
  const listPath = returnPath({ brand: selectedBrandId ?? undefined, sort });
  const detailPath = selectedProduct
    ? returnPath({ brand: selectedBrandId ?? undefined, sort, product: selectedProduct.id })
    : listPath;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Partners</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Paddles</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Review all paddles, aggregate player ratings and edit paddle details directly. Public ratings and review counts are hidden until a paddle reaches {PUBLIC_REVIEW_THRESHOLD} reviews.
        </p>
      </div>

      <AdminTabs
        ariaLabel="Brands workspace"
        tabs={[
          { href: "/admin/brands", label: "Brands" },
          { href: "/admin/paddles", label: "Paddles", active: true },
          { href: "/admin/approvals", label: "Approvals" },
        ]}
      />

      {params.updated && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Paddle saved and public pages refreshed.
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="admin-label">Brand</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              <Link
                href={returnPath({ sort, product: selectedProduct?.id })}
                className={`flex min-h-20 items-center justify-center rounded-xl border px-3 py-3 text-center font-display text-sm font-800 uppercase transition-colors ${
                  !selectedBrandId ? "border-brand bg-brand-ink text-white" : "border-line bg-white text-navy hover:border-brand/40"
                }`}
              >
                All brands
              </Link>
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={returnPath({ brand: brand.id, sort, product: selectedProduct?.id })}
                  title={brand.name}
                  className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border px-3 py-3 text-center transition-colors ${
                    selectedBrandId === brand.id ? "border-brand bg-brand-ink text-white" : "border-line bg-white text-navy hover:border-brand/40"
                  }`}
                >
                  {brand.logo_url ? (
                    <Image src={brand.logo_url} alt={brand.name} width={120} height={44} className="h-9 w-auto max-w-[120px] object-contain" />
                  ) : (
                    <span className="font-display text-sm font-800 uppercase">{brand.name}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="admin-label">Rating sort</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link
                href={returnPath({ brand: selectedBrandId ?? undefined, sort: "best", product: selectedProduct?.id })}
                className={`rounded-lg px-3.5 py-2 font-display text-xs font-700 uppercase tracking-[0.06em] ${sort === "best" ? "bg-brand-ink text-white" : "border border-line bg-white text-navy hover:border-brand/40"}`}
              >
                Best rated
              </Link>
              <Link
                href={returnPath({ brand: selectedBrandId ?? undefined, sort: "worst", product: selectedProduct?.id })}
                className={`rounded-lg px-3.5 py-2 font-display text-xs font-700 uppercase tracking-[0.06em] ${sort === "worst" ? "bg-brand-ink text-white" : "border border-line bg-white text-navy hover:border-brand/40"}`}
              >
                Least rated
              </Link>
            </div>
          </div>
        </div>
      </section>

      {selectedProduct && (
        <section id="paddle-detail" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link href={listPath} className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
                <ArrowLeft size={15} />
                Back to paddles
              </Link>
              <p className="mt-3 font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">{selectedProduct.brand_name}</p>
              <h2 className="mt-1 font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">{selectedProduct.name}</h2>
            </div>
            {selectedProduct.play_style && (
              <span className="rounded-full bg-brand/10 px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] text-navy">
                {playStyleLabel(selectedProduct.play_style)}
              </span>
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-brand/20 bg-brand/5 p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">Testers rating (aggregated)</p>
                <div className="mt-2 flex flex-wrap items-end gap-5">
                  <div>
                    <p className="font-display text-4xl font-800 leading-none text-navy">
                      {formatScore(selectedProduct.ratings.overall)}
                      <span className="ml-1 text-lg text-muted">/ 10</span>
                    </p>
                    <p className="mt-1 text-xs font-600 uppercase tracking-[0.08em] text-muted">Overall average — used for sorting</p>
                  </div>
                  <div>
                    <p className="font-display text-3xl font-800 leading-none text-navy">{selectedProduct.ratings.reviewCount}</p>
                    <p className="mt-1 text-xs font-600 uppercase tracking-[0.08em] text-muted">Number of player reviews</p>
                  </div>
                </div>
              </div>
              <span className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] ${selectedProduct.ratings.reviewCount >= PUBLIC_REVIEW_THRESHOLD ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {selectedProduct.ratings.reviewCount >= PUBLIC_REVIEW_THRESHOLD ? "Visible publicly" : "Hidden publicly (< 10 reviews)"}
              </span>
            </div>
            <dl className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {RATING_CRITERIA.map((criterion) => (
                <div key={criterion.key} className="rounded-xl bg-white px-3 py-2.5">
                  <dt className="text-xs font-700 uppercase tracking-[0.06em] text-muted">{criterionLabel(criterion.key)}</dt>
                  <dd className="mt-1 font-mono text-lg font-700 text-navy">
                    {formatScore(selectedProduct.ratings[criterion.key])}
                    <span className="text-xs font-500 text-muted"> / 10</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6">
            <AdminPaddleEditForm
              key={`${selectedProduct.id}-${selectedProduct.updated_at ?? ""}`}
              product={selectedProduct}
              returnTo={detailPath}
              cancelHref={listPath}
            />
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-display text-2xl font-800 uppercase text-navy">
          Paddles <span className="text-muted">({sorted.length})</span>
        </h2>
        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
            No paddles found for this selection.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sorted.map((product) => {
              const image = product.image_urls?.[0] || product.image_url || "/images/pickleball-event-placeholder.svg";
              return (
                <Link
                  key={product.id}
                  href={returnPath({ brand: selectedBrandId ?? undefined, sort, product: product.id })}
                  className={`overflow-hidden rounded-2xl border bg-white transition-colors hover:border-brand/50 ${selectedProduct?.id === product.id ? "border-brand shadow-soft" : "border-line"}`}
                >
                  <div className="relative aspect-[16/10] bg-white">
                    <Image src={image} alt={product.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain p-4" />
                  </div>
                  <div className="border-t border-line p-4">
                    <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">{product.brand_name}</p>
                    <h3 className="mt-1 font-display text-xl font-800 uppercase leading-tight text-navy">{product.name}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-ice px-2.5 py-1 font-600 text-navy">
                        {product.ratings.reviewCount > 0 ? `${product.ratings.reviewCount} review${product.ratings.reviewCount === 1 ? "" : "s"}` : "No reviews"}
                      </span>
                      {product.ratings.reviewCount > 0 && (
                        <span className="rounded-full bg-brand/10 px-2.5 py-1 font-700 text-navy">
                          Overall {product.ratings.overall.toFixed(2)} / 10
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
