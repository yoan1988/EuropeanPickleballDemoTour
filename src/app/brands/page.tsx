import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BrandsDirectory from "@/components/BrandsDirectory";
import { getBrands, getSettings } from "@/lib/data";
import { getPublicCatalogProducts } from "@/lib/brand-portal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brands & Paddles | European Pickleball Demo Tour",
  description:
    "Discover every participating pickleball brand, their paddles and demo models on the European Pickleball Demo Tour.",
};

export default async function BrandsPage() {
  const [settings, brands, products] = await Promise.all([
    getSettings(),
    getBrands(),
    getPublicCatalogProducts(),
  ]);

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <div className="max-w-3xl">
            <span className="eyebrow">Brands &amp; paddles</span>
            <h1 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
              Discover every brand. Compare the paddles.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Explore the participating brands and approved demo paddles. Select
              a brand to see its details and paddles, then find them on the tour.
            </p>
          </div>
          <BrandsDirectory brands={brands} products={products} />
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
