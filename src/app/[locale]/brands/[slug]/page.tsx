import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StructuredData from "@/components/StructuredData";
import BentoEventCard from "@/components/BentoEventCard";
import PaddleRatingSummary from "@/components/PaddleRatingSummary";
import { getPublicBrandBySlug } from "@/lib/brand-portal";
import { getI18n } from "@/lib/i18n";
import { getBrands, getSettings } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";
import { localePath } from "@/lib/i18n-shared";
import { formatShortDate } from "@/lib/format";
import { SPEC_FIELDS } from "@/lib/specs";
import { PLAY_STYLE_LABEL_KEYS } from "@/lib/paddles";
import { instagramUrl } from "@/lib/athletes";
import { richTextForDisplay } from "@/lib/rich-text";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export async function generateStaticParams() {
  const brands = await getBrands();
  return brands.filter((brand) => brand.slug).map((brand) => ({ slug: brand.slug as string }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await getPublicBrandBySlug(slug, locale);
  if (!data) return {};
  const { t } = await getI18n(locale);
  const description =
    data.brand.description?.replace(/<[^>]+>/g, " ").slice(0, 300) ||
    t("brands.descriptionComingSoon");
  return buildPageMetadata({
    locale,
    path: `/brands/${slug}`,
    title: data.brand.name,
    description,
    siteName: t("site.name"),
  });
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [{ t, languages }, data, settings] = await Promise.all([
    getI18n(locale),
    getPublicBrandBySlug(slug, locale),
    getSettings(locale),
  ]);
  if (!data) notFound();
  const { brand, products, offers, events } = data;
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const canonical = `${SITE_URL}/${locale}/brands/${slug}`;
  const brandData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Brand",
        "@id": `${canonical}#brand`,
        name: brand.name,
        description: brand.description || undefined,
        logo: brand.logo_url || undefined,
        url: canonical,
        sameAs: brand.website_url ? [brand.website_url] : undefined,
      },
      ...(products.length > 0
        ? [
            {
              "@type": "ItemList",
              itemListElement: products.map((product, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: {
                  "@type": "Product",
                  name: product.name,
                  description: product.description
                    ? product.description.replace(/<[^>]+>/g, " ").slice(0, 500)
                    : undefined,
                  image: product.image_urls?.[0] || product.image_url || undefined,
                  brand: { "@type": "Brand", name: brand.name },
                  offers: product.product_url
                    ? {
                        "@type": "Offer",
                        url: product.product_url,
                        availability: "https://schema.org/InStock",
                      }
                    : undefined,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <StructuredData data={brandData} />
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <Link
            href={localePath(locale, "/brands/directory")}
            className="inline-flex items-center gap-1.5 text-sm font-600 text-brand-ink hover:underline"
          >
            ← {t("brands.allBrands")}
          </Link>

          <section className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-soft sm:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              <div className="flex h-20 w-[170px] shrink-0 items-center justify-center bg-white">
                {brand.logo_url ? (
                  <Image
                    src={brand.logo_url}
                    alt={t("common.brandLogoAlt", { name: brand.name })}
                    width={160}
                    height={60}
                    className="h-14 w-auto max-w-[160px] object-contain"
                  />
                ) : (
                  <span className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
                    {t("common.logoComingSoon")}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
                  {brand.name}
                </h1>
                <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
                  {brand.description || t("brands.descriptionComingSoon")}
                </p>
                {brand.website_url && (
                  <a
                    href={brand.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 break-all text-sm font-600 text-brand-ink hover:underline"
                  >
                    {brand.website_url}
                    <ExternalLink size={15} className="shrink-0" />
                  </a>
                )}
              </div>
            </div>
          </section>

          {brand.athletes && brand.athletes.length > 0 && (
            <section className="mt-10">
              <h2 className="display-section text-3xl text-navy sm:text-4xl">
                {t("brands.brandAthletes")}
              </h2>
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {brand.athletes.map((athlete) => (
                  <article
                    key={athlete.id}
                    className="overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-ice">
                      <Image
                        src={athlete.photo_url}
                        alt={athlete.name}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="font-display text-2xl font-800 uppercase leading-tight text-navy">
                        {athlete.name}
                      </h3>
                      <a
                        href={instagramUrl(athlete.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-sm font-700 text-brand-ink hover:underline"
                      >
                        @{athlete.instagram}
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="mt-10">
            <h2 className="font-display text-2xl font-800 uppercase text-navy">
              {t("brands.couponCodes")}
            </h2>
            {offers.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t("brands.noCoupon")}</p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {offers.map((offer) => (
                  <article key={offer.id} className="rounded-2xl border border-line bg-white p-5">
                    <h3 className="font-display text-xl font-800 uppercase text-navy">{offer.title}</h3>
                    {offer.description && <p className="mt-2 text-sm text-muted">{offer.description}</p>}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-lg border-2 border-dashed border-brand/40 bg-ice px-4 py-2 font-mono text-base font-700 tracking-[0.08em] text-navy">
                        {offer.code}
                      </span>
                      {brand.website_url && (
                        <a href={brand.website_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                          {t("brands.useOnSite")}
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {offer.expires_at
                        ? t("brands.expires", { date: formatShortDate(offer.expires_at, intlLocale) })
                        : t("brands.noExpiry")}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {events.length > 0 && (
            <section className="mt-12">
              <span className="eyebrow">{t("home.schedule.eyebrow")}</span>
              <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
                {t("brands.upcomingEvents")}
              </h2>
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <BentoEventCard
                    key={event.id}
                    event={event}
                    showConfirmedBrands={false}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="mt-12">
            <span className="eyebrow">{t("brands.paddlesEyebrow")}</span>
            <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
              {t("brands.brandPaddles", { brand: brand.name })}
            </h2>
            <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted">{t("brands.paddlesNote")}</p>
            {products.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-line bg-ice px-6 py-8 text-center text-sm text-muted">
                {t("brands.brandPaddlesSoon", { brand: brand.name })}
              </p>
            ) : (
              <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => {
                  const images = product.image_urls?.length
                    ? product.image_urls
                    : product.image_url
                      ? [product.image_url]
                      : [];
                  const image = images[0] || "/images/pickleball-event-placeholder.svg";
                  const specs = SPEC_FIELDS.map((field) => ({
                    label: t(`spec.${field.key}`),
                    value: product.specifications?.[field.key],
                  })).filter((row) => Boolean(row.value));
                  return (
                    <article key={product.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                      <div className="relative aspect-[4/3] bg-white">
                        <Image src={image} alt={product.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain p-4" />
                      </div>
                      <div className="border-t border-line p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl font-800 uppercase leading-tight text-navy">
                            {product.name}
                          </h3>
                          {product.play_style && (
                            <span className="rounded-full bg-brand/10 px-2 py-0.5 font-display text-[0.62rem] font-700 uppercase tracking-[0.06em] text-navy">
                              {t(PLAY_STYLE_LABEL_KEYS[product.play_style])}
                            </span>
                          )}
                        </div>
                        {product.description && (
                          <div className="rich-text mt-2 text-sm leading-relaxed text-muted" dangerouslySetInnerHTML={{ __html: richTextForDisplay(product.description) }} />
                        )}
                        <PaddleRatingSummary summary={product.ratings} className="mt-4" />
                        {specs.length > 0 && (
                          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                            {specs.map((row) => (
                              <div key={row.label} className="contents">
                                <dt className="text-muted">{row.label}</dt>
                                <dd className="font-600 text-navy">{row.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {product.features && (
                          <div className="rich-text mt-4 text-sm leading-relaxed text-muted" dangerouslySetInnerHTML={{ __html: richTextForDisplay(product.features) }} />
                        )}
                        {(product.product_url || brand.website_url) && (
                          <a
                            href={(product.product_url || brand.website_url) as string}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary btn-sm mt-5"
                          >
                            {t("brands.visitWebsite")}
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
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
