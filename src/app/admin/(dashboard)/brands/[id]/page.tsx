import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import BrandForm from "@/components/admin/BrandForm";
import { getAdminBrand } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Edit brand",
  robots: { index: false, follow: false },
};

export default async function EditBrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const brand = await getAdminBrand(id);
  if (!brand) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/brands"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to brands
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Edit brand
        </h1>
        <p className="mt-2 text-sm text-muted">{brand.name}</p>
      </div>
      <BrandForm brand={brand} />
    </div>
  );
}
