import type { MetadataRoute } from "next";
import { getLanguages } from "@/lib/i18n";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://european-pickleball-demo-tour.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const languages = await getLanguages();
  const entries: MetadataRoute.Sitemap = [];
  for (const language of languages) {
    const base = `${siteUrl}/${language.code}`;
    entries.push(
      { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
      {
        url: `${base}/brands`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
      },
      {
        url: `${base}/privacy`,
        lastModified: now,
        changeFrequency: "yearly",
        priority: 0.3,
      },
      {
        url: `${base}/cookies`,
        lastModified: now,
        changeFrequency: "yearly",
        priority: 0.3,
      },
    );
  }
  return entries;
}
