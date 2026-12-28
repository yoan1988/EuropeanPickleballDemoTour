import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandForm from "@/components/admin/BrandForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - New brand",
  robots: { index: false, follow: false },
};

export default async function NewBrandPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/brands"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to brands
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          New brand
        </h1>
        <p className="mt-2 text-sm text-muted">
          Add a participating paddle brand and optionally upload its logo.
        </p>
      </div>
      <BrandForm />
    </div>
  );
}
