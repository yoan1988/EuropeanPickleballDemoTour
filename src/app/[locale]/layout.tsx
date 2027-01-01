import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { I18nProvider } from "@/components/I18nProvider";
import StructuredData from "@/components/StructuredData";
import CookieConsent from "@/components/CookieConsent";
import { getI18n } from "@/lib/i18n";
import { STATIC_LANGUAGES } from "@/lib/languages-static";
import { buildPageMetadata, buildAlternates } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import { getSettings } from "@/lib/data";

export const revalidate = 3600;

export function generateStaticParams() {
  return STATIC_LANGUAGES.map((language) => ({ locale: language.code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t, languages } = await getI18n(locale);
  if (!languages.some((language) => language.code === locale)) return {};
  const alternates = await buildAlternates(locale, "/");
  const meta = await buildPageMetadata({
    locale,
    path: "/",
    title: t("meta.home.title"),
    description: t("meta.home.description"),
    siteName: t("site.name"),
    ogTitle: t("meta.home.title"),
    ogDescription: t("meta.home.ogDescription"),
    twitterImage: "/images/pickleball-demo-tour-find-us.webp",
  });
  return {
    ...meta,
    title: {
      default: t("meta.home.title"),
      template: `%s | ${t("site.name")}`,
    },
    keywords: t("meta.keywords")
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean),
    alternates: {
      canonical: alternates.canonical,
      languages: alternates.languages,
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
  const [{ languages, regions, messages }, settings] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
  ]);
  if (!languages.some((language) => language.code === locale)) notFound();
  const { t } = await getI18n(locale);
  const organization = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: t("site.name"),
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/images/pickleball-demo-tour-official-logo.png`,
    },
    email: CONTACT_EMAIL,
    description: t("meta.home.description"),
    areaServed: "Worldwide",
    knowsAbout: [
      "Pickleball",
      "Pickleball paddles",
      "Paddle demo events",
      "Sports equipment testing",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      availableLanguage: languages.map((language) => language.name),
    },
    sameAs: [settings.instagramTourUrl, settings.tiktokUrl].filter(Boolean),
  };
  const website = {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: t("site.name"),
    description: t("meta.home.description"),
    inLanguage: languages.map((language) => language.locale),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
  const dir = /^(ar|he|fa|ur)(-|$)/i.test(locale) ? "rtl" : "ltr";
  return (
    <I18nProvider locale={locale} languages={languages} regions={regions} messages={messages}>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.lang=${JSON.stringify(locale)};document.documentElement.dir=${JSON.stringify(dir)};`,
        }}
      />
      <div lang={locale} dir={dir}>
        <StructuredData data={{ "@context": "https://schema.org", "@graph": [organization, website] }} />
        {children}
        <CookieConsent />
      </div>
    </I18nProvider>
  );
}
