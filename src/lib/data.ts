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


export async function getSettings(locale = "en"): Promise<SiteSettings> {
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

export async function getBrands(options?: {
  includeHidden?: boolean;
  locale?: string;
}): Promise<Brand[]> {
  const supabase = createAdminClient();
  let query = supabase
    .from("brands")
    .select(
      "id, slug, name, description, website_url, logo_url, visible, sort_order, created_at, updated_at",
    )
    .order("sort_order", { ascending: true });
  if (!options?.includeHidden) {
    query = query.eq("visible", true);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load brands:", error.message);
    return [];
  }
  const brands = (data ?? []) as Brand[];
  if (!options?.locale || options.locale === "en") return brands;
  const lookup = await getContentTranslations(options.locale);
  return localizeRecords(lookup, "brand", brands, ["description"]);
}

export async function getEvents(locale = "en"): Promise<EventWithBrands[]> {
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
