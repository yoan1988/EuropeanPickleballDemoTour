import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CareerOffers from "@/components/CareerOffers";
import { getSettings } from "@/lib/data";
import { getPublicJobOffers } from "@/lib/hiring";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    path: "/career",
    title: "Career | Pickleball Demo Tour",
    description: "Explore open roles and apply to join the Pickleball Demo Tour team.",
    siteName: "Pickleball Demo Tour",
  });
}

export default async function CareerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const [{ locale }, offers] = await Promise.all([params, getPublicJobOffers()]);
  const settings = await getSettings(locale);
  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-16 pt-28 md:pt-36">
        <div className="container-page">
          <div className="max-w-3xl">
            <p className="font-display text-xs font-700 uppercase tracking-[0.18em] text-brand">Join the tour</p>
            <h1 className="mt-2 font-display text-4xl font-800 uppercase leading-tight text-navy sm:text-5xl">Career</h1>
            <div className="mt-4 space-y-4 text-base leading-relaxed text-muted">
              <p>
                We bring the best paddles from leading international brands directly to pickleball communities, giving players the opportunity to test them on the court at clubs and tournaments.
              </p>
              <p>
                We&apos;re expanding our global network of demo events across continents and countries, and we&apos;re looking for people to join us and make it happen.
              </p>
              <p>
                Explore our opportunities and apply below.
              </p>
            </div>
          </div>
          <div className="mt-10">
            <CareerOffers offers={offers} />
          </div>
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
