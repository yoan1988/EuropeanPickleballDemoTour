import { randomBytes } from "crypto";
import { createAdminClient, createPublicClient } from "./supabase/admin";
import type {
  Brand,
  BrandOffer,
  BrandProduct,
  BrandSubmission,
  DemoPaddle,
  ProductFormOption,
  CatalogProduct,
} from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://european-pickleball-demo-tour.vercel.app";

export function slugifyBrand(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "brand";
}

export async function generateUniqueBrandSlug(
  name: string,
  excludeId?: string,
): Promise<string> {
  const admin = createAdminClient();
  const base = slugifyBrand(name);
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const { data } = await admin
      .from("brands")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!data || (excludeId && (data as { id: string }).id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${suffix++}`;
  }
}

export function generateTempPassword(): string {
  return `Brd!${randomBytes(12).toString("base64url")}`;
}

export async function getBrandPortalAccount(brandId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_users")
    .select("id, user_id, email")
    .eq("brand_id", brandId)
    .limit(1)
    .maybeSingle();
  return data as { id: string; user_id: string; email: string } | null;
}

export async function ensureBrandPortalAccount({
  brandId,
  brandName,
  email,
}: {
  brandId: string;
  brandName: string;
  email: string;
}): Promise<
  | {
      error: string;
    }
  | {
      email: string;
      password?: string;
      link: string;
      emailSent: boolean;
      created: boolean;
    }
> {
  const normalized = email.trim().toLowerCase();
  const admin = createAdminClient();
  const existing = await getBrandPortalAccount(brandId);
  let password: string | undefined;
  let created = false;
  let userId = "";

  if (existing) {
    userId = existing.user_id;
    if (existing.email.toLowerCase() !== normalized) {
      password = generateTempPassword();
      const { error } = await admin.auth.admin.updateUserById(userId, {
        email: normalized,
        email_confirm: true,
        password,
        app_metadata: { role: "brand", brand_id: brandId },
      });
      if (error) {
        return {
          error: `Could not update the brand portal account: ${error.message}`,
        };
      }
      const { error: mapError } = await admin
        .from("brand_users")
        .update({ email: normalized })
        .eq("id", existing.id);
      if (mapError) {
        return { error: "Could not update the brand portal access mapping." };
      }
      created = true;
    }
  } else {
    const { data: conflict } = await admin
      .from("brand_users")
      .select("id")
      .eq("email", normalized)
      .maybeSingle();
    if (conflict) {
      return {
        error: "This email is already used by another brand portal account.",
      };
    }
    password = generateTempPassword();
    const { data: createdUser, error } = await admin.auth.admin.createUser({
      email: normalized,
      password,
      email_confirm: true,
      app_metadata: { role: "brand", brand_id: brandId },
      user_metadata: { brand_name: brandName },
    });
    if (error || !createdUser.user) {
      return {
        error: `Could not create the brand portal account: ${error?.message ?? "unknown error"}`,
      };
    }
    userId = createdUser.user.id;
    const { error: mapError } = await admin.from("brand_users").insert({
      brand_id: brandId,
      user_id: userId,
      email: normalized,
    });
    if (mapError) {
      await admin.auth.admin.deleteUser(userId).catch(() => undefined);
      return { error: "Could not save the brand portal access mapping." };
    }
    created = true;
  }

  return {
    email: normalized,
    password,
    link: `${SITE_URL}/brand-portal/login`,
    emailSent: false,
    created,
  };
}

export async function getAdminDemoPaddles(brandId: string): Promise<DemoPaddle[]> {
  const admin = createAdminClient();
  const [paddlesRes, liveProductsRes, pendingRes] = await Promise.all([
    admin
      .from("demo_paddles")
      .select("*")
      .eq("brand_id", brandId)
      .order("model_name", { ascending: true }),
    admin
      .from("brand_products")
      .select("demo_paddle_id")
      .eq("brand_id", brandId)
      .not("demo_paddle_id", "is", null),
    admin
      .from("brand_submissions")
      .select("payload")
      .eq("brand_id", brandId)
      .eq("type", "product_create")
      .eq("status", "pending"),
  ]);
  if (paddlesRes.error) throw new Error(paddlesRes.error.message);
  const used = new Set<string>();
  for (const row of (liveProductsRes.data ?? []) as { demo_paddle_id: string | null }[]) {
    if (row.demo_paddle_id) used.add(row.demo_paddle_id);
  }
  for (const row of (pendingRes.data ?? []) as { payload: Record<string, unknown> }[]) {
    const id = row.payload?.demo_paddle_id;
    if (typeof id === "string") used.add(id);
  }
  return ((paddlesRes.data ?? []) as DemoPaddle[]).map((item) => ({
    ...item,
    used: used.has(item.id),
  }));
}

export async function getAvailableDemoPaddles(brandId: string) {
  const paddles = await getAdminDemoPaddles(brandId);
  return paddles.filter((item) => !item.used);
}

export async function getPublicBrandBySlug(slug: string): Promise<Brand | null> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("brands")
    .select(
      "id, name, slug, description, gallery_urls, website_url, logo_url, visible",
    )
    .eq("slug", slug)
    .eq("visible", true)
    .maybeSingle();
  if (error) {
    console.error("Failed to load brand:", error.message);
    return null;
  }
  return (data as Brand) ?? null;
}

export async function getPublicBrandProducts(brandId: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("brand_products")
    .select("*")
    .eq("brand_id", brandId)
    .order("name", { ascending: true });
  if (error) {
    console.error("Failed to load brand products:", error.message);
    return [] as BrandProduct[];
  }
  return (data ?? []) as BrandProduct[];
}

export async function getPublicBrandOffers(brandId: string) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("brand_offers")
    .select("*")
    .eq("brand_id", brandId)
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load brand offers:", error.message);
    return [] as BrandOffer[];
  }
  const today = new Date().toISOString().slice(0, 10);
  return ((data ?? []) as BrandOffer[]).filter(
    (offer) => !offer.expires_at || offer.expires_at >= today,
  );
}

export async function getBrandProducts(brandId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_products")
    .select("*")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandProduct[];
}

export async function getBrandProduct(id: string, brandId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_products")
    .select("*")
    .eq("id", id)
    .eq("brand_id", brandId)
    .maybeSingle();
  return (data as BrandProduct | null) ?? null;
}

export async function getBrandOffers(brandId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_offers")
    .select("*")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandOffer[];
}

export async function getBrandOffer(id: string, brandId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_offers")
    .select("*")
    .eq("id", id)
    .eq("brand_id", brandId)
    .maybeSingle();
  return (data as BrandOffer | null) ?? null;
}

export async function getPendingSubmissions(brandId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_submissions")
    .select("*")
    .eq("brand_id", brandId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandSubmission[];
}

export async function getAllPendingSubmissions() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_submissions")
    .select("*, brands(name, slug)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandSubmission[];
}

export async function getAdminApprovedProducts(): Promise<ProductFormOption[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_products")
    .select("id, brand_id, name, brands(name)")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as {
    id: string;
    brand_id: string;
    name: string;
    brands: { name: string } | { name: string }[] | null;
  }[]).map((row) => {
    const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
    return {
      id: row.id,
      brand_id: row.brand_id,
      name: row.name,
      brand_name: brand?.name ?? "Brand",
    };
  });
}

export async function getBrandPortalBrand(brandId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brands")
    .select("*")
    .eq("id", brandId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Brand | null) ?? null;
}

export function payloadString(payload: Record<string, unknown>, key: string) {
  const value = payload?.[key];
  return typeof value === "string" ? value : "";
}

export function payloadStringArray(payload: Record<string, unknown>, key: string) {
  const value = payload?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export async function getPublicCatalogProducts(): Promise<CatalogProduct[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("brand_products")
    .select(
      "id, brand_id, name, description, specs, technologies, features, image_url, product_url, brands(name, slug, website_url, logo_url, visible)",
    )
    .order("name", { ascending: true });
  if (error) {
    console.error("Failed to load paddle catalog:", error.message);
    return [];
  }
  return ((data ?? []) as {
    id: string;
    brand_id: string;
    name: string;
    description: string | null;
    specs: string | null;
    technologies: string | null;
    features: string | null;
    image_url: string | null;
    product_url: string | null;
    brands:
      | {
          name: string;
          slug: string | null;
          website_url: string | null;
          logo_url: string | null;
          visible: boolean;
        }
      | {
          name: string;
          slug: string | null;
          website_url: string | null;
          logo_url: string | null;
          visible: boolean;
        }[]
      | null;
  }[]).flatMap((row) => {
    const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
    if (!brand || !brand.visible) return [];
    return [
      {
        id: row.id,
        brand_id: row.brand_id,
        name: row.name,
        description: row.description,
        specs: row.specs,
        technologies: row.technologies,
        features: row.features,
        image_url: row.image_url,
        product_url: row.product_url,
        brand_name: brand.name,
        brand_slug: brand.slug,
        brand_website: brand.website_url,
        brand_logo: brand.logo_url,
      },
    ];
  });
}

export async function getAdminTesters(): Promise<
  import("./types").Tester[]
> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("testers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as import("./types").Tester[];
}
