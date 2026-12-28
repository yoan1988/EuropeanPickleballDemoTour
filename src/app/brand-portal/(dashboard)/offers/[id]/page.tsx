import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import BrandOfferForm from "@/components/brand/BrandOfferForm";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandOffer, getPendingSubmissions } from "@/lib/brand-portal";
import { getBrandRejectedSubmissions } from "@/lib/brand-alerts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit offer",
  robots: { index: false, follow: false },
};

export default async function EditBrandOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { brand } = await requireBrand();
  const [offer, pending, rejected] = await Promise.all([
    getBrandOffer(id, brand.id),
    getPendingSubmissions(brand.id),
    getBrandRejectedSubmissions(brand.id),
  ]);
  if (!offer) notFound();
  const pendingSubmission =
    pending.find(
      (item) => item.type === "offer_update" && item.target_id === offer.id,
    ) ?? null;
  const rejectedSubmission =
    rejected.offers.find(
      (item) => item.target_id === offer.id,
    ) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/brand-portal/offers"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to offers
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit offer
        </h1>
        <p className="mt-2 text-sm text-muted">{offer.title}</p>
      </div>
      <BrandOfferForm offer={offer} pendingSubmission={pendingSubmission} rejectedSubmission={rejectedSubmission} />
    </div>
  );
}
