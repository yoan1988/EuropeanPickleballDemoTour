import BrandPortalShell from "@/components/brand/BrandPortalShell";
import { requireBrand } from "@/lib/brand-auth";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function BrandDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { brand } = await requireBrand();
  const settings = await getSettings();
  return (
    <BrandPortalShell
      brandName={brand.name}
      contactEmail={settings.contactEmail}
      whatsappNumber={settings.whatsappNumber}
    >
      {children}
    </BrandPortalShell>
  );
}
