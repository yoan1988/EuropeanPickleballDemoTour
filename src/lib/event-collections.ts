import { createAdminClient } from "@/lib/supabase/admin";
import { getEventBrandPayments } from "@/lib/event-payments";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import type { Brand, EventProductSummary, EventRow } from "@/lib/types";

export interface AutoCollectionFields {
  brands: Brand[];
  demoProducts: EventProductSummary[];
}

export async function attachAutoEventCollections<T extends Pick<EventRow, "id" | "region" | "country">>(
  events: T[],
): Promise<(T & AutoCollectionFields)[]> {
  if (events.length === 0) return [];
  const admin = createAdminClient();
  const eventIds = events.map((event) => event.id);
  const payments = await getEventBrandPayments(eventIds);
  const paidBrandIds = Array.from(
    new Set(
      Array.from(payments.values())
        .flat()
        .filter((payment) => payment.status === "paid")
        .map((payment) => payment.brandId),
    ),
  );
  if (paidBrandIds.length === 0) {
    return events.map((event) => ({ ...event, brands: [], demoProducts: [] }));
  }
  const [brandsRes, productsRes, receiptsRes, locations] = await Promise.all([
    admin
      .from("brands")
      .select("id, slug, name, description, website_url, logo_url, visible, sort_order, created_at, updated_at")
      .in("id", paidBrandIds)
      .order("sort_order", { ascending: true }),
    admin
      .from("brand_products")
      .select("id, name, brand_id, demo_paddle_id")
      .in("brand_id", paidBrandIds)
      .order("name", { ascending: true }),
    admin
      .from("brand_stock_receipts")
      .select("brand_id, location_id, demo_paddle_id")
      .in("brand_id", paidBrandIds)
      .gt("quantity", 0)
      .not("demo_paddle_id", "is", null),
    getShippingLocations(true),
  ]);
  if (brandsRes.error) console.error("Failed to load paid brands:", brandsRes.error.message);
  if (productsRes.error) console.error("Failed to load event products:", productsRes.error.message);
  if (receiptsRes.error) console.error("Failed to load stock receipts:", receiptsRes.error.message);
  const brands = (brandsRes.data ?? []) as Brand[];
  const brandById = new Map(brands.map((brand) => [brand.id, brand]));
  const products = (productsRes.data ?? []) as {
    id: string;
    name: string;
    brand_id: string;
    demo_paddle_id: string | null;
  }[];
  const receiptKeys = new Set(
    ((receiptsRes.data ?? []) as { brand_id: string; location_id: string; demo_paddle_id: string | null }[])
      .filter((row) => row.demo_paddle_id)
      .map((row) => `${row.location_id}:${row.brand_id}:${row.demo_paddle_id}`),
  );

  return events.map((event) => {
    const paidForEvent = new Set(
      (payments.get(event.id) ?? [])
        .filter((payment) => payment.status === "paid")
        .map((payment) => payment.brandId),
    );
    if (paidForEvent.size === 0) {
      return { ...event, brands: [], demoProducts: [] };
    }
    const paidBrands = Array.from(paidForEvent)
      .map((id) => brandById.get(id))
      .filter((brand): brand is Brand => Boolean(brand))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const location = resolveShippingLocation(locations, event.region, event.country);
    const eventProducts: EventProductSummary[] = location
      ? products
          .filter(
            (product) =>
              paidForEvent.has(product.brand_id) &&
              product.demo_paddle_id &&
              receiptKeys.has(`${location.id}:${product.brand_id}:${product.demo_paddle_id}`),
          )
          .map((product) => ({ id: product.id, name: product.name, brand_id: product.brand_id }))
      : [];
    return { ...event, brands: paidBrands, demoProducts: eventProducts };
  });
}
