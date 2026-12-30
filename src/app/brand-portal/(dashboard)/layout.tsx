import BrandPortalShell from "@/components/brand/BrandPortalShell";
import { I18nProvider } from "@/components/I18nProvider";
import { requireBrand } from "@/lib/brand-auth";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { getBrandAlertCounts } from "@/lib/brand-alerts";

export const dynamic = "force-dynamic";

export default async function BrandDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ brand }, settings, { languages, regions, messages }] = await Promise.all([
    requireBrand(),
    getSettings(),
    getI18n("en"),
  ]);
  const alerts = await getBrandAlertCounts(brand.id);
  return (
    <I18nProvider locale="en" languages={languages} regions={regions} messages={messages}>
      <BrandPortalShell
        brandName={brand.name}
        contactEmail={settings.contactEmail}
        whatsappNumber={settings.whatsappNumber}
        badges={{
          "/brand-portal": alerts.brandPage,
          "/brand-portal/products": alerts.paddles,
          "/brand-portal/offers": alerts.offers,
          "/brand-portal/billing": alerts.billing,
        }}
        portalStage={brand.portal_stage ?? "live"}
      >
        {children}
      </BrandPortalShell>
    </I18nProvider>
  );
}
