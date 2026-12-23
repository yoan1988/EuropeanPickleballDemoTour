import type { Metadata } from "next";
import BrandProfileForm from "@/components/brand/BrandProfileForm";
import { requireBrand } from "@/lib/brand-auth";
import { getPendingSubmissions } from "@/lib/brand-portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Brand page",
  robots: { index: false, follow: false },
};

export default async function BrandPortalProfilePage() {
  const { brand } = await requireBrand();
  const pending = await getPendingSubmissions(brand.id);
  const pendingProfile = pending.find((item) => item.type === "profile") ?? null;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Brand page
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          {brand.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Update your brand presentation. Every change is reviewed by the tour
          admin before it appears on your public brand page.
        </p>
      </div>
      <BrandProfileForm brand={brand} pendingProfile={pendingProfile} />
    </div>
  );
}
