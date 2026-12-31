"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRegions } from "@/lib/regions";
import { getMarketCountries } from "@/lib/event-pricing";
import { resolveShippingLocation } from "@/lib/shipping";
import { getBrandStockSummary, recordStockMovement } from "@/lib/stock-ledger";
import { isEmail, isValidDateString } from "@/lib/validation";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveShippingLocation(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  const label = value(formData, "label");
  const regionCode = value(formData, "region_code");
  const appliesToCountry = value(formData, "applies_to_country");
  const recipientName = value(formData, "recipient_name");
  const phone = value(formData, "phone");
  const email = value(formData, "email").toLowerCase();
  const addressLine1 = value(formData, "address_line1");
  const addressLine2 = value(formData, "address_line2");
  const postalCode = value(formData, "postal_code");
  const city = value(formData, "city");
  const addressCountry = value(formData, "address_country");
  const instructions = value(formData, "instructions");
  const managerStaffId = value(formData, "manager_staff_id") || null;
  const active = formData.get("active") === "on";

  if (label.length < 2 || addressLine1.length < 3 || city.length < 2 || addressCountry.length < 2) {
    redirect("/admin/team?tab=hubs&error=required");
  }
  if (email && !isEmail(email)) redirect("/admin/team?tab=hubs&error=email");
  const regions = await getRegions();
  if (!regions.some((region) => region.code === regionCode)) {
    redirect("/admin/team?tab=hubs&error=region");
  }
  let normalizedCountry: string | null = null;
  if (appliesToCountry) {
    const marketCountries = await getMarketCountries();
    const matched = marketCountries.find(
      (country) => country.name.trim().toLowerCase() === appliesToCountry.trim().toLowerCase(),
    );
    if (!matched) redirect("/admin/team?tab=hubs&error=country");
    if (matched.region_code !== regionCode) {
      redirect("/admin/team?tab=hubs&error=country_region");
    }
    normalizedCountry = matched.name;
  }
  const admin = createAdminClient();
  if (managerStaffId) {
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", managerStaffId)
      .maybeSingle();
    if (!staff) redirect("/admin/team?tab=hubs&error=manager");
  }
  const payload = {
    label: label.slice(0, 160),
    region_code: regionCode,
    applies_to_country: normalizedCountry,
    recipient_name: recipientName ? recipientName.slice(0, 160) : null,
    phone: phone ? phone.slice(0, 60) : null,
    email: email || null,
    address_line1: addressLine1.slice(0, 200),
    address_line2: addressLine2 ? addressLine2.slice(0, 200) : null,
    postal_code: postalCode ? postalCode.slice(0, 40) : null,
    city: city.slice(0, 120),
    address_country: addressCountry.slice(0, 120),
    instructions: instructions ? instructions.slice(0, 1200) : null,
    active,
    manager_staff_id: managerStaffId,
    updated_at: new Date().toISOString(),
  };
  const { error } = id
    ? await admin.from("shipping_locations").update(payload).eq("id", id)
    : await admin.from("shipping_locations").insert(payload);
  if (error) {
    console.error("Failed to save shipping location:", error.message);
    redirect(`/admin/team?tab=hubs&error=${error.code === "23505" ? "duplicate" : "save"}`);
  }
  revalidatePath("/admin/team");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/events/new");
  revalidatePath("/brand-portal/schedule");
  redirect("/admin/team?tab=hubs&saved=1#hubs");
}

export async function deleteShippingLocation(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) redirect("/admin/team?tab=hubs");
  const admin = createAdminClient();
  const [locationsRes, eventsRes] = await Promise.all([
    admin.from("shipping_locations").select("*"),
    admin.from("events").select("region, country").order("start_date", { ascending: false }),
  ]);
  const locations = (locationsRes.data ?? []) as Parameters<typeof resolveShippingLocation>[0];
  const events = (eventsRes.data ?? []) as { region: string; country: string }[];
  if (events.some((event) => resolveShippingLocation(locations, event.region, event.country)?.id === id)) {
    redirect("/admin/team?tab=hubs&error=in_use");
  }
  const { error } = await admin.from("shipping_locations").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete shipping location:", error.message);
    redirect(`/admin/team?tab=hubs&error=${error.code === "23503" ? "in_use" : "save"}`);
  }
  revalidatePath("/admin/team");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  revalidatePath("/brand-portal/schedule");
  redirect("/admin/team?tab=hubs&deleted=1#hubs");
}

export async function addStockReceipt(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const brandId = value(formData, "brand_id");
  const locationId = value(formData, "location_id");
  const existingModelId = value(formData, "demo_paddle_id");
  const newModelName = value(formData, "new_model_name");
  const quantity = Number(value(formData, "quantity"));
  const receivedOn = value(formData, "received_on");
  const notes = value(formData, "notes");
  if (!brandId || !locationId) redirect(`/admin/brands/${brandId}?error=stock`);

  const admin = createAdminClient();
  const { data: brand } = await admin.from("brands").select("id").eq("id", brandId).maybeSingle();
  const { data: location } = await admin
    .from("shipping_locations")
    .select("id")
    .eq("id", locationId)
    .eq("active", true)
    .maybeSingle();
  if (!brand || !location) redirect(`/admin/brands/${brandId}?error=stock`);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
    redirect(`/admin/brands/${brandId}?error=stock_quantity`);
  }
  if (!receivedOn || !isValidDateString(receivedOn)) {
    redirect(`/admin/brands/${brandId}?error=stock_date`);
  }

  let demoPaddleId: string | null = null;
  let modelName = "";
  if (newModelName) {
    if (newModelName.length < 2) redirect(`/admin/brands/${brandId}?error=stock_model`);
    const { data: newPaddle, error: modelError } = await admin
      .from("demo_paddles")
      .insert({ brand_id: brandId, model_name: newModelName.slice(0, 140) })
      .select("id, model_name")
      .single();
    if (modelError || !newPaddle) redirect(`/admin/brands/${brandId}?error=stock_model`);
    demoPaddleId = (newPaddle as { id: string }).id;
    modelName = (newPaddle as { model_name: string }).model_name;
  } else if (existingModelId) {
    const { data: model } = await admin
      .from("demo_paddles")
      .select("id, model_name, revoked_at")
      .eq("id", existingModelId)
      .eq("brand_id", brandId)
      .maybeSingle();
    if (!model || (model as { revoked_at: string | null }).revoked_at) {
      redirect(`/admin/brands/${brandId}?error=stock_model`);
    }
    demoPaddleId = (model as { id: string }).id;
    modelName = (model as { model_name: string }).model_name;
  } else {
    redirect(`/admin/brands/${brandId}?error=stock_model`);
  }

  const { data: insertedReceipt, error } = await admin.from("brand_stock_receipts").insert({
    brand_id: brandId,
    location_id: locationId,
    demo_paddle_id: demoPaddleId,
    model_name: modelName,
    quantity,
    received_on: receivedOn,
    received_by_email: user.email ?? null,
    notes: notes ? notes.slice(0, 1000) : null,
  }).select("id").single();
  if (error || !insertedReceipt) {
    console.error("Failed to add stock receipt:", error?.message);
    redirect(`/admin/brands/${brandId}?error=stock`);
  }
  const movement = await recordStockMovement({
    brandId,
    locationId,
    demoPaddleId,
    movementType: "received",
    quantity,
    note: `Receipt ${receivedOn}${notes ? ` — ${notes.slice(0, 200)}` : ""}`,
    createdByEmail: user.email ?? null,
  });
  if (movement.error) {
    await admin.from("brand_stock_receipts").delete().eq("id", (insertedReceipt as { id: string }).id);
    redirect(`/admin/brands/${brandId}?error=stock`);
  }
  revalidatePath(`/admin/brands/${brandId}`);
  revalidatePath("/admin/events");
  revalidatePath("/admin/accounting");
  revalidatePath("/brand-portal/schedule");
  redirect(`/admin/brands/${brandId}?stock_added=1`);
}

export async function deleteStockReceipt(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const id = value(formData, "id");
  const brandId = value(formData, "brand_id");
  if (!id || !brandId) redirect("/admin/brands");
  const admin = createAdminClient();
  const { data: receipt } = await admin
    .from("brand_stock_receipts")
    .select("id, location_id, demo_paddle_id, quantity")
    .eq("id", id)
    .eq("brand_id", brandId)
    .maybeSingle();
  const row = receipt as { id: string; location_id: string; demo_paddle_id: string | null; quantity: number } | null;
  if (!row) redirect(`/admin/brands/${brandId}?error=stock`);
  const summary = await getBrandStockSummary(brandId);
  const available = summary
    .filter((item) => item.locationId === row.location_id && item.demoPaddleId === row.demo_paddle_id)
    .reduce((sum, item) => sum + item.available, 0);
  if (available < row.quantity) {
    redirect(`/admin/brands/${brandId}?error=stock_in_use`);
  }
  const { error } = await admin.from("brand_stock_receipts").delete().eq("id", id).eq("brand_id", brandId);
  if (error) {
    console.error("Failed to delete stock receipt:", error.message);
    redirect(`/admin/brands/${brandId}?error=stock`);
  }
  await recordStockMovement({
    brandId,
    locationId: row.location_id,
    demoPaddleId: row.demo_paddle_id,
    movementType: "removed",
    quantity: -Math.abs(row.quantity),
    note: "Stock receipt removed",
    createdByEmail: user.email ?? null,
  });
  revalidatePath(`/admin/brands/${brandId}`);
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/admin/events");
  redirect(`/admin/brands/${brandId}?stock_deleted=1`);
}
