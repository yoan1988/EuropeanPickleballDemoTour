"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEventPricingData } from "@/lib/event-pricing";
import { validatePricingInputs } from "@/lib/pricing-validation";

export interface PricingFormState {
  success?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export async function saveEventPricing(
  _prevState: PricingFormState,
  formData: FormData,
): Promise<PricingFormState> {
  const context = await requireAdmin();
  const { rows } = await getEventPricingData();
  const { fieldErrors, updates, error: validationError } = validatePricingInputs({
    regionCodes: rows.map((row) => row.regionCode),
    read: (key) => String(formData.get(key) ?? ""),
    updatedByEmail: context.email ?? null,
  });
  if (validationError) {
    return { error: validationError, fieldErrors };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("event_pricing")
    .upsert(updates, { onConflict: "region_code,pricing_track" });
  if (error) {
    console.error("Failed to save event pricing:", error.message);
    return { error: "Could not save event pricing. Please try again." };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/admin/events");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/events/new");
  revalidatePath("/admin/invoices");
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/brand-portal/how-it-works");
  return { success: true, message: "Event pricing saved. New events and invoices will use these prices." };
}
