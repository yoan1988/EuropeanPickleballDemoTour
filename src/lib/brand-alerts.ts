import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminDemoPaddles, getBrandProducts, getPendingSubmissions } from "@/lib/brand-portal";
import type { BrandSubmission } from "@/lib/types";

export interface BrandRejectedSubmissions {
  profile: BrandSubmission[];
  products: BrandSubmission[];
  offers: BrandSubmission[];
  athletes: BrandSubmission[];
}

export interface BrandAlertCounts {
  brandPage: number;
  paddles: number;
  offers: number;
  billing: number;
  rejected: BrandRejectedSubmissions;
}

function rejectionKey(submission: BrandSubmission): string {
  const payload = submission.payload ?? {};
  if (submission.type === "profile") return "profile";
  if (submission.type === "athletes") return "athletes";
  if (submission.type.startsWith("product_")) {
    const demoId = typeof payload.demo_paddle_id === "string" ? payload.demo_paddle_id : "";
    return `product:${demoId || submission.target_id || submission.id}`;
  }
  if (submission.type === "offer_create") return "offer_create";
  if (submission.type.startsWith("offer_")) {
    return `offer:${submission.target_id || submission.id}`;
  }
  return `${submission.type}:${submission.target_id ?? submission.id}`;
}

export async function getBrandRejectedSubmissions(
  brandId: string,
): Promise<BrandRejectedSubmissions> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_submissions")
    .select("*")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load brand submissions for alerts:", error.message);
    return { profile: [], products: [], offers: [], athletes: [] };
  }
  const latestByKey = new Map<string, BrandSubmission>();
  for (const row of (data ?? []) as BrandSubmission[]) {
    const key = rejectionKey(row);
    if (!latestByKey.has(key)) latestByKey.set(key, row);
  }
  const unresolved = Array.from(latestByKey.values()).filter(
    (submission) =>
      submission.status === "rejected" && !submission.type.endsWith("_delete"),
  );
  return {
    profile: unresolved.filter((submission) => submission.type === "profile"),
    products: unresolved.filter((submission) => submission.type.startsWith("product_")),
    offers: unresolved.filter((submission) => submission.type.startsWith("offer_")),
    athletes: unresolved.filter((submission) => submission.type === "athletes"),
  };
}

export function rejectedSubmissionLabel(submission: BrandSubmission): string {
  const payload = submission.payload ?? {};
  const text = (key: string) => {
    const value = payload[key];
    return typeof value === "string" && value.trim() ? value.trim() : "";
  };
  if (submission.type === "profile") return "Brand page update";
  if (submission.type === "athletes") return "Brand athletes update";
  if (submission.type === "product_create") {
    return `New paddle${text("name") ? ` — ${text("name")}` : text("demo_model") ? ` — ${text("demo_model")}` : ""}`;
  }
  if (submission.type === "product_update") {
    return `Paddle update${text("name") ? ` — ${text("name")}` : ""}`;
  }
  if (submission.type === "offer_create" || submission.type === "offer_update") {
    return `Offer${text("title") ? ` — ${text("title")}` : text("code") ? ` — ${text("code")}` : ""}`;
  }
  return submission.type.replaceAll("_", " ");
}

export async function getBrandPaddleMissingDescriptionCount(brandId: string): Promise<number> {
  const [paddles, products, pending] = await Promise.all([
    getAdminDemoPaddles(brandId),
    getBrandProducts(brandId),
    getPendingSubmissions(brandId),
  ]);
  const productDemoIds = new Set(
    products
      .map((product) => product.demo_paddle_id)
      .filter((id): id is string => Boolean(id)),
  );
  const pendingCreateDemoIds = new Set(
    pending
      .filter((submission) => submission.type === "product_create")
      .map((submission) => submission.payload?.demo_paddle_id)
      .filter((id): id is string => typeof id === "string" && id.length > 0),
  );
  return paddles.filter(
    (paddle) =>
      !paddle.revoked_at &&
      !productDemoIds.has(paddle.id) &&
      !pendingCreateDemoIds.has(paddle.id),
  ).length;
}

export async function getBrandBillingActionCounts(
  brandId: string,
): Promise<{ unpaidInvoices: number; selectedWithoutInvoice: number; total: number }> {
  const admin = createAdminClient();
  const [invoicesRes, requestsRes, eventsRes] = await Promise.all([
    admin.from("brand_invoices").select("status, event_id").eq("brand_id", brandId),
    admin.from("brand_event_requests").select("event_id, status").eq("brand_id", brandId).eq("status", "requested"),
    admin.from("events").select("id").eq("status", "upcoming"),
  ]);
  if (invoicesRes.error) console.error("Failed to load brand invoices for billing alerts:", invoicesRes.error.message);
  if (requestsRes.error) console.error("Failed to load brand requests for billing alerts:", requestsRes.error.message);
  if (eventsRes.error) console.error("Failed to load upcoming events for billing alerts:", eventsRes.error.message);
  const invoices = (invoicesRes.data ?? []) as { status: string; event_id: string | null }[];
  const unpaidInvoices = invoices.filter(
    (invoice) => invoice.status === "requested" || invoice.status === "sent",
  ).length;
  const invoicedEventIds = new Set(
    invoices
      .filter((invoice) => invoice.status !== "cancelled")
      .map((invoice) => invoice.event_id)
      .filter((id): id is string => Boolean(id)),
  );
  const upcomingIds = new Set(((eventsRes.data ?? []) as { id: string }[]).map((event) => event.id));
  const selectedWithoutInvoice = new Set(
    ((requestsRes.data ?? []) as { event_id: string | null }[])
      .map((row) => row.event_id)
      .filter(
        (id): id is string => Boolean(id) && upcomingIds.has(id as string) && !invoicedEventIds.has(id as string),
      ),
  ).size;
  return {
    unpaidInvoices,
    selectedWithoutInvoice,
    total: unpaidInvoices + selectedWithoutInvoice,
  };
}

export async function getBrandAlertCounts(brandId: string): Promise<BrandAlertCounts> {
  const [rejected, missingDescriptions, billing] = await Promise.all([
    getBrandRejectedSubmissions(brandId),
    getBrandPaddleMissingDescriptionCount(brandId),
    getBrandBillingActionCounts(brandId),
  ]);
  return {
    brandPage: rejected.profile.length + rejected.athletes.length,
    paddles: missingDescriptions + rejected.products.length,
    offers: rejected.offers.length,
    billing: billing.total,
    rejected,
  };
}
