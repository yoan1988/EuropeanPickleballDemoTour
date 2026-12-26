import type { MetadataRoute } from "next";
import { getLanguages } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { hreflangCode } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

async function latestPublicUpdate() {
  const admin = createAdminClient();
  const [events, brands, settings, translations] = await Promise.all([
    admin.from("events").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("brands").select("updated_at").eq("visible", true).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("site_settings").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin
      .from("ui_translations")
      .select("updated_at")
      .in("key", ["clubs.title", "clubs.faq.q1", "brands.faq.q1", "faq.title"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const dates = [events.data, brands.data, settings.data, translations.data]
    .map((row) => (row as { updated_at?: string } | null)?.updated_at)
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value).getTime())
    .filter((value) => Number.isFinite(value));
  return dates.length ? new Date(Math.max(...dates)) : new Date();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const admin = createAdminClient();
  const [languages, lastModified, brandsResult] = await Promise.all([
    getLanguages(),
    latestPublicUpdate(),
    admin
      .from("brands")
      .select("slug, updated_at")
      .eq("visible", true)
      .not("slug", "is", null),
  ]);
  const brands = ((brandsResult.data ?? []) as { slug: string; updated_at?: string }[]);
  const staticPaths = [
    { path: "", changeFrequency: "weekly" as const, priority: 1 },
    { path: "/brands", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/clubs", changeFrequency: "monthly" as const, priority: 0.7 },
    { path: "/brands/directory", changeFrequency: "weekly" as const, priority: 0.6 },
    { path: "/career", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/privacy", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/cookies", changeFrequency: "yearly" as const, priority: 0.3 },
  ];
  const entries: MetadataRoute.Sitemap = [];
  for (const language of languages) {
    for (const item of staticPaths) {
      const languagesMap: Record<string, string> = {};
      for (const alt of languages) {
        languagesMap[hreflangCode(alt.code)] =
          `${SITE_URL}/${alt.code}${item.path}`;
      }
      languagesMap["x-default"] = `${SITE_URL}/en${item.path}`;
      entries.push({
        url: `${SITE_URL}/${language.code}${item.path}`,
        lastModified,
        changeFrequency: item.changeFrequency,
        priority: item.priority,
        alternates: { languages: languagesMap },
      });
    }
  }
  for (const brand of brands) {
    if (!brand.slug) continue;
    for (const language of languages) {
      const languagesMap: Record<string, string> = {};
      for (const alt of languages) {
        languagesMap[hreflangCode(alt.code)] =
          `${SITE_URL}/${alt.code}/brands/${brand.slug}`;
      }
      languagesMap["x-default"] = `${SITE_URL}/en/brands/${brand.slug}`;
      entries.push({
        url: `${SITE_URL}/${language.code}/brands/${brand.slug}`,
        lastModified: brand.updated_at ? new Date(brand.updated_at) : lastModified,
        changeFrequency: "weekly",
        priority: 0.7,
        alternates: { languages: languagesMap },
      });
    }
  }
  return entries;
}
