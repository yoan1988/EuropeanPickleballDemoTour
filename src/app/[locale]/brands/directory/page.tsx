import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BrandsDirectory from "@/components/BrandsDirectory";
import { getBrands, getEvents, getSettings } from "@/lib/data";
import {
  getPublicCatalogOffers,
  getPublicCatalogProducts,
  getPublicUpcomingEventsByBrand,
} from "@/lib/brand-portal";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [{ t }, { count }] = await Promise.all([
    getI18n(locale),
    createAdminClient()
      .from("brands")
      .select("id", { count: "exact", head: true })
      .eq("visible", true),
  ]);
  const meta = await buildPageMetadata({
    locale,
    path: "/brands/directory",
    title: t("meta.brands.title"),
    description: t("meta.brands.description"),
    siteName: t("site.name"),
  });
  if (!count) {
    return { ...meta, robots: { index: false, follow: true } };
  }
  return meta;
}

export default async function BrandsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ brand?: string }>;
}) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const [settings, brands, products, offers, allEvents, eventsByBrand] = await Promise.all([
    getSettings(locale),
    getBrands({ locale }),
    getPublicCatalogProducts(locale),
    getPublicCatalogOffers(locale),
    getEvents(locale),
    getPublicUpcomingEventsByBrand(locale),
  ]);
  const events = allEvents.map((event) => ({
    id: event.id,
    title: event.title,
    start_date: event.start_date,
    city: event.city,
    country: event.country,
    region: event.region,
  }));

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <BrandsDirectory
            brands={brands}
            products={products}
            offers={offers}
            events={events}
            eventsByBrand={eventsByBrand}
            initialBrandId={search.brand ?? null}
          />
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
