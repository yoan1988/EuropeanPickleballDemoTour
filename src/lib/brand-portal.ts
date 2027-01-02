import { unstable_cache } from "next/cache";
import { randomBytes } from "crypto";
import { createAdminClient } from "./supabase/admin";
import { getContentTranslations, localizeRecords } from "./i18n";
import { attachAutoEventCollections } from "@/lib/event-collections";
import { normalizeAthletes } from "./athletes";
import { getProductRatingSummaries, normalizePlayStyle, ratingSummaryFor } from "./paddles";
import { getShippingLocations, resolveCountryHub } from "@/lib/shipping";
import { getBrandStockSummary } from "@/lib/stock-ledger";
import type {
  Brand,
  BrandOffer,
  BrandProduct,
  BrandSubmission,
  DemoPaddle,
  ProductFormOption,
  CatalogProduct,
  CatalogOffer,
  BrandEventRequest,
  BrandInvoice,
  EventRow,
  EventWithBrands,
  Tester,
  TesterEventOption,
  ShippingLocation,
} from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.pickleballdemotour.com";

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
      const { data: conflict } = await admin
        .from("brand_users")
        .select("id")
        .eq("email", normalized)
        .neq("id", existing.id)
        .maybeSingle();
      if (conflict) {
        return { error: "This email is already used by another brand portal account." };
      }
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
      .select("type, payload")
      .eq("brand_id", brandId)
      .in("type", ["product_create", "product_delete"])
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
  return paddles.filter((item) => !item.used && !item.revoked_at);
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
    .select("*, brands(name)")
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
  const products = ((data ?? []) as {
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
  return products;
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

async function loadPublicCatalogProducts(locale = "en"): Promise<CatalogProduct[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brand_products")
    .select(
      "id, brand_id, name, description, specs, technologies, features, image_url, image_urls, specifications, product_url, play_style, brands(name, website_url, visible)",
    )
    .order("name", { ascending: true });
  if (error) {
    console.error("Failed to load paddle catalog:", error.message);
    return [];
  }
  const products = ((data ?? []) as {
    id: string;
    brand_id: string;
    name: string;
    description: string | null;
    specs: string | null;
    technologies: string | null;
    features: string | null;
    image_url: string | null;
    image_urls: string[] | null;
    specifications: Record<string, string> | null;
    product_url: string | null;
    play_style: string | null;
    brands:
      | {
          name: string;
          website_url: string | null;
          visible: boolean;
        }
      | {
          name: string;
          website_url: string | null;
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
        image_urls:
          Array.isArray(row.image_urls) && row.image_urls.length > 0
            ? row.image_urls.filter((url): url is string => typeof url === "string")
            : row.image_url
              ? [row.image_url]
              : [],
        specifications: row.specifications ?? {},
        product_url: row.product_url,
        play_style: normalizePlayStyle(row.play_style),
        brand_name: brand.name,
        brand_website: brand.website_url,
      },
    ];
  });
  const ratingSummaries = await getProductRatingSummaries(products.map((product) => product.id));
  const productsWithRatings = products.map((product) => ({
    ...product,
    ratings: ratingSummaryFor(ratingSummaries, product.id),
  }));
  if (locale === "en") return productsWithRatings;
  const lookup = await getContentTranslations(locale);
  return localizeRecords(lookup, "product", productsWithRatings, ["description", "features"]);
}

export async function getAdminTesters(): Promise<Tester[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("testers")
    .select(
      "*, events(title, start_date, city, country, status)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as (Tester & {
    events?: TesterEventOption | TesterEventOption[] | null;
  })[]).map((row) => ({
    ...row,
    events: Array.isArray(row.events) ? (row.events[0] ?? null) : row.events,
  }));
}

export async function getEventOptions(): Promise<TesterEventOption[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select("id, title, start_date, city, country, region, status")
    .order("start_date", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as TesterEventOption[];
}

export const getPublicCatalogProducts = unstable_cache(loadPublicCatalogProducts, ["public-catalog-products"], {
  tags: ["public", "brands", "products"],
  revalidate: 3600,
});

async function loadPublicCatalogOffers(locale = "en"): Promise<CatalogOffer[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brand_offers")
    .select("id, brand_id, title, code, code_type, description, expires_at, active")
    .eq("active", true)
    .in("code_type", ["discount", "perk"])
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load catalog offers:", error.message);
    return [];
  }
  const offers = (data ?? []) as (CatalogOffer & { active: boolean })[];
  const { data: visibleBrands } = await supabase
    .from("brands")
    .select("id")
    .eq("visible", true);
  const visible = new Set(
    ((visibleBrands ?? []) as { id: string }[]).map((row) => row.id),
  );
  const today = new Date().toISOString().slice(0, 10);
  const catalog = offers
    .filter(
      (offer) =>
        visible.has(offer.brand_id) &&
        (!offer.expires_at || offer.expires_at >= today),
    )
    .map(({ id, brand_id, title, code, description, expires_at }) => ({
      id,
      brand_id,
      title,
      code,
      description,
      expires_at,
    }));
  if (locale === "en") return catalog;
  const lookup = await getContentTranslations(locale);
  return localizeRecords(lookup, "offer", catalog, ["title", "description"]);
}

export const getPublicCatalogOffers = unstable_cache(loadPublicCatalogOffers, ["public-catalog-offers"], {
  tags: ["public", "brands", "offers"],
  revalidate: 3600,
});

const BRAND_EVENT_COLUMNS =
  "id, title, city, country, venue, region, start_date, end_date, category, description, image_url, external_url, status, sort_order, estimated_players, price_cents, pricing_track, currency, created_at, updated_at";

async function decorateBrandEvents(rows: EventRow[], brandId: string): Promise<EventWithBrands[]> {
  if (rows.length === 0) return [];
  const [locations, stockSummary] = await Promise.all([
    getShippingLocations(true),
    getBrandStockSummary(brandId),
  ]);
  const withCollections = await attachAutoEventCollections(rows);
  return withCollections.map((event) => {
    const location = resolveCountryHub(locations, event.country);
    const shippingCoverage = location
      ? `Send demo paddles to the ${event.country} receiving hub to participate in events in ${event.country}.`
      : `No active receiving hub is configured for ${event.country} yet.`;
    return {
      ...event,
      shipping_location: location,
      shipping_coverage: shippingCoverage,
      stock_received: Boolean(
        location &&
          (stockSummary.find((item) => item.locationId === location.id && item.available > 0)?.available ?? 0) > 0,
      ),
    };
  }) as EventWithBrands[];
}

export interface BrandShippingDestination {
  location: ShippingLocation;
  country: string;
  countryCode: string;
  managerEmail: string | null;
  models: { name: string; received: number; available: number }[];
  receivedTotal: number;
  availableTotal: number;
}

export async function getBrandShippingDestinations(brandId: string): Promise<BrandShippingDestination[]> {
  const admin = createAdminClient();
  const [locations, summary, paddlesRes, staffRes] = await Promise.all([
    getShippingLocations(true),
    getBrandStockSummary(brandId),
    admin.from("demo_paddles").select("id, model_name").eq("brand_id", brandId),
    admin.from("staff_users").select("id, email"),
  ]);
  const paddleNames = new Map(
    ((paddlesRes.data ?? []) as { id: string; model_name: string }[]).map((row) => [row.id, row.model_name]),
  );
  const staffEmails = new Map(
    ((staffRes.data ?? []) as { id: string; email: string }[]).map((row) => [row.id, row.email]),
  );
  return locations
    .filter((location) => location.country_code)
    .sort((a, b) => (a.country_code ?? "").localeCompare(b.country_code ?? ""))
    .map((location) => {
      const rows = summary
        .filter((item) => item.locationId === location.id && (item.received > 0 || item.available > 0))
        .map((item) => ({
          name: item.demoPaddleId ? paddleNames.get(item.demoPaddleId) ?? "Demo paddle" : "Demo paddle",
          received: Math.max(0, item.received),
          available: Math.max(0, item.available),
        }))
        .filter((item) => item.received > 0 || item.available > 0);
      return {
        location,
        country: location.applies_to_country ?? location.address_country,
        countryCode: location.country_code as string,
        managerEmail: location.manager_staff_id ? staffEmails.get(location.manager_staff_id) ?? null : null,
        models: rows,
        receivedTotal: rows.reduce((sum, item) => sum + item.received, 0),
        availableTotal: rows.reduce((sum, item) => sum + item.available, 0),
      };
    });
}

export async function getBrandSchedule(
  brandId: string,
  options?: { scope?: "all" | "mine" },
): Promise<{
  events: EventWithBrands[];
  requests: BrandEventRequest[];
}> {
  const admin = createAdminClient();
  const scope = options?.scope;

  if (scope === "mine") {
    const [paidRequestsRes, paidInvoicesRes] = await Promise.all([
      admin
        .from("brand_event_requests")
        .select("*")
        .eq("brand_id", brandId)
        .eq("status", "paid")
        .order("created_at", { ascending: false }),
      admin
        .from("brand_invoices")
        .select("event_id")
        .eq("brand_id", brandId)
        .eq("status", "paid")
        .not("event_id", "is", null),
    ]);
    if (paidRequestsRes.error) throw new Error(paidRequestsRes.error.message);
    if (paidInvoicesRes.error) throw new Error(paidInvoicesRes.error.message);
    const paidInvoiceEventIds = new Set(
      ((paidInvoicesRes.data ?? []) as { event_id: string | null }[])
        .map((row) => row.event_id)
        .filter((eventId): eventId is string => Boolean(eventId)),
    );
    const paidRequests = ((paidRequestsRes.data ?? []) as BrandEventRequest[]).filter(
      (request) => paidInvoiceEventIds.has(request.event_id),
    );
    if (paidRequests.length === 0) return { events: [], requests: [] };
    const eventIds = Array.from(new Set(paidRequests.map((request) => request.event_id)));
    const { data, error } = await admin
      .from("events")
      .select(BRAND_EVENT_COLUMNS)
      .in("id", eventIds)
      .order("start_date", { ascending: true });
    if (error) throw new Error(error.message);
    const events = await decorateBrandEvents((data ?? []) as EventRow[], brandId);
    return { events, requests: paidRequests };
  }

  let eventsQuery = admin
    .from("events")
    .select(BRAND_EVENT_COLUMNS)
    .order("start_date", { ascending: true });
  if (!scope) eventsQuery = eventsQuery.eq("status", "upcoming");
  const [eventsRes, requestsRes] = await Promise.all([
    eventsQuery,
    admin
      .from("brand_event_requests")
      .select("*")
      .eq("brand_id", brandId)
      .order("created_at", { ascending: false }),
  ]);
  if (eventsRes.error) throw new Error(eventsRes.error.message);
  if (requestsRes.error) throw new Error(requestsRes.error.message);
  const events = await decorateBrandEvents((eventsRes.data ?? []) as EventRow[], brandId);
  return {
    events,
    requests: (requestsRes.data ?? []) as BrandEventRequest[],
  };
}

export async function getBrandEventDetail(
  brandId: string,
  eventId: string,
): Promise<{
  event: EventWithBrands;
  request: BrandEventRequest | null;
  paidInvoice: BrandInvoice | null;
} | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select(BRAND_EVENT_COLUMNS)
    .eq("id", eventId)
    .maybeSingle();
  if (error || !data) return null;
  const [event] = await decorateBrandEvents([data as EventRow], brandId);
  if (!event) return null;
  const [requestRes, paidInvoiceRes] = await Promise.all([
    admin
      .from("brand_event_requests")
      .select("*")
      .eq("brand_id", brandId)
      .eq("event_id", eventId)
      .maybeSingle(),
    admin
      .from("brand_invoices")
      .select("*")
      .eq("brand_id", brandId)
      .eq("event_id", eventId)
      .eq("status", "paid")
      .order("paid_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (requestRes.error) console.error("Failed to load brand event request:", requestRes.error.message);
  if (paidInvoiceRes.error) console.error("Failed to load paid brand invoice:", paidInvoiceRes.error.message);
  return {
    event,
    request: (requestRes.data as BrandEventRequest | null) ?? null,
    paidInvoice: (paidInvoiceRes.data as BrandInvoice | null) ?? null,
  };
}

export async function getAdminEventRequests(): Promise<BrandEventRequest[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_event_requests")
    .select(
      "*, brands(name, contact_email), events(title, city, country, start_date, price_cents, currency)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandEventRequest[];
}

export async function getBrandInvoices(brandId: string): Promise<BrandInvoice[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_invoices")
    .select("*")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandInvoice[];
}

export async function getAllInvoices(): Promise<BrandInvoice[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_invoices")
    .select(
      "*, brands(name, contact_email), events(title, city, country, start_date)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as BrandInvoice[];
}

export const getPublicUpcomingEventsByBrand = unstable_cache(loadPublicUpcomingEventsByBrand, ["public-upcoming-events-by-brand"], {
  tags: ["public", "brands", "events"],
  revalidate: 3600,
});

export async function getPublicBrandBySlug(slug: string, locale = "en") {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brands")
    .select(
      "id, slug, name, description, website_url, logo_url, visible, sort_order, athletes, updated_at",
    )
    .eq("visible", true)
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  let brand = { ...(data as Brand), athletes: normalizeAthletes((data as { athletes?: unknown }).athletes) };
  if (locale !== "en") {
    const lookup = await getContentTranslations(locale);
    brand = localizeRecords(lookup, "brand", [brand], ["description"])[0];
  }
  const [products, offers] = await Promise.all([
    getPublicCatalogProducts(locale),
    getPublicCatalogOffers(locale),
  ]);
  const admin = createAdminClient();
  const [requestsRes, invoicesRes] = await Promise.all([
    admin
      .from("brand_event_requests")
      .select("event_id")
      .eq("brand_id", brand.id)
      .eq("status", "paid"),
    admin
      .from("brand_invoices")
      .select("event_id")
      .eq("brand_id", brand.id)
      .eq("status", "paid")
      .not("event_id", "is", null),
  ]);
  if (requestsRes.error) {
    console.error("Failed to load paid brand events:", requestsRes.error.message);
  }
  if (invoicesRes.error) {
    console.error("Failed to load paid brand invoices:", invoicesRes.error.message);
  }
  const paidEventIds = Array.from(
    new Set([
      ...((requestsRes.data ?? []) as { event_id: string | null }[])
        .map((row) => row.event_id)
        .filter((id): id is string => Boolean(id)),
      ...((invoicesRes.data ?? []) as { event_id: string | null }[])
        .map((row) => row.event_id)
        .filter((id): id is string => Boolean(id)),
    ]),
  );
  let upcomingEvents: EventRow[] = [];
  if (paidEventIds.length > 0) {
    const { data: eventRows, error: eventsError } = await admin
      .from("events")
      .select("id, title, city, country, venue, region, start_date, end_date, category, description, image_url, external_url, status, sort_order, estimated_players, price_cents, pricing_track, currency, created_at, updated_at")
      .in("id", paidEventIds)
      .eq("status", "upcoming")
      .order("start_date", { ascending: true })
      .order("sort_order", { ascending: true });
    if (eventsError) {
      console.error("Failed to load upcoming brand events:", eventsError.message);
    } else {
      upcomingEvents = (eventRows ?? []) as EventRow[];
    }
  }
  if (locale !== "en" && upcomingEvents.length > 0) {
    const lookup = await getContentTranslations(locale);
    upcomingEvents = localizeRecords(lookup, "event", upcomingEvents, [
      "title",
      "venue",
      "description",
      "country",
    ]) as EventRow[];
  }
  const events: EventWithBrands[] = upcomingEvents.map((event) => ({
    ...event,
    brands: [],
    demoProducts: [],
  }));
  return {
    brand,
    products: products.filter((product) => product.brand_id === brand.id),
    offers: offers.filter((offer) => offer.brand_id === brand.id),
    events,
  };
}

async function loadPublicUpcomingEventsByBrand(
  locale = "en",
): Promise<Record<string, EventWithBrands[]>> {
  const admin = createAdminClient();
  const [requestsRes, invoicesRes, eventsRes] = await Promise.all([
    admin
      .from("brand_event_requests")
      .select("brand_id, event_id")
      .eq("status", "paid"),
    admin
      .from("brand_invoices")
      .select("brand_id, event_id")
      .eq("status", "paid")
      .not("event_id", "is", null),
    admin
      .from("events")
      .select("id, title, city, country, venue, region, start_date, end_date, category, description, image_url, external_url, status, sort_order, estimated_players, price_cents, pricing_track, currency, created_at, updated_at")
      .eq("status", "upcoming")
      .order("start_date", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);
  if (requestsRes.error) {
    console.error("Failed to load paid brand event requests:", requestsRes.error.message);
  }
  if (invoicesRes.error) {
    console.error("Failed to load paid brand event invoices:", invoicesRes.error.message);
  }
  if (eventsRes.error) {
    console.error("Failed to load upcoming public events:", eventsRes.error.message);
    return {};
  }
  const brandIdsByEvent = new Map<string, Set<string>>();
  const addLink = (brandId: string | null, eventId: string | null) => {
    if (!brandId || !eventId) return;
    if (!brandIdsByEvent.has(eventId)) brandIdsByEvent.set(eventId, new Set());
    brandIdsByEvent.get(eventId)!.add(brandId);
  };
  for (const row of (requestsRes.data ?? []) as { brand_id: string; event_id: string | null }[]) {
    addLink(row.brand_id, row.event_id);
  }
  for (const row of (invoicesRes.data ?? []) as { brand_id: string; event_id: string | null }[]) {
    addLink(row.brand_id, row.event_id);
  }
  if (brandIdsByEvent.size === 0) return {};

  let eventRows = (eventsRes.data ?? []) as EventRow[];
  if (locale !== "en" && eventRows.length > 0) {
    const lookup = await getContentTranslations(locale);
    eventRows = localizeRecords(lookup, "event", eventRows, [
      "title",
      "venue",
      "description",
      "country",
    ]) as EventRow[];
  }
  const byBrand: Record<string, EventWithBrands[]> = {};
  for (const event of eventRows) {
    const brandIds = brandIdsByEvent.get(event.id);
    if (!brandIds) continue;
    const card: EventWithBrands = { ...event, brands: [], demoProducts: [] };
    for (const brandId of brandIds) {
      (byBrand[brandId] ??= []).push(card);
    }
  }
  return byBrand;
}

export interface BrandSubmissionHistoryItem {
  id: string;
  brand_id: string;
  type: string;
  status: string;
  payload: Record<string, unknown>;
  created_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  brand_name?: string;
}

export async function getBrandSubmissionHistory(
  brandId: string,
  limit = 20,
): Promise<BrandSubmissionHistoryItem[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_submissions")
    .select("id, brand_id, type, status, payload, created_at, reviewed_at, rejection_reason:admin_note")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Failed to load brand submission history:", error.message);
    return [];
  }
  return (data ?? []) as BrandSubmissionHistoryItem[];
}

export async function getAllSubmissionHistory(
  limit = 60,
): Promise<BrandSubmissionHistoryItem[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_submissions")
    .select("id, brand_id, type, status, payload, created_at, reviewed_at, rejection_reason:admin_note, brands(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Failed to load submission history:", error.message);
    return [];
  }
  return ((data ?? []) as (BrandSubmissionHistoryItem & { brands?: { name?: string } | null })[]).map(
    (row) => ({ ...row, brand_name: row.brands?.name ?? "" }),
  );
}
