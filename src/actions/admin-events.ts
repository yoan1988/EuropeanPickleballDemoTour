"use server";

import { revalidatePath } from "next/cache";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import { isValidDateString, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { EventCategory, EventFormState, EventStatus } from "@/lib/types";
import { getRegions, isValidRegion } from "@/lib/regions";
import { getEventPriceFor, getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";

const CATEGORIES: EventCategory[] = ["TOURNAMENT", "CLUB_DEMO"];
const STATUSES: EventStatus[] = ["upcoming", "completed", "cancelled"];

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveEvent(
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  await requireAdmin();

  const id = value(formData, "id");
  const title = value(formData, "title");
  const city = value(formData, "city");
  const country = value(formData, "country");
  const region = value(formData, "region");
  const venue = value(formData, "venue");
  const startDate = value(formData, "start_date");
  const endDate = value(formData, "end_date");
  const category = value(formData, "category") as EventCategory;
  const status = value(formData, "status") as EventStatus;
  const description = value(formData, "description");
  const rawExternalUrl = value(formData, "external_url");
  const managerStaffId = value(formData, "manager_staff_id");
  const rawEstimatedPlayers = value(formData, "estimated_players");
  const rawBudget = value(formData, "budget");
  const removeImage = formData.get("remove_image") === "yes";
  const imageFile = formData.get("image");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Title is required.";
  if (!city) fieldErrors.city = "City is required.";
  if (!country) fieldErrors.country = "Country is required.";
  const regions = await getRegions();
  if (!isValidRegion(region, regions)) fieldErrors.region = "Region is required.";
  if (!isValidDateString(startDate)) fieldErrors.start_date = "Start date is required.";
  if (endDate && !isValidDateString(endDate)) {
    fieldErrors.end_date = "End date is invalid.";
  }
  if (
    isValidDateString(startDate) &&
    isValidDateString(endDate) &&
    endDate < startDate
  ) {
    fieldErrors.end_date = "End date cannot be before the start date.";
  }
  if (!CATEGORIES.includes(category)) fieldErrors.category = "Invalid category.";
  if (!STATUSES.includes(status)) fieldErrors.status = "Invalid status.";
  let estimatedPlayers: number | null = null;
  if (rawEstimatedPlayers) {
    const parsed = Number(rawEstimatedPlayers);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
      fieldErrors.estimated_players = "Estimated players must be a whole number between 1 and 100,000.";
    } else {
      estimatedPlayers = parsed;
    }
  }

  let budgetCents = 0;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(rawBudget)) {
    fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
  } else {
    budgetCents = Math.round(Number(rawBudget) * 100);
    if (!Number.isFinite(budgetCents) || budgetCents < 0 || budgetCents > 100_000_000) {
      fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
    }
  }

  let externalUrl: string | null = null;
  if (rawExternalUrl) {
    externalUrl = normalizeUrl(rawExternalUrl);
    if (!isValidHttpUrl(externalUrl)) {
      fieldErrors.external_url = "Enter a valid URL (https://…).";
    }
  }

  const supabase = createAdminClient();
  let validManagerStaffId: string | null = null;
  if (managerStaffId) {
    const { data: manager } = await supabase
      .from("staff_users")
      .select("id")
      .eq("id", managerStaffId)
      .eq("active", true)
      .maybeSingle();
    if (!manager) fieldErrors.manager_staff_id = "Select an active staff member.";
    else validManagerStaffId = managerStaffId;
  }

  const marketCountries = await getMarketCountries();
  const matchedCountry = marketCountries.find(
    (item) => item.name.toLowerCase() === country.trim().toLowerCase(),
  );
  if (!matchedCountry) {
    fieldErrors.country = "Select a country from the country list.";
  } else if (matchedCountry.region_code && matchedCountry.region_code !== region) {
    const regionName =
      regions.find((item) => item.code === matchedCountry.region_code)?.name ??
      matchedCountry.region_code;
    fieldErrors.region = `${country} belongs to ${regionName}. Select the matching region.`;
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  type ExistingEvent = {
    image_url: string | null;
    budget_cents: number | null;
    financial_status: string | null;
    manager_staff_id: string | null;
    status: EventStatus;
    region: string;
    country: string;
    category: EventCategory;
    price_cents: number | null;
    pricing_track: string | null;
    currency: string | null;
  };
  let existing: ExistingEvent | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("events")
      .select("image_url, budget_cents, financial_status, manager_staff_id, status, region, country, category, price_cents, pricing_track, currency")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) {
      return { error: "Event not found." };
    }
    existing = data as ExistingEvent;
  }

  let financialStatus = existing?.financial_status ?? "pending";
  if (existing) {
    const budgetChanged = budgetCents !== (existing.budget_cents ?? 0);
    const managerChanged = validManagerStaffId !== (existing.manager_staff_id ?? null);
    const locationOrCategoryChanged =
      region !== existing.region || country !== existing.country || category !== existing.category;
    if (existing.status === "cancelled" && status !== "cancelled") {
      fieldErrors.status = "Cancelled events cannot be reopened.";
    } else if (existing.status === "completed" && status !== "completed") {
      fieldErrors.status = "Completed events cannot be reopened or cancelled.";
    } else if (status === "cancelled" && existing.status !== "cancelled") {
      fieldErrors.status = "Use the Cancel event & prepare refunds action to cancel this event.";
    }
    if (status === "completed" && (existing.financial_status !== "cleared" || budgetChanged || managerChanged)) {
      fieldErrors.status = "Mark the event financially cleared before marking it completed.";
    }
    if (existing.status === "completed" && (budgetChanged || managerChanged)) {
      fieldErrors.budget_cents = "A completed event cannot change its approved budget or event manager.";
    }
    if (managerChanged && id) {
      const { count: staffExpenseCount } = await supabase
        .from("expenses")
        .select("id", { count: "exact", head: true })
        .eq("event_id", id)
        .eq("expense_type", "direct_event")
        .not("created_by_staff_id", "is", null)
        .in("status", ["approved", "reimbursed"]);
      if ((staffExpenseCount ?? 0) > 0) {
        fieldErrors.manager_staff_id =
          "This event has approved staff-paid expenses. Resolve refunds/reimbursements or keep the current manager.";
      }
    }
    if ((existing.status === "completed" || existing.status === "cancelled") && locationOrCategoryChanged) {
      fieldErrors.region = "Completed or cancelled events cannot change location or category.";
    }
    if (budgetChanged || managerChanged || locationOrCategoryChanged) financialStatus = "pending";
    if (status === "cancelled" && existing.status === "cancelled") financialStatus = existing.financial_status ?? "pending";
  } else {
    if (status !== "upcoming") {
      fieldErrors.status = "New events start as upcoming. Financial clearance and completion happen afterwards.";
    }
    financialStatus = "pending";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const resolvedPrice = existing?.price_cents ?? null;
  const resolvedTrack = existing?.pricing_track ?? null;
  const resolvedCurrency = existing?.currency ?? "EUR";
  let finalPrice = resolvedPrice;
  let finalTrack = resolvedTrack;
  let finalCurrency = resolvedCurrency;
  const needsPricing =
    !existing ||
    region !== existing.region ||
    category !== existing.category ||
    typeof existing.price_cents !== "number" ||
    existing.price_cents <= 0;
  if (needsPricing) {
    const eventPricing = await getEventPriceFor(region, category);
    if (!eventPricing) {
      return {
        error:
          "No event price is configured for this region and event type. Set it in Settings → Event pricing first.",
      };
    }
    finalPrice = eventPricing.amountCents;
    finalTrack = eventPricing.track;
    finalCurrency = eventPricing.currency;
  }
  const needsShipping =
    !existing || region !== existing.region || country !== existing.country;
  if (needsShipping) {
    const shippingLocation = resolveShippingLocation(
      await getShippingLocations(true),
      region,
      country,
    );
    if (!shippingLocation) {
      return {
        error:
          "No shipping location is configured for this region/country. Add it in Settings → Shipping locations first.",
      };
    }
  }

  let imageUrl: string | null = removeImage ? null : (existing?.image_url ?? null);
  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await uploadImage(imageFile, "events");
    if (upload.error) return { error: upload.error };
    imageUrl = upload.url ?? imageUrl;
  }

  const payload = {
    title,
    city,
    country,
    region,
    venue: venue || null,
    start_date: startDate,
    end_date: endDate || null,
    category,
    description: description || null,
    image_url: imageUrl,
    external_url: externalUrl,
    status,
    price_cents: finalPrice,
    pricing_track: finalTrack,
    currency: finalCurrency,
    manager_staff_id: validManagerStaffId,
    budget_cents: budgetCents,
    financial_status: financialStatus,
    settlement_status: "pending",
    estimated_players: estimatedPlayers,
    updated_at: new Date().toISOString(),
  };

  if (id) {
    const { error } = await supabase.from("events").update(payload).eq("id", id);
    if (error) {
      console.error("Failed to update event:", error.message);
      return { error: "Could not save the event. Please try again." };
    }
    if (existing?.image_url && existing.image_url !== imageUrl) {
      await deleteMediaUrls([existing.image_url]).catch(() => undefined);
    }
  } else {
    const { data: existingEvents } = await supabase
      .from("events")
      .select("id, start_date, sort_order")
      .order("sort_order", { ascending: true });

    const ordered = (existingEvents ?? []) as {
      id: string;
      start_date: string;
      sort_order: number;
    }[];
    let insertIndex = ordered.findIndex((item) => item.start_date > startDate);
    if (insertIndex === -1) insertIndex = ordered.length;

    const { data: inserted, error } = await supabase
      .from("events")
      .insert({ ...payload, sort_order: insertIndex })
      .select("id")
      .single();
    if (error || !inserted) {
      console.error("Failed to create event:", error?.message);
      return { error: "Could not create the event. Please try again." };
    }

    // Keep the default order chronological while preserving manual reordering.
    await Promise.all(
      ordered.map((item, index) => {
        const newOrder = index >= insertIndex ? index + 1 : index;
        if (newOrder === item.sort_order) return Promise.resolve();
        return supabase
          .from("events")
          .update({ sort_order: newOrder })
          .eq("id", item.id);
      }),
    );
  }

  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/accounting");
  await notifyIndexNowPaths(["/"]);
  redirect("/admin/events?saved=1");
}

export async function deleteEvent(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = createAdminClient();
  const [{ data: event }, invoices, refunds, expenses, requests, proposals] = await Promise.all([
    supabase.from("events").select("title, image_url, status").eq("id", id).maybeSingle(),
    supabase.from("brand_invoices").select("id", { count: "exact", head: true }).eq("event_id", id),
    supabase.from("brand_refunds").select("id", { count: "exact", head: true }).eq("event_id", id),
    supabase.from("expenses").select("id", { count: "exact", head: true }).eq("event_id", id),
    supabase.from("brand_event_requests").select("id", { count: "exact", head: true }).eq("event_id", id),
    supabase.from("event_proposals").select("id", { count: "exact", head: true }).eq("created_event_id", id),
  ]);
  const linked =
    (invoices.count ?? 0) + (refunds.count ?? 0) + (expenses.count ?? 0) +
    (requests.count ?? 0) + (proposals.count ?? 0);
  if (linked > 0) {
    redirect("/admin/events?error=in_use");
  }
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete event:", error.message);
    redirect("/admin/events?error=delete");
  }
  await deleteMediaUrls([(event as { image_url?: string | null } | null)?.image_url]).catch(() => undefined);

  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  await notifyIndexNowPaths(["/"]);
  redirect("/admin/events?deleted=1");
}

export async function moveEvent(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (!id || !["up", "down"].includes(direction)) return;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("events")
    .select("id")
    .order("sort_order", { ascending: true })
    .order("start_date", { ascending: true });
  if (error || !data) return;

  const items = data as { id: string }[];
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  await Promise.all(
    reordered.map((item, orderIndex) =>
      supabase.from("events").update({ sort_order: orderIndex }).eq("id", item.id),
    ),
  );

  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  await notifyIndexNowPaths(["/"]);
}
