import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import {
  getPublicBrandBySlug,
  getPublicBrandOffers,
  getPublicBrandProducts,
} from "@/lib/brand-portal";
import { formatShortDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getPublicBrandBySlug(slug);
  if (!brand) return { title: "Brand not found" };
  const description =
    brand.description?.slice(0, 155) ||
    `Discover ${brand.name} pickleball paddles on the European Pickleball Demo Tour.`;
  return {
    title: `${brand.name} | European Pickleball Demo Tour`,
    description,
    openGraph: {
      title: `${brand.name} | European Pickleball Demo Tour`,
      description,
      images: brand.logo_url ? [{ url: brand.logo_url }] : undefined,
    },
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [brand, settings] = await Promise.all([
    getPublicBrandBySlug(slug),
    getSettings(),
  ]);
  if (!brand) notFound();

  const [products, offers] = await Promise.all([
    getPublicBrandProducts(brand.id),
    getPublicBrandOffers(brand.id),
  ]);
  const gallery = brand.gallery_urls ?? [];

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
          >
            <ArrowLeft size={16} />
            Back to the tour
          </Link>

          <header className="mt-6 grid gap-8 border-b border-line pb-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <span className="eyebrow">Brand</span>
              <div className="mt-4 flex flex-wrap items-center gap-5">
                {brand.logo_url && (
                  <span className="flex h-20 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-3">
                    <Image
                      src={brand.logo_url}
                      alt={`${brand.name} logo`}
                      width={130}
                      height={56}
                      className="h-12 w-auto max-w-full object-contain"
                    />
                  </span>
                )}
                <h1 className="display-section text-4xl text-navy sm:text-5xl">
                  {brand.name}
                </h1>
              </div>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">
                {brand.description ||
                  "Brand presentation coming soon. Discover this brand's paddles on the European Pickleball Demo Tour."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {brand.website_url && (
                  <a
                    href={brand.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    Visit {brand.name} website
                    <ArrowUpRight size={16} />
                  </a>
                )}
                {offers.length > 0 && (
                  <a href="#offers" className="btn btn-secondary btn-sm">
                    View offers
                  </a>
                )}
              </div>
            </div>

            {gallery.length > 0 && (
              <div className="lg:col-span-4">
                <div className="grid grid-cols-2 gap-2">
                  {gallery.slice(0, 4).map((url, index) => (
                    <div
                      key={`${url}-${index}`}
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-ice"
                    >
                      <Image
                        src={url}
                        alt={`${brand.name} image ${index + 1}`}
                        fill
                        sizes="(max-width: 1024px) 50vw, 20vw"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </header>

          <section className="py-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="eyebrow">Paddles</span>
                <h2 className="display-section mt-3 text-3xl text-navy sm:text-4xl">
                  The {brand.name} lineup
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-muted">
                Only paddles sent by the brand for demo are listed.
              </p>
            </div>

            {products.length > 0 ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => {
                  const productUrl = product.product_url || brand.website_url;
                  return (
                    <article
                      key={product.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                    >
                      <div className="relative aspect-[4/3] bg-ice">
                        <Image
                          src={product.image_url || "/images/event-placeholder.svg"}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          className="object-contain p-3"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-display text-2xl font-800 uppercase text-navy">
                          {product.name}
                        </h3>
                        {product.description && (
                          <p className="mt-2 text-sm leading-relaxed text-muted">
                            {product.description}
                          </p>
                        )}
                        <div className="mt-4 space-y-3 text-sm">
                          {product.features && (
                            <div>
                              <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                                Features
                              </p>
                              <p className="mt-1 whitespace-pre-line text-muted">
                                {product.features}
                              </p>
                            </div>
                          )}
                          {product.specs && (
                            <div>
                              <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                                Specifications
                              </p>
                              <p className="mt-1 whitespace-pre-line text-muted">
                                {product.specs}
                              </p>
                            </div>
                          )}
                          {product.technologies && (
                            <div>
                              <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                                Technologies
                              </p>
                              <p className="mt-1 whitespace-pre-line text-muted">
                                {product.technologies}
                              </p>
                            </div>
                          )}
                        </div>
                        {productUrl && (
                          <a
                            href={productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm mt-5 self-start"
                          >
                            View on brand website
                            <ExternalLink size={15} />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-line bg-ice px-6 py-10 text-center text-sm text-muted">
                Paddles from {brand.name} are coming soon.
              </div>
            )}
          </section>

          {offers.length > 0 && (
            <section id="offers" className="scroll-mt-28 border-t border-line py-12">
              <span className="eyebrow">Offers</span>
              <h2 className="display-section mt-3 text-3xl text-navy sm:text-4xl">
                Promotional offers &amp; discount codes
              </h2>
              <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {offers.map((offer) => (
                  <article
                    key={offer.id}
                    className="flex flex-col rounded-2xl border border-line bg-white p-5"
                  >
                    <h3 className="font-display text-xl font-800 uppercase text-navy">
                      {offer.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                      {offer.description || "Special offer for demo tour players."}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-lg border-2 border-dashed border-brand/40 bg-ice px-4 py-2 font-mono text-base font-700 tracking-[0.08em] text-navy">
                        {offer.code}
                      </span>
                      {brand.website_url && (
                        <a
                          href={brand.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                        >
                          Use on brand site
                          <ArrowUpRight size={15} />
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
            </section>
          )}

          <div className="rounded-2xl border border-line bg-ice px-5 py-4 text-xs leading-relaxed text-muted">
            The European Pickleball Demo Tour does not sell paddles or process
            orders. Purchases, payments, shipping, returns and customer service
            are handled directly by the brand. Players are directed to the
            brand&apos;s own website to complete a purchase.
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
