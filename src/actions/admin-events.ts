"use server";

import { revalidatePath } from "next/cache";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadImage } from "@/lib/uploads";
import { isValidDateString, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { EventCategory, EventFormState, EventStatus } from "@/lib/types";
import { getRegions, isValidRegion } from "@/lib/regions";
import { getEventPriceFor, getMarketCountries } from "@/lib/event-pricing";

const CATEGORIES: EventCategory[] = ["PPA", "APP", "OPEN", "CLUB_DEMO"];
const STATUSES: EventStatus[] = ["upcoming", "completed"];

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
  const brandIds = Array.from(
    new Set(formData.getAll("brand_ids").map((item) => String(item)).filter(Boolean)),
  );
  const demoProductIds = Array.from(
    new Set(
      formData
        .getAll("demo_product_ids")
        .map((item) => String(item))
        .filter(Boolean),
    ),
  );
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

  if (demoProductIds.length > 0) {
    const { data: productRows, error: productError } = await supabase
      .from("brand_products")
      .select("id, brand_id")
      .in("id", demoProductIds);
    const rows = (productRows ?? []) as { id: string; brand_id: string }[];
    if (
      productError ||
      rows.length !== demoProductIds.length ||
      rows.some((row) => !brandIds.includes(row.brand_id))
    ) {
      return {
        error:
          "Only approved paddles belonging to the selected participating brands can be included in the demo collection.",
      };
    }
  }

  const marketCountries = await getMarketCountries();
  const matchedCountry = marketCountries.find(
    (item) => item.name.toLowerCase() === country.trim().toLowerCase(),
  );
  if (matchedCountry?.region_code && matchedCountry.region_code !== region) {
    const regionName =
      regions.find((item) => item.code === matchedCountry.region_code)?.name ??
      matchedCountry.region_code;
    fieldErrors.region = `${country} belongs to ${regionName}. Select the matching region.`;
  }
  if (Object.keys(fieldErrors).length > 0) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  const eventPricing = await getEventPriceFor(region, category);
  if (!eventPricing) {
    return {
      error:
        "No event price is configured for this region and event type. Set it in Settings → Event pricing first.",
    };
  }

  let existing: { image_url: string | null } | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("events")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) {
      return { error: "Event not found." };
    }
    existing = data as { image_url: string | null };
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
    price_cents: eventPricing.amountCents,
    pricing_track: eventPricing.track,
    currency: eventPricing.currency,
    manager_staff_id: validManagerStaffId,
    updated_at: new Date().toISOString(),
  };

  let eventId = id;

  if (id) {
    const { error } = await supabase.from("events").update(payload).eq("id", id);
    if (error) {
      console.error("Failed to update event:", error.message);
      return { error: "Could not save the event. Please try again." };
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
    eventId = (inserted as { id: string }).id;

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

  const { error: deleteLinksError } = await supabase
    .from("event_brands")
    .delete()
    .eq("event_id", eventId);
  if (deleteLinksError) {
    console.error("Failed to reset event brands:", deleteLinksError.message);
  }

  if (brandIds.length > 0) {
    const { error: insertLinksError } = await supabase
      .from("event_brands")
      .insert(brandIds.map((brandId) => ({ event_id: eventId, brand_id: brandId })));
    if (insertLinksError) {
      console.error("Failed to save event brands:", insertLinksError.message);
      return { error: "Event saved, but brands could not be linked. Please try again." };
    }
  }

  const { error: deleteDemoError } = await supabase
    .from("event_demo_products")
    .delete()
    .eq("event_id", eventId);
  if (deleteDemoError) {
    console.error("Failed to reset event demo paddles:", deleteDemoError.message);
  }
  if (demoProductIds.length > 0) {
    const { error: insertDemoError } = await supabase
      .from("event_demo_products")
      .insert(
        demoProductIds.map((productId) => ({
          event_id: eventId,
          product_id: productId,
        })),
      );
    if (insertDemoError) {
      console.error("Failed to save event demo paddles:", insertDemoError.message);
      return {
        error:
          "Event saved, but demo paddles could not be linked. Please try again.",
      };
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/events");
  await notifyIndexNowPaths(["/"]);
  redirect("/admin/events?saved=1");
}

export async function deleteEvent(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = createAdminClient();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) console.error("Failed to delete event:", error.message);

  revalidatePath("/");
  revalidatePath("/admin/events");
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
  revalidatePath("/admin/events");
  await notifyIndexNowPaths(["/"]);
}
