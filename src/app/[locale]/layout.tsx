import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { I18nProvider } from "@/components/I18nProvider";
import { getI18n, getDefaultLocale } from "@/lib/i18n";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://european-pickleball-demo-tour.vercel.app";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t, languages } = await getI18n(locale);
  if (!languages.some((language) => language.code === locale)) return {};
  const defaultLocale = await getDefaultLocale();
  const languagesAlternates: Record<string, string> = {};
  for (const language of languages) {
    languagesAlternates[language.code] = `/${language.code}`;
  }
  languagesAlternates["x-default"] = `/${defaultLocale}`;
  return {
    title: {
      default: t("meta.home.title"),
      template: `%s | ${t("site.name")}`,
    },
    description: t("meta.home.description"),
    keywords: t("meta.keywords")
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean),
    alternates: {
      canonical: `/${locale}`,
      languages: languagesAlternates,
    },
    openGraph: {
      type: "website",
      locale: languages.find((language) => language.code === locale)?.locale,
      url: `${siteUrl}/${locale}`,
      siteName: t("site.name"),
      title: t("meta.home.title"),
      description: t("meta.home.ogDescription"),
      images: [{ url: "/images/hero-home.webp", width: 2400, height: 1466 }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("meta.home.title"),
      description: t("meta.home.ogDescription"),
      images: ["/images/hero-home.webp"],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { languages, regions, messages } = await getI18n(locale);
  if (!languages.some((language) => language.code === locale)) notFound();
  return (
    <I18nProvider locale={locale} languages={languages} regions={regions} messages={messages}>
      {children}
    </I18nProvider>
  );
}
