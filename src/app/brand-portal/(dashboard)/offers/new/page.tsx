import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandOfferForm from "@/components/brand/BrandOfferForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Add offer",
  robots: { index: false, follow: false },
};

export default function NewBrandOfferPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/brand-portal/offers"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to offers
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Add an offer
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Add a promotional offer and discount code. Admin approval is required
          before it is published.
        </p>
      </div>
      <BrandOfferForm />
    </div>
  );
}
