import type { Metadata } from "next";
import { getDefaultLocale, getLanguages } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export function hreflangCode(code: string): string {
  if (code === "cnr") return "sr-Latn-ME";
  if (code === "nb") return "nb-NO";
  return code;
}

export async function buildAlternates(locale: string, path = "/") {
  const [languages, defaultLocale] = await Promise.all([
    getLanguages(),
    getDefaultLocale(),
  ]);
  const suffix = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  const languagesAlternates: Record<string, string> = {};
  for (const language of languages) {
    languagesAlternates[hreflangCode(language.code)] =
      `${SITE_URL}/${language.code}${suffix}`;
  }
  languagesAlternates["x-default"] =
    `${SITE_URL}/${defaultLocale}${suffix}`;
  return {
    canonical: `${SITE_URL}/${locale}${suffix}`,
    languages: languagesAlternates,
  };
}

export async function buildPageMetadata({
  locale,
  path,
  title,
  description,
  siteName,
  ogTitle,
  ogDescription,
  image = "/images/pickleball-demo-tour-find-us.webp",
  twitterImage,
  imageWidth = 1200,
  imageHeight = 1200,
  type = "website",
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  siteName: string;
  ogTitle?: string;
  ogDescription?: string;
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  twitterImage?: string;
  type?: "website" | "article";
}): Promise<Metadata> {
  const [alternates, languages] = await Promise.all([
    buildAlternates(locale, path),
    getLanguages(),
  ]);
  const language = languages.find((item) => item.code === locale);
  const ogTitleValue = ogTitle || title;
  const ogDescriptionValue = ogDescription || description;
  const imageUrl = new URL(image, SITE_URL).toString();
  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    alternates,
    openGraph: {
      type,
      locale: language?.locale,
      url: alternates.canonical,
      siteName,
      title: ogTitleValue,
      description: ogDescriptionValue,
      images: [
        {
          url: imageUrl,
          width: imageWidth,
          height: imageHeight,
          alt: siteName,
          type: "image/webp",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitleValue,
      description: ogDescriptionValue,
      images: [twitterImage || image],
    },
  };
}
