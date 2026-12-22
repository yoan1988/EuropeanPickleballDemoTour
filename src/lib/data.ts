import type {
  Brand,
  Enquiry,
  EventCategory,
  EventRow,
  EventWithBrands,
  SiteSettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./settings";
import { createAdminClient, createPublicClient } from "./supabase/admin";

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
} as const;

export async function getSettings(): Promise<SiteSettings> {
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
  return settings as unknown as SiteSettings;
}

export async function getBrands(options?: {
  includeHidden?: boolean;
}): Promise<Brand[]> {
  const supabase = createPublicClient();
  let query = supabase.from("brands").select("*").order("sort_order", {
    ascending: true,
  });
  if (!options?.includeHidden) {
    query = query.eq("visible", true);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load brands:", error.message);
    return [];
  }
  return (data ?? []) as Brand[];
}

export async function getEvents(): Promise<EventWithBrands[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_brands(brands(*))")
    .order("start_date", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to load events:", error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    const { event_brands, ...event } = row as EventRow & {
      event_brands?: { brands: Brand | Brand[] | null }[];
    };
    const brands: Brand[] = [];
    for (const link of event_brands ?? []) {
      const value = link.brands;
      if (Array.isArray(value)) brands.push(...value);
      else if (value) brands.push(value);
    }
    return { ...event, brands };
  });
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
    .select("*, event_brands(brands(*))")
    .order("sort_order", { ascending: true })
    .order("start_date", { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const { event_brands, ...event } = row as EventRow & {
      event_brands?: { brands: Brand | Brand[] | null }[];
    };
    const brands: Brand[] = [];
    for (const link of event_brands ?? []) {
      const value = link.brands;
      if (Array.isArray(value)) brands.push(...value);
      else if (value) brands.push(value);
    }
    return { ...event, brands };
  });
}

export async function getAdminEvent(id: string): Promise<EventWithBrands | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_brands(brands(*))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { event_brands, ...event } = data as EventRow & {
    event_brands?: { brands: Brand | Brand[] | null }[];
  };
  const brands: Brand[] = [];
  for (const link of event_brands ?? []) {
    const value = link.brands;
    if (Array.isArray(value)) brands.push(...value);
    else if (value) brands.push(value);
  }
  return { ...event, brands };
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
