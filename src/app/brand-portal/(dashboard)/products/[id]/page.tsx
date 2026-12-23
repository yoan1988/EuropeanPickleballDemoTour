import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import BrandProductForm from "@/components/brand/BrandProductForm";
import { requireBrand } from "@/lib/brand-auth";
import {
  getAdminDemoPaddles,
  getBrandProduct,
  getPendingSubmissions,
} from "@/lib/brand-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit paddle",
  robots: { index: false, follow: false },
};

export default async function EditBrandProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { brand } = await requireBrand();
  const [product, pending, demoPaddles] = await Promise.all([
    getBrandProduct(id, brand.id),
    getPendingSubmissions(brand.id),
    getAdminDemoPaddles(brand.id),
  ]);
  if (!product) notFound();
  const pendingSubmission =
    pending.find(
      (item) => item.type === "product_update" && item.target_id === product.id,
    ) ?? null;
  const demoModel =
    demoPaddles.find((item) => item.id === product.demo_paddle_id)?.model_name ?? "";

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
          Edit paddle
        </h1>
        <p className="mt-2 text-sm text-muted">{product.name}</p>
      </div>
      <BrandProductForm
        product={product}
        demoModel={demoModel}
        pendingSubmission={pendingSubmission}
      />
    </div>
  );
}
