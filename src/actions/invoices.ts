"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireBrand } from "@/lib/brand-auth";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadInvoicePdf as storeInvoicePdf } from "@/lib/invoices";
import {
  ALL_EVENTS_PRICE_CENTS,
  EVENT_PRICE_CENTS,
} from "@/lib/pricing";
import type { BrandInvoice } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateBilling() {
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/brand-portal/how-it-works");
  revalidatePath("/admin/invoices");
  revalidatePath("/admin/event-requests");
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
    redirect("/brand-portal/schedule?billing=error");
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
    redirect("/brand-portal/schedule?billing=none");
  }
  const { data: events } = await admin
    .from("events")
    .select("id, title")
    .in("id", eventIds);
  const titleById = new Map(
    ((events ?? []) as { id: string; title: string }[]).map((row) => [
      row.id,
      row.title,
    ]),
  );
  const rows = eventIds
    .filter((id) => titleById.has(id))
    .map((eventId) => ({
      brand_id: brand.id,
      invoice_type: "event",
      event_id: eventId,
      title: `${titleById.get(eventId)} - event participation`,
      amount_cents: EVENT_PRICE_CENTS,
      status: "requested",
    }));
  if (rows.length === 0) {
    redirect("/brand-portal/schedule?billing=none");
  }
  const { error } = await admin.from("brand_invoices").insert(rows);
  if (error) {
    console.error("Failed to request invoices:", error.message);
    redirect("/brand-portal/schedule?billing=error");
  }
  revalidateBilling();
  redirect("/brand-portal/schedule?billing=requested");
}

export async function requestAllEventsInvoice(): Promise<void> {
  const { brand } = await requireBrand();
  const admin = createAdminClient();
  const { data: pending } = await admin
    .from("brand_invoices")
    .select("id")
    .eq("brand_id", brand.id)
    .eq("invoice_type", "all_events")
    .in("status", ["requested", "sent"])
    .limit(1);
  if (pending && pending.length > 0) {
    redirect("/brand-portal/schedule?billing=pending");
  }
  const { data: events, error: eventsError } = await admin
    .from("events")
    .select("id")
    .eq("status", "upcoming");
  if (eventsError) {
    redirect("/brand-portal/schedule?billing=error");
  }
  const eventIds = ((events ?? []) as { id: string }[]).map((row) => row.id);
  if (eventIds.length > 0) {
    await admin.from("brand_event_requests").upsert(
      eventIds.map((eventId) => ({
        brand_id: brand.id,
        event_id: eventId,
        status: "requested",
      })),
      { onConflict: "brand_id,event_id", ignoreDuplicates: true },
    );
  }
  const { error } = await admin.from("brand_invoices").insert({
    brand_id: brand.id,
    invoice_type: "all_events",
    event_id: null,
    title: "All-Events Pass - 3 months (renewable)",
    amount_cents: ALL_EVENTS_PRICE_CENTS,
    status: "requested",
  });
  if (error) {
    console.error("Failed to request All-Events invoice:", error.message);
    redirect("/brand-portal/schedule?billing=error");
  }
  revalidateBilling();
  redirect("/brand-portal/schedule?billing=package");
}

export async function uploadInvoicePdf(formData: FormData): Promise<void> {
  await requireAdmin();
  const invoiceId = value(formData, "invoice_id");
  const file = formData.get("invoice_pdf");
  if (!invoiceId || !(file instanceof File)) {
    redirect("/admin/invoices?error=Please%20select%20an%20invoice%20PDF.");
  }
  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("brand_invoices")
    .select("*")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) redirect("/admin/invoices?error=Invoice%20not%20found.");
  const invoiceRow = invoice as BrandInvoice;

  const upload = await storeInvoicePdf(file, invoiceRow.brand_id, invoiceRow.id);
  if (upload.error || !upload.path) {
    redirect(
      `/admin/invoices?error=${encodeURIComponent(upload.error ?? "Upload failed.")}`,
    );
  }
  const now = new Date().toISOString();
  const nextStatus = invoiceRow.status === "paid" ? "paid" : "sent";
  const { error } = await admin
    .from("brand_invoices")
    .update({
      invoice_pdf_path: upload.path,
      status: nextStatus,
      updated_at: now,
    })
    .eq("id", invoiceRow.id);
  if (error) {
    redirect(`/admin/invoices?error=${encodeURIComponent(error.message)}`);
  }

  if (invoiceRow.invoice_type === "event" && invoiceRow.event_id) {
    if (invoiceRow.status === "paid") {
      await admin
        .from("brand_event_requests")
        .update({ status: "paid", updated_at: now })
        .eq("brand_id", invoiceRow.brand_id)
        .eq("event_id", invoiceRow.event_id);
    } else {
      await admin
        .from("brand_event_requests")
        .update({ status: "invoiced", updated_at: now })
        .eq("brand_id", invoiceRow.brand_id)
        .eq("event_id", invoiceRow.event_id)
        .eq("status", "requested");
    }
  } else if (invoiceRow.invoice_type === "all_events") {
    if (invoiceRow.status === "paid") {
      await admin
        .from("brand_event_requests")
        .update({ status: "paid", updated_at: now })
        .eq("brand_id", invoiceRow.brand_id)
        .in("status", ["requested", "invoiced"]);
    } else {
      await admin
        .from("brand_event_requests")
        .update({ status: "invoiced", updated_at: now })
        .eq("brand_id", invoiceRow.brand_id)
        .eq("status", "requested");
    }
  }

  revalidateBilling();
  redirect("/admin/invoices?uploaded=1");
}

export async function markInvoicePaid(formData: FormData): Promise<void> {
  await requireAdmin();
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
  if (!invoiceRow.invoice_pdf_path) {
    redirect("/admin/invoices?error=Upload%20the%20invoice%20PDF%20before%20marking%20it%20paid.");
  }
  const now = new Date().toISOString();
  const { error } = await admin
    .from("brand_invoices")
    .update({ status: "paid", paid_at: now, updated_at: now })
    .eq("id", invoiceRow.id);
  if (error) {
    redirect(`/admin/invoices?error=${encodeURIComponent(error.message)}`);
  }
  if (invoiceRow.invoice_type === "event" && invoiceRow.event_id) {
    await admin
      .from("brand_event_requests")
      .update({ status: "paid", updated_at: now })
      .eq("brand_id", invoiceRow.brand_id)
      .eq("event_id", invoiceRow.event_id);
  } else if (invoiceRow.invoice_type === "all_events") {
    await admin
      .from("brand_event_requests")
      .update({ status: "paid", updated_at: now })
      .eq("brand_id", invoiceRow.brand_id)
      .in("status", ["requested", "invoiced"]);
  }
  revalidateBilling();
  redirect("/admin/invoices?paid=1");
}
