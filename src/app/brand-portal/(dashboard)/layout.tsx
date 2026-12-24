import BrandPortalShell from "@/components/brand/BrandPortalShell";
import { I18nProvider } from "@/components/I18nProvider";
import { requireBrand } from "@/lib/brand-auth";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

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
  return (
    <I18nProvider locale="en" languages={languages} regions={regions} messages={messages}>
      <BrandPortalShell
        brandName={brand.name}
        contactEmail={settings.contactEmail}
        whatsappNumber={settings.whatsappNumber}
      >
        {children}
      </BrandPortalShell>
    </I18nProvider>
  );
}
