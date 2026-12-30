import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BrandsDirectory from "@/components/BrandsDirectory";
import { getBrands, getSettings } from "@/lib/data";
import {
  getPublicCatalogOffers,
  getPublicCatalogProducts,
  getPublicUpcomingEventsByBrand,
} from "@/lib/brand-portal";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { getOngoingTesterEvents, getTesterCatalog } from "@/lib/tester-catalog";
import { getCurrentAdminContext } from "@/lib/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [{ t }, visibleBrands] = await Promise.all([
    getI18n(locale),
    getBrands(),
  ]);
  const meta = await buildPageMetadata({
    locale,
    path: "/brands/directory",
    title: t("meta.brands.title"),
    description: t("meta.brands.description"),
    siteName: t("site.name"),
  });
  if (visibleBrands.length === 0) {
    return { ...meta, robots: { index: false, follow: true } };
  }
  return meta;
}

export default async function BrandsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [settings, brands, products, offers, testerCatalog, testerEvents, eventsByBrand, adminContext] = await Promise.all([
    getSettings(locale),
    getBrands({ locale }),
    getPublicCatalogProducts(locale),
    getPublicCatalogOffers(locale),
    getTesterCatalog(),
    getOngoingTesterEvents(),
    getPublicUpcomingEventsByBrand(locale),
    getCurrentAdminContext(),
  ]);

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <BrandsDirectory
            brands={brands}
            products={products}
            offers={offers}
            models={testerCatalog.models}
            events={testerEvents}
            eventsByBrand={eventsByBrand}
            initialBrandId={null}
            canUseTesterForm={adminContext !== null}
          />
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
