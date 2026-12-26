import { createAdminClient } from "@/lib/supabase/admin";

export type BrandPaymentStatus = "requested" | "invoiced" | "paid";

export interface EventBrandPayment {
  eventId: string;
  brandId: string;
  brandName: string;
  status: BrandPaymentStatus;
  invoiceNumber: string | null;
  invoiceStatus: string | null;
  amountCents: number | null;
  paidAt: string | null;
}

export async function getEventBrandPayments(
  eventIds?: string[],
): Promise<Map<string, EventBrandPayment[]>> {
  const admin = createAdminClient();
  let requestsQuery = admin
    .from("brand_event_requests")
    .select("id, event_id, brand_id, status, updated_at, brands(name)")
    .order("updated_at", { ascending: false });
  let invoicesQuery = admin
    .from("brand_invoices")
    .select("id, event_id, brand_id, status, quote_number, invoice_number, amount_cents, paid_at, brands(name)")
    .not("event_id", "is", null)
    .order("created_at", { ascending: false });
  if (eventIds) {
    if (eventIds.length === 0) return new Map();
    requestsQuery = requestsQuery.in("event_id", eventIds);
    invoicesQuery = invoicesQuery.in("event_id", eventIds);
  }
  const [requestsRes, invoicesRes] = await Promise.all([requestsQuery, invoicesQuery]);
  if (requestsRes.error) console.error("Failed to load brand event requests:", requestsRes.error.message);
  if (invoicesRes.error) console.error("Failed to load brand event invoices:", invoicesRes.error.message);

  const brandName = (value: unknown): string => {
    const row = Array.isArray(value) ? value[0] : value;
    return (row as { name?: string } | null)?.name ?? "Brand";
  };
  const map = new Map<string, Map<string, EventBrandPayment>>();
  const innerHasPaid = (target: Map<string, Map<string, EventBrandPayment>>, eventId: string, brandId: string) =>
    target.get(eventId)?.get(brandId)?.status === "paid";
  const upsert = (eventId: string, brandId: string, row: Partial<EventBrandPayment> & { brandName: string }) => {
    if (!map.has(eventId)) map.set(eventId, new Map());
    const inner = map.get(eventId)!;
    const existing = inner.get(brandId);
    inner.set(brandId, {
      eventId,
      brandId,
      brandName: existing?.brandName ?? row.brandName,
      status: existing?.status ?? "requested",
      invoiceNumber: row.invoiceNumber ?? existing?.invoiceNumber ?? null,
      invoiceStatus: row.invoiceStatus ?? existing?.invoiceStatus ?? null,
      amountCents: row.amountCents ?? existing?.amountCents ?? null,
      paidAt: row.paidAt ?? existing?.paidAt ?? null,
      ...(row.status ? { status: row.status } : {}),
    });
  };

  for (const row of (invoicesRes.data ?? []) as {
    event_id: string | null;
    brand_id: string;
    status: string;
    quote_number: string | null;
    invoice_number: string | null;
    amount_cents: number;
    paid_at: string | null;
    brands?: unknown;
  }[]) {
    if (!row.event_id || row.status === "cancelled") continue;
    const status: BrandPaymentStatus = row.status === "paid" ? "paid" : "invoiced";
    upsert(row.event_id, row.brand_id, {
      brandName: brandName(row.brands),
      status,
      invoiceNumber: row.invoice_number ?? row.quote_number,
      invoiceStatus: row.status,
      amountCents: row.amount_cents,
      paidAt: row.paid_at,
    });
  }
  for (const row of (requestsRes.data ?? []) as {
    event_id: string;
    brand_id: string;
    status: string;
    brands?: unknown;
  }[]) {
    if (row.status === "cancelled") continue;
    const status: BrandPaymentStatus = row.status === "paid" ? "paid" : row.status === "invoiced" ? "invoiced" : "requested";
    if (innerHasPaid(map, row.event_id, row.brand_id)) continue;
    upsert(row.event_id, row.brand_id, { brandName: brandName(row.brands), status });
  }
  return new Map(
    Array.from(map.entries()).map(([eventId, inner]) => [
      eventId,
      Array.from(inner.values()).sort((a, b) => a.brandName.localeCompare(b.brandName)),
    ]),
  );
}

export function brandPaymentLabel(status: BrandPaymentStatus): string {
  if (status === "paid") return "Paid";
  if (status === "invoiced") return "Invoice sent";
  return "Awaiting payment";
}

export function brandPaymentStyle(status: BrandPaymentStatus): string {
  if (status === "paid") return "bg-emerald-100 text-emerald-700";
  if (status === "invoiced") return "bg-blue-100 text-blue-800";
  return "bg-amber-100 text-amber-800";
}
