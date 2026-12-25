import { createAdminClient } from "@/lib/supabase/admin";
import type { ShippingLocation } from "@/lib/types";

export interface BrandStockReceipt {
  id: string;
  brand_id: string;
  location_id: string;
  demo_paddle_id: string | null;
  model_name: string;
  quantity: number;
  received_on: string;
  received_by_email: string | null;
  notes: string | null;
  created_at: string;
  location?: ShippingLocation | null;
}

export async function getShippingLocations(activeOnly = false): Promise<ShippingLocation[]> {
  const admin = createAdminClient();
  let query = admin.from("shipping_locations").select("*").order("region_code").order("applies_to_country", { ascending: true });
  if (activeOnly) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load shipping locations:", error.message);
    return [];
  }
  return (data ?? []) as ShippingLocation[];
}

export function resolveShippingLocation(
  locations: ShippingLocation[],
  region: string | null | undefined,
  country: string | null | undefined,
): ShippingLocation | null {
  if (!region) return null;
  const normalizedCountry = (country ?? "").trim().toLowerCase();
  if (normalizedCountry) {
    const override = locations.find(
      (location) =>
        location.region_code === region &&
        location.applies_to_country &&
        location.applies_to_country.trim().toLowerCase() === normalizedCountry,
    );
    if (override) return override;
  }
  return (
    locations.find(
      (location) => location.region_code === region && !location.applies_to_country,
    ) ?? null
  );
}

export async function getBrandStockReceipts(brandId: string): Promise<BrandStockReceipt[]> {
  const admin = createAdminClient();
  const [receiptsRes, locationsRes] = await Promise.all([
    admin
      .from("brand_stock_receipts")
      .select("*")
      .eq("brand_id", brandId)
      .order("received_on", { ascending: false })
      .order("created_at", { ascending: false }),
    admin.from("shipping_locations").select("*"),
  ]);
  if (receiptsRes.error) {
    console.error("Failed to load stock receipts:", receiptsRes.error.message);
    return [];
  }
  if (locationsRes.error) console.error("Failed to load shipping locations:", locationsRes.error.message);
  const locations = new Map(
    ((locationsRes.data ?? []) as ShippingLocation[]).map((location) => [location.id, location]),
  );
  return ((receiptsRes.data ?? []) as BrandStockReceipt[]).map((receipt) => ({
    ...receipt,
    location: locations.get(receipt.location_id) ?? null,
  }));
}

export async function getBrandReceivedLocationIds(brandId: string): Promise<Set<string>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_stock_receipts")
    .select("location_id")
    .eq("brand_id", brandId)
    .gt("quantity", 0);
  if (error) {
    console.error("Failed to load received paddle locations:", error.message);
    return new Set();
  }
  return new Set(((data ?? []) as { location_id: string }[]).map((row) => row.location_id));
}
