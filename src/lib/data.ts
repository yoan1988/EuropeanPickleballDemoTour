import { unstable_cache } from "next/cache";
import type {
  Brand,
  Enquiry,
  EventCategory,
  EventRow,
  EventWithBrands,
  SiteSettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./settings";
import { createAdminClient } from "./supabase/admin";
import { contentKey, getContentTranslations, localizeRecords } from "./i18n";
import { attachAutoEventCollections } from "@/lib/event-collections";

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  TOURNAMENT: "Tournament",
  CLUB_DEMO: "Club Demo",
};

export const ENQUIRY_TYPE_LABELS = {
  brand: "Brand enquiry",
  club: "Club & organizer",
  player: "Player",
  other: "Other",
} as const;


async function loadSettings(locale: string): Promise<SiteSettings> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value");

  if (error) {
    console.error("Failed to load settings:", error.message);
    return { ...DEFAULT_SETTINGS };
  }

  const settings: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of data ?? []) {
    if (row.key in DEFAULT_SETTINGS) {
      settings[row.key] = row.value ?? "";
    }
  }
  const lookup = await getContentTranslations(locale);
  const translatableSettingKeys = ["heroTitle", "heroSubtitle", "footerDescription", "footerCopyright"];
  for (const key of translatableSettingKeys) {
    const translated = lookup.get(contentKey("setting", key, "value"));
    if (translated !== undefined && translated.trim()) settings[key] = translated;
  }
  return settings as unknown as SiteSettings;
}

const getSettingsCached = unstable_cache(loadSettings, ["settings"], {
  tags: ["public", "settings", "content"],
  revalidate: 3600,
});

export function getSettings(locale = "en"): Promise<SiteSettings> {
  return getSettingsCached(locale);
}

async function loadBrands(locale: string, includeHidden: boolean): Promise<Brand[]> {
  const supabase = createAdminClient();
  let query = supabase
    .from("brands")
    .select(
      "id, slug, name, description, website_url, logo_url, visible, sort_order, created_at, updated_at",
    )
    .order("sort_order", { ascending: true });
  if (!includeHidden) {
    query = query.eq("visible", true);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load brands:", error.message);
    return [];
  }
  const brands = (data ?? []) as Brand[];
  if (locale === "en") return brands;
  const lookup = await getContentTranslations(locale);
  return localizeRecords(lookup, "brand", brands, ["description"]);
}

const getBrandsCached = unstable_cache(loadBrands, ["brands"], {
  tags: ["public", "brands"],
  revalidate: 3600,
});

export function getBrands(options?: { includeHidden?: boolean; locale?: string }): Promise<Brand[]> {
  return getBrandsCached(options?.locale ?? "en", Boolean(options?.includeHidden));
}

async function loadEvents(locale: string): Promise<EventWithBrands[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select(
      "id, title, city, country, venue, region, start_date, end_date, category, description, image_url, external_url, status, sort_order, estimated_players, price_cents, pricing_track, currency, created_at, updated_at",
    )
    .order("start_date", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to load events:", error.message);
    return [];
  }

  const events = await attachAutoEventCollections((data ?? []) as EventRow[]);
  if (locale === "en") return events;
  const lookup = await getContentTranslations(locale);
  return localizeRecords(lookup, "event", events, [
    "title",
    "venue",
    "description",
    "country",
  ]);
}

const getEventsCached = unstable_cache(loadEvents, ["events"], {
  tags: ["public", "events"],
  revalidate: 3600,
});

export function getEvents(locale = "en"): Promise<EventWithBrands[]> {
  return getEventsCached(locale);
}

export async function getAdminBrands(): Promise<Brand[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brands")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Brand[];
}

export async function getAdminEvents(): Promise<EventWithBrands[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("start_date", { ascending: true });
  if (error) throw new Error(error.message);
  return attachAutoEventCollections((data ?? []) as EventRow[]);
}

export async function getAdminEvent(id: string): Promise<EventWithBrands | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const [event] = await attachAutoEventCollections([data as EventRow]);
  return event ?? null;
}

export async function getAdminBrand(id: string): Promise<Brand | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brands")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Brand) ?? null;
}

export async function getAdminEnquiries(): Promise<Enquiry[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Enquiry[];
}
export async function getBrandConversionStats(): Promise<{
  requests: number;
  converted: number;
  conversionRate: number;
}> {
  const supabase = createAdminClient();
  const [requestsRes, linkedRes] = await Promise.all([
    supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("type", "brand"),
    supabase
      .from("brands")
      .select("source_enquiry_id")
      .not("source_enquiry_id", "is", null),
  ]);
  if (requestsRes.error) console.error("Failed to count brand requests:", requestsRes.error.message);
  if (linkedRes.error) console.error("Failed to count converted brand requests:", linkedRes.error.message);
  const requests = requestsRes.count ?? 0;
  const converted = new Set(
    ((linkedRes.data ?? []) as { source_enquiry_id: string | null }[])
      .map((row) => row.source_enquiry_id)
      .filter((id): id is string => Boolean(id)),
  ).size;
  return {
    requests,
    converted,
    conversionRate: requests > 0 ? Math.min(100, Math.round((converted / requests) * 100)) : 0,
  };
}

export async function getBrandOnboardingChecklist(brandId: string): Promise<{
  hasDemoPaddles: boolean;
  hasPublishedProduct: boolean;
  hasActiveOffer: boolean;
  hasSelectedEvent: boolean;
  hasInvoiceActivity: boolean;
}> {
  const supabase = createAdminClient();
  const [paddlesRes, productsRes, offersRes, requestsRes, invoicesRes] = await Promise.all([
    supabase
      .from("demo_paddles")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId)
      .is("revoked_at", null),
    supabase
      .from("brand_products")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId),
    supabase
      .from("brand_offers")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId)
      .eq("active", true),
    supabase
      .from("brand_event_requests")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId)
      .neq("status", "cancelled"),
    supabase
      .from("brand_invoices")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId),
  ]);
  return {
    hasDemoPaddles: (paddlesRes.count ?? 0) > 0,
    hasPublishedProduct: (productsRes.count ?? 0) > 0,
    hasActiveOffer: (offersRes.count ?? 0) > 0,
    hasSelectedEvent: (requestsRes.count ?? 0) > 0,
    hasInvoiceActivity: (invoicesRes.count ?? 0) > 0,
  };
}
