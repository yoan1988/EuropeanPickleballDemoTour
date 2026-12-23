import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import BrandProductForm from "@/components/brand/BrandProductForm";
import { requireBrand } from "@/lib/brand-auth";
import { getAvailableDemoPaddles } from "@/lib/brand-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Add paddle",
  robots: { index: false, follow: false },
};

export default async function NewBrandProductPage() {
  const { brand } = await requireBrand();
  const available = await getAvailableDemoPaddles(brand.id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/brand-portal/products"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to paddles
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Add a paddle
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Only paddles you sent to the tour for demo can be added here. Your
          submission will be reviewed by admin before publication.
        </p>
      </div>

      {available.length === 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-6 text-sm leading-relaxed text-muted">
          <Info size={20} className="mt-0.5 shrink-0 text-brand" />
          <p>
            No unused demo paddle is registered for {brand.name}. The tour team
            registers each paddle received for demo before it can be listed.
            Contact the tour admin if a demo paddle is missing.
          </p>
        </div>
      ) : (
        <BrandProductForm demoPaddles={available} />
      )}
    </div>
  );
}
