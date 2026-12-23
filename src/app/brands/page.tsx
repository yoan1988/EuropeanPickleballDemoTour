import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BrandsDirectory from "@/components/BrandsDirectory";
import { getBrands, getSettings } from "@/lib/data";
import {
  getPublicCatalogOffers,
  getPublicCatalogProducts,
} from "@/lib/brand-portal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brands & Paddles | European Pickleball Demo Tour",
  description:
    "Discover every participating pickleball brand, their paddles, demo models and coupon codes on the European Pickleball Demo Tour.",
};

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string }>;
}) {
  const params = await searchParams;
  const [settings, brands, products, offers] = await Promise.all([
    getSettings(),
    getBrands(),
    getPublicCatalogProducts(),
    getPublicCatalogOffers(),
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
            initialBrandId={params.brand ?? null}
          />
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
