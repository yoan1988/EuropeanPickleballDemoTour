"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireBrand } from "@/lib/brand-auth";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import {
  getBrandEmailContext,
  sendAdminInvoiceRequest,
  sendInvoiceRequestReceived,
} from "@/lib/email";
import type { BrandInvoice } from "@/lib/types";
import { generateInvoicePdfForRecord } from "@/lib/invoice-pdf";
import { getBrandReceivedLocationIds, getShippingLocations, resolveShippingLocation } from "@/lib/shipping";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateBilling() {
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/brand-portal/billing");
  revalidatePath("/brand-portal/how-it-works");
  revalidatePath("/admin/invoices");
  revalidatePath("/admin", "layout");
  revalidatePath("/brand-portal", "layout");
  revalidatePath("/admin/events");
  revalidatePath("/");
  revalidatePath("/brands");
}

async function notifyInvoiceRequest(brandId: string, titles: string[]) {
  try {
    const [ctx, settings] = await Promise.all([getBrandEmailContext(brandId), getSettings()]);
    const adminRecipient = settings.notificationEmail || settings.contactEmail;
    await Promise.allSettled([
      ctx.email
        ? sendInvoiceRequestReceived({
            to: ctx.email,
            brandName: ctx.name,
            locale: ctx.locale,
            invoiceTitles: titles,
          })
        : Promise.resolve({ sent: false }),
      adminRecipient
        ? sendAdminInvoiceRequest({ brandName: ctx.name, brandId, titles, recipient: adminRecipient })
        : Promise.resolve({ sent: false }),
    ]);
  } catch (error) {
    console.error("Invoice request email error:", error);
  }
}

export async function requestEventInvoices(): Promise<void> {
  const { brand } = await requireBrand();
  const admin = createAdminClient();
  const [requestsRes, invoicesRes] = await Promise.all([
    admin
      .from("brand_event_requests")
      .select("event_id")
      .eq("brand_id", brand.id),
    admin
      .from("brand_invoices")
      .select("event_id")
      .eq("brand_id", brand.id)
      .eq("invoice_type", "event")
      .not("event_id", "is", null),
  ]);
  if (requestsRes.error) {
    redirect("/brand-portal/billing?billing=error");
  }
  const existingEventIds = new Set(
    ((invoicesRes.data ?? []) as { event_id: string | null }[])
      .map((row) => row.event_id)
      .filter((id): id is string => Boolean(id)),
  );
  const eventIds = Array.from(
    new Set(
      ((requestsRes.data ?? []) as { event_id: string }[])
        .map((row) => row.event_id)
        .filter((id) => !existingEventIds.has(id)),
    ),
  );
  if (eventIds.length === 0) {
    redirect("/brand-portal/billing?billing=none");
  }
  const { data: events } = await admin
    .from("events")
    .select("id, title, price_cents, currency, region, country")
    .in("id", eventIds);
  const eventRows = (events ?? []) as {
    id: string;
    title: string;
    price_cents: number | null;
    currency: string | null;
    region: string;
    country: string;
  }[];
  const [locations, receivedLocationIds] = await Promise.all([
    getShippingLocations(true),
    getBrandReceivedLocationIds(brand.id),
  ]);
  const hasStockForAll = eventRows.every((event) => {
    const location = resolveShippingLocation(locations, event.region, event.country);
    return Boolean(location && receivedLocationIds.has(location.id));
  });
  if (eventRows.length !== eventIds.length || !hasStockForAll) {
    redirect("/brand-portal/billing?billing=stock");
  }
  const eventById = new Map(eventRows.map((row) => [row.id, row]));
  const rows = eventIds
    .map((eventId) => eventById.get(eventId))
    .filter((event): event is (typeof eventRows)[number] => Boolean(event))
    .filter((event) => typeof event.price_cents === "number" && event.price_cents > 0)
    .map((event) => ({
      brand_id: brand.id,
      invoice_type: "event",
      event_id: event.id,
      title: `${event.title} - event participation`,
      amount_cents: event.price_cents as number,
      status: "requested",
    }));
  if (rows.length === 0) {
    redirect("/brand-portal/billing?billing=error");
  }
  const { data: insertedInvoices, error } = await admin
    .from("brand_invoices")
    .insert(rows)
    .select("id");
  if (error || !insertedInvoices) {
    console.error("Failed to request invoices:", error?.message);
    redirect("/brand-portal/billing?billing=error");
  }
  for (const inserted of insertedInvoices as { id: string }[]) {
    await generateInvoicePdfForRecord(inserted.id, "system");
  }
  await notifyInvoiceRequest(brand.id, rows.map((row) => row.title));
  revalidateBilling();
  redirect("/brand-portal/billing?billing=requested");
}

export async function markInvoicePaid(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const invoiceId = value(formData, "invoice_id");
  if (!invoiceId) return;
  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("brand_invoices")
    .select("*")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) redirect("/admin/invoices?error=Invoice%20not%20found.");
  const invoiceRow = invoice as BrandInvoice;
  const now = new Date().toISOString();
  const { error } = await admin
    .from("brand_invoices")
    .update({
      status: "paid",
      document_type: "invoice",
      paid_at: invoiceRow.paid_at ?? now,
      updated_at: now,
    })
    .eq("id", invoiceRow.id);
  if (error) {
    redirect(`/admin/invoices?error=${encodeURIComponent(error.message)}`);
  }
  if (invoiceRow.event_id) {
    await admin
      .from("brand_event_requests")
      .update({ status: "paid", updated_at: now })
      .eq("brand_id", invoiceRow.brand_id)
      .eq("event_id", invoiceRow.event_id);
  }
  await generateInvoicePdfForRecord(invoiceRow.id, user.email ?? null);
  revalidateBilling();
  redirect("/admin/invoices?paid=1");
}
