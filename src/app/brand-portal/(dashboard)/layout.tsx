import BrandPortalShell from "@/components/brand/BrandPortalShell";
import { requireBrand } from "@/lib/brand-auth";

export const dynamic = "force-dynamic";

export default async function BrandDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { brand } = await requireBrand();
  return (
    <BrandPortalShell brandName={brand.name} brandSlug={brand.slug}>
      {children}
    </BrandPortalShell>
  );
}
