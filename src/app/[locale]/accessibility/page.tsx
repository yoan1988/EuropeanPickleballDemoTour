import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { isConfigured } from "@/lib/settings";
import { localePath } from "@/lib/i18n-shared";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await getI18n(locale);
  return buildPageMetadata({
    locale,
    path: "/accessibility",
    title: t("meta.accessibility.title"),
    description: t("meta.accessibility.description"),
    siteName: t("site.name"),
  });
}

export default async function AccessibilityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings] = await Promise.all([getI18n(locale), getSettings(locale)]);

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-20 pt-28 md:pt-36">
        <div className="container-page">
          <span className="eyebrow">{t("legal.eyebrow")}</span>
          <h1 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
            {t("accessibility.title")}
          </h1>
          <p className="mt-3 text-sm text-muted">{t("accessibility.updated")}</p>
          <div className="mt-8 max-w-3xl space-y-5 text-[0.98rem] leading-relaxed text-muted">
            <p>{t("accessibility.p1")}</p>
            <p>{t("accessibility.p2")}</p>
            <p>
              {t("accessibility.contact")}{" "}
              {isConfigured(settings.contactEmail) ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-600 text-brand-ink underline underline-offset-2"
                >
                  {settings.contactEmail}
                </a>
              ) : (
                <span>{t("privacy.emailPlaceholder")}</span>
              )}
              .{" "}
              <Link
                href={localePath(locale, "/privacy")}
                className="font-600 text-brand-ink underline underline-offset-2"
              >
                {t("privacy.title")}
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
