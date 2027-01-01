import type { MetadataRoute } from "next";
import { getLanguages } from "@/lib/i18n";
import { hreflangCode } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

async function latestPublicUpdate() {
  const admin = createAdminClient();
  const [events, brands, settings, translations, networkManagers, networkCountries] = await Promise.all([
    admin.from("events").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("brands").select("updated_at").eq("visible", true).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("site_settings").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("ui_translations").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("staff_public_profiles").select("updated_at").eq("is_published", true).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("network_countries").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const dates = [events.data, brands.data, settings.data, translations.data, networkManagers.data, networkCountries.data]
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
      .eq("visible", true),
  ]);
  const brands = ((brandsResult.data ?? []) as { slug: string; updated_at?: string }[]);
  const defaultLocale = languages.find((language) => language.is_default)?.code ?? languages[0]?.code ?? "en";
  const languageUrls = (suffix: string) => {
    const map: Record<string, string> = {};
    for (const language of languages) {
      map[hreflangCode(language.code)] = `${SITE_URL}/${language.code}${suffix}`;
    }
    map["x-default"] = `${SITE_URL}/${defaultLocale}${suffix}`;
    return map;
  };
  const staticPaths = [
    { path: "", changeFrequency: "weekly" as const, priority: 1 },
    { path: "/brands", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/clubs", changeFrequency: "monthly" as const, priority: 0.7 },
    ...(brands.length > 0
      ? [{ path: "/brands/directory", changeFrequency: "weekly" as const, priority: 0.6 }]
      : []),
    { path: "/career", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/privacy", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/cookies", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly" as const, priority: 0.3 },
    { path: "/accessibility", changeFrequency: "yearly" as const, priority: 0.3 },
  ];
  const entries: MetadataRoute.Sitemap = [];
  for (const language of languages) {
    for (const item of staticPaths) {
      entries.push({
        url: `${SITE_URL}/${language.code}${item.path}`,
        lastModified,
        changeFrequency: item.changeFrequency,
        priority: item.priority,
        alternates: { languages: languageUrls(item.path) },
      });
    }
  }
  for (const brand of brands) {
    if (!brand.slug) continue;
    const suffix = `/brands/${brand.slug}`;
    for (const language of languages) {
      entries.push({
        url: `${SITE_URL}/${language.code}${suffix}`,
        lastModified: brand.updated_at ? new Date(brand.updated_at) : lastModified,
        changeFrequency: "weekly",
        priority: 0.7,
        alternates: { languages: languageUrls(suffix) },
      });
    }
  }
  return entries;
}
