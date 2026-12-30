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
  sendPaymentConfirmed,
} from "@/lib/email";
import type { BrandInvoice } from "@/lib/types";
import { generateInvoicePdfForRecord } from "@/lib/invoice-pdf";
import { getBrandReceivedLocationIds, getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import { getBrandAvailableStockAtLocation, getEventAllocatedStock } from "@/lib/stock-ledger";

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
  if (brand.portal_stage !== "live") {
    redirect("/brand-portal/billing?billing=prelaunch");
  }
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
    .select("id, title, price_cents, currency, region, country, status")
    .in("id", eventIds)
    .eq("status", "upcoming");
  const eventRows = (events ?? []) as {
    id: string;
    title: string;
    price_cents: number | null;
    currency: string | null;
    region: string;
    country: string;
    status: string;
  }[];
  const [locations, receivedLocationIds, eventAllocations] = await Promise.all([
    getShippingLocations(true),
    getBrandReceivedLocationIds(brand.id),
    getEventAllocatedStock(eventIds),
  ]);
  const stockChecks = await Promise.all(
    eventRows.map(async (event) => {
      const location = resolveShippingLocation(locations, event.region, event.country);
      if (!location) return false;
      const allocatedForEvent = Array.from(eventAllocations.get(event.id)?.values() ?? []).some((qty) => qty < 0);
      if (allocatedForEvent) return true;
      const available = await getBrandAvailableStockAtLocation(brand.id, location.id);
      return available > 0 || receivedLocationIds.has(location.id);
    }),
  );
  const hasStockForAll = stockChecks.every(Boolean);
  if (eventRows.length !== eventIds.length || !hasStockForAll) {
    redirect("/brand-portal/billing?billing=stock");
  }
  const eventById = new Map(eventRows.map((row) => [row.id, row]));
  if (
    eventRows.length !== eventIds.length ||
    eventRows.some((event) => typeof event.price_cents !== "number" || event.price_cents <= 0)
  ) {
    redirect("/brand-portal/billing?billing=error");
  }
  const rows = eventIds
    .map((eventId) => eventById.get(eventId))
    .filter((event): event is (typeof eventRows)[number] => Boolean(event))
    .map((event) => ({
      brand_id: brand.id,
      invoice_type: "event",
      event_id: event.id,
      title: `${event.title} - event participation`,
      amount_cents: event.price_cents as number,
      status: "requested",
      issue_date: new Date().toISOString().slice(0, 10),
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
  if (invoiceRow.status !== "requested" && invoiceRow.status !== "sent") {
    redirect("/admin/invoices?error=Only%20requested%20or%20sent%20invoices%20can%20be%20marked%20paid.");
  }
  if (invoiceRow.event_id) {
    const { data: event } = await admin
      .from("events")
      .select("status, financial_status")
      .eq("id", invoiceRow.event_id)
      .maybeSingle();
    const eventRow = event as { status: string; financial_status: string | null } | null;
    if (!eventRow || eventRow.status === "cancelled") {
      redirect("/admin/invoices?error=This%20event%20is%20cancelled%20or%20missing.%20The%20invoice%20cannot%20be%20paid.");
    }
  }
  const now = new Date().toISOString();
  const { data: updatedRows, error } = await admin
    .from("brand_invoices")
    .update({
      status: "paid",
      document_type: "invoice",
      paid_at: invoiceRow.paid_at ?? now,
      issue_date: invoiceRow.issue_date || now.slice(0, 10),
      updated_at: now,
    })
    .eq("id", invoiceRow.id)
    .eq("status", invoiceRow.status)
    .select("id");
  if (error || !updatedRows || updatedRows.length === 0) {
    redirect(`/admin/invoices?error=${encodeURIComponent(error?.message ?? "Invoice status changed. Refresh and try again.")}`);
  }
  const generated = await generateInvoicePdfForRecord(invoiceRow.id, user.email ?? null);
  if (generated.error) {
    await admin
      .from("brand_invoices")
      .update({
        status: invoiceRow.status,
        document_type: invoiceRow.document_type ?? "quote",
        paid_at: invoiceRow.paid_at ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoiceRow.id);
    redirect(`/admin/invoices?error=${encodeURIComponent(generated.error)}`);
  }
  if (invoiceRow.event_id) {
    const { error: requestError } = await admin
      .from("brand_event_requests")
      .update({ status: "paid", updated_at: now })
      .eq("brand_id", invoiceRow.brand_id)
      .eq("event_id", invoiceRow.event_id);
    if (requestError) {
      console.error("Failed to mark event request paid:", requestError.message);
    }
  }
  try {
    const ctx = await getBrandEmailContext(invoiceRow.brand_id);
    if (ctx.email) {
      await sendPaymentConfirmed({
        to: ctx.email,
        brandName: ctx.name,
        locale: ctx.locale,
        invoiceTitle: invoiceRow.title,
      });
    }
  } catch (emailError) {
    console.error("Payment confirmed email error:", emailError);
  }
  revalidateBilling();
  redirect("/admin/invoices?paid=1");
}


export async function cancelInvoice(formData: FormData): Promise<void> {
  await requireAdmin();
  const invoiceId = value(formData, "invoice_id");
  if (!invoiceId) redirect("/admin/invoices");
  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("brand_invoices")
    .select("id, status, brand_id, event_id")
    .eq("id", invoiceId)
    .maybeSingle();
  const row = invoice as { id: string; status: string; brand_id: string; event_id: string | null } | null;
  if (!row) redirect("/admin/invoices?error=Invoice%20not%20found.");
  if (row.status !== "requested" && row.status !== "sent") {
    redirect("/admin/invoices?error=Only%20unpaid%20requested%20or%20sent%20invoices%20can%20be%20cancelled.");
  }
  const now = new Date().toISOString();
  const { error } = await admin
    .from("brand_invoices")
    .update({ status: "cancelled", updated_at: now })
    .eq("id", row.id)
    .in("status", ["requested", "sent"]);
  if (error) redirect(`/admin/invoices?error=${encodeURIComponent(error.message)}`);
  if (row.event_id) {
    await admin
      .from("brand_event_requests")
      .update({ status: "cancelled", updated_at: now })
      .eq("brand_id", row.brand_id)
      .eq("event_id", row.event_id);
  }
  revalidateBilling();
  redirect("/admin/invoices?cancelled=1");
}
