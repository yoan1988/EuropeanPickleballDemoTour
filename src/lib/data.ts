import type {
  Brand,
  Enquiry,
  EventCategory,
  EventProductSummary,
  EventRow,
  EventWithBrands,
  SiteSettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./settings";
import { createAdminClient, createPublicClient } from "./supabase/admin";
import { contentKey, getContentTranslations, localizeRecords } from "./i18n";
import { getEventBrandPayments } from "@/lib/event-payments";

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  PPA: "PPA Tour",
  APP: "APP Tour",
  OPEN: "International Open",
  CLUB_DEMO: "Club Demo",
};

export const ENQUIRY_TYPE_LABELS = {
  brand: "Brand enquiry",
  club: "Club & organizer",
  player: "Player",
  other: "Other",
} as const;


type RawEventRow = EventRow & {
  event_brands?: { brands: Brand | Brand[] | null }[];
  event_demo_products?: {
    brand_products: EventProductSummary | EventProductSummary[] | null;
  }[];
};

function mapEventRow(row: RawEventRow): EventWithBrands {
  const { event_brands, event_demo_products, ...event } = row;
  const brands: Brand[] = [];
  for (const link of event_brands ?? []) {
    const value = link.brands;
    if (Array.isArray(value)) brands.push(...value);
    else if (value) brands.push(value);
  }
  const demoProducts: EventProductSummary[] = [];
  for (const link of event_demo_products ?? []) {
    const value = link.brand_products;
    if (Array.isArray(value)) demoProducts.push(...value);
    else if (value) demoProducts.push(value);
  }
  return { ...event, brands, demoProducts };
}

export async function getSettings(locale = "en"): Promise<SiteSettings> {
  const supabase = createPublicClient();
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
  if (locale !== "en") {
    const lookup = await getContentTranslations(locale);
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      const translated = lookup.get(contentKey("setting", key, "value"));
      if (translated !== undefined) settings[key] = translated;
    }
  }
  return settings as unknown as SiteSettings;
}

export async function getBrands(options?: {
  includeHidden?: boolean;
  locale?: string;
}): Promise<Brand[]> {
  const supabase = createPublicClient();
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
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select(
      "*, event_brands(brands(id, name, description, website_url, logo_url, visible, sort_order)), event_demo_products(brand_products(id, name, brand_id))",
    )
    .order("start_date", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to load events:", error.message);
    return [];
  }

  const mapped = (data ?? []).map((row) => mapEventRow(row as RawEventRow));
  const payments = await getEventBrandPayments(mapped.map((event) => event.id));
  const events = mapped.map((event) => {
    const paidBrandIds = new Set(
      (payments.get(event.id) ?? [])
        .filter((payment) => payment.status === "paid")
        .map((payment) => payment.brandId),
    );
    return {
      ...event,
      brands: event.brands.filter((brand) => paidBrandIds.has(brand.id)),
      demoProducts: event.demoProducts.filter(
        (product) => Boolean(product.brand_id && paidBrandIds.has(product.brand_id)),
      ),
    };
  });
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
    .select(
      "*, event_brands(brands(*)), event_demo_products(brand_products(id, name))",
    )
    .order("sort_order", { ascending: true })
    .order("start_date", { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => mapEventRow(row as RawEventRow));
}

export async function getAdminEvent(id: string): Promise<EventWithBrands | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select(
      "*, event_brands(brands(*)), event_demo_products(brand_products(id, name))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapEventRow(data as RawEventRow);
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
