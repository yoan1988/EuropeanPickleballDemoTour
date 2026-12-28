import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getJobOffer } from "@/lib/hiring";
import { updateJobOffer } from "@/actions/hiring";
import JobOfferForm from "@/components/admin/JobOfferForm";
import { getRegions } from "@/lib/regions";
import { getMarketCountries } from "@/lib/event-pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Edit job offer", robots: { index: false, follow: false } };

export default async function EditJobOfferPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [offer, regions, countries] = await Promise.all([
    getJobOffer(id),
    getRegions(),
    getMarketCountries(),
  ]);
  if (!offer) notFound();
  const locationOptions = Array.from(
    new Set([...regions.map((region) => region.name), ...countries.map((country) => country.name)]),
  ).sort((a, b) => a.localeCompare(b));
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/hiring?tab=offers" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to hiring
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">Edit job offer</h1>
        <p className="mt-2 text-sm text-muted">{offer.title}</p>
      </div>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <JobOfferForm offer={offer} action={updateJobOffer} locationOptions={locationOptions} />
      </section>
    </div>
  );
}
