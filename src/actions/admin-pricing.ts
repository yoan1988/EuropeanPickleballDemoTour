"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEventPricingData } from "@/lib/event-pricing";
import { PRICING_TRACKS, type PricingTrack } from "@/lib/pricing";

export interface PricingFormState {
  success?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

function amountInputToCents(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null;
  const cents = Math.round(Number(value) * 100);
  if (!Number.isFinite(cents) || cents <= 0 || cents > 1_000_000) return null;
  return cents;
}

export async function saveEventPricing(
  _prevState: PricingFormState,
  formData: FormData,
): Promise<PricingFormState> {
  const context = await requireAdmin();
  const { rows } = await getEventPricingData();
  const fieldErrors: Record<string, string> = {};
  const updates: {
    region_code: string;
    pricing_track: PricingTrack;
    amount_cents: number;
    currency: string;
    updated_at: string;
    updated_by_email: string | null;
  }[] = [];

  for (const row of rows) {
    for (const track of PRICING_TRACKS) {
      const field = `price_${row.regionCode}_${track}`;
      const raw = String(formData.get(field) ?? "").trim();
      const cents = amountInputToCents(raw);
      if (cents === null) {
        fieldErrors[field] = "Enter an amount from 0.01 to 10,000 with up to 2 decimals.";
      } else {
        updates.push({
          region_code: row.regionCode,
          pricing_track: track,
          amount_cents: cents,
          currency: "EUR",
          updated_at: new Date().toISOString(),
          updated_by_email: context.email ?? null,
        });
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted prices.", fieldErrors };
  }
  if (updates.length === 0) {
    return { error: "No regions are available to price." };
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
