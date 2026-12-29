import { createAdminClient } from "@/lib/supabase/admin";
import { getTodayIso } from "@/lib/event-schedule";
import type { Brand, TesterEventOption } from "@/lib/types";

export interface TesterCatalogModel {
  demo_paddle_id: string;
  product_id: string | null;
  brand_id: string;
  name: string;
  image_url: string | null;
  product_url: string | null;
}

export interface OngoingTesterEvent extends TesterEventOption {
  end_date: string | null;
}

export function isTesterEventOngoing(
  event: { status?: string | null; start_date?: string | null; end_date?: string | null },
  todayIso = getTodayIso(),
): boolean {
  if (event.status !== "upcoming") return false;
  if (!event.start_date) return false;
  const endDate = event.end_date || event.start_date;
  return event.start_date <= todayIso && endDate >= todayIso;
}

export async function getTesterCatalog(): Promise<{
  brands: Brand[];
  models: TesterCatalogModel[];
}> {
  const admin = createAdminClient();
  const [brandsRes, paddlesRes, productsRes] = await Promise.all([
    admin
      .from("brands")
      .select("id, slug, name, description, website_url, logo_url, visible, sort_order, created_at, updated_at")
      .eq("visible", true)
      .order("sort_order", { ascending: true }),
    admin
      .from("demo_paddles")
      .select("id, brand_id, model_name, revoked_at")
      .is("revoked_at", null)
      .order("model_name", { ascending: true }),
    admin
      .from("brand_products")
      .select("id, brand_id, demo_paddle_id, name, image_url, image_urls, product_url")
      .not("demo_paddle_id", "is", null),
  ]);
  if (brandsRes.error) console.error("Failed to load tester brands:", brandsRes.error.message);
  if (paddlesRes.error) console.error("Failed to load tester paddles:", paddlesRes.error.message);
  if (productsRes.error) console.error("Failed to load tester products:", productsRes.error.message);

  const brands = (brandsRes.data ?? []) as Brand[];
  const visibleBrandIds = new Set(brands.map((brand) => brand.id));
  const products = (productsRes.data ?? []) as {
    id: string;
    brand_id: string;
    demo_paddle_id: string | null;
    name: string;
    image_url: string | null;
    image_urls: string[] | null;
    product_url: string | null;
  }[];
  const productByDemoPaddle = new Map<string, (typeof products)[number]>();
  for (const product of products) {
    if (product.demo_paddle_id && !productByDemoPaddle.has(product.demo_paddle_id)) {
      productByDemoPaddle.set(product.demo_paddle_id, product);
    }
  }

  const models = ((paddlesRes.data ?? []) as {
    id: string;
    brand_id: string;
    model_name: string;
  }[])
    .filter((paddle) => visibleBrandIds.has(paddle.brand_id))
    .map((paddle) => {
      const product = productByDemoPaddle.get(paddle.id);
      const imageUrl =
        product?.image_url ||
        (Array.isArray(product?.image_urls) ? product.image_urls.find(Boolean) ?? null : null);
      return {
        demo_paddle_id: paddle.id,
        product_id: product?.id ?? null,
        brand_id: paddle.brand_id,
        name: product?.name || paddle.model_name,
        image_url: imageUrl,
        product_url: product?.product_url ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return { brands, models };
}

export async function getOngoingTesterEvents(): Promise<OngoingTesterEvent[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select("id, title, start_date, end_date, city, country, region, status")
    .eq("status", "upcoming")
    .order("start_date", { ascending: true });
  if (error) {
    console.error("Failed to load ongoing events for testers:", error.message);
    return [];
  }
  const todayIso = getTodayIso();
  return ((data ?? []) as OngoingTesterEvent[]).filter((event) =>
    isTesterEventOngoing(event, todayIso),
  );
}
