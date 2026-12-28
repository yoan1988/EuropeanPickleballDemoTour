"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { SettingsFormState } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveSettings(
  _prevState: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  await requireAdmin();

  const fieldErrors: Record<string, string> = {};
  const whatsappNumber = value(formData, "whatsappNumber");
  const contactEmail = value(formData, "contactEmail").toLowerCase();
  const notificationEmail = value(formData, "notificationEmail").toLowerCase();
  const rawInstagramTour = value(formData, "instagramTourUrl");
  const rawTiktok = value(formData, "tiktokUrl");

  const digits = whatsappNumber.replace(/[^\d]/g, "");
  if (whatsappNumber && digits.length < 7) {
    fieldErrors.whatsappNumber =
      "Enter a valid number with country code (e.g. +33 6 12 34 56 78).";
  }
  if (contactEmail && !isEmail(contactEmail)) {
    fieldErrors.contactEmail = "Enter a valid email address.";
  }
  if (notificationEmail && !isEmail(notificationEmail)) {
    fieldErrors.notificationEmail = "Enter a valid email address.";
  }

  let instagramTourUrl = "";
  if (rawInstagramTour) {
    instagramTourUrl = normalizeUrl(rawInstagramTour);
    if (!isValidHttpUrl(instagramTourUrl)) {
      fieldErrors.instagramTourUrl = "Enter a valid URL.";
    }
  }

  let tiktokUrl = "";
  if (rawTiktok) {
    tiktokUrl = normalizeUrl(rawTiktok);
    if (!isValidHttpUrl(tiktokUrl)) {
      fieldErrors.tiktokUrl = "Enter a valid URL.";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const values: Record<string, string> = {
    whatsappNumber,
    contactEmail,
    notificationEmail,
    instagramTourUrl,
    tiktokUrl,
  };

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const rows = Object.keys(values).map((key) => ({
    key,
    value: values[key],
    updated_at: now,
  }));

  const { error } = await supabase
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });

  if (error) {
    console.error("Failed to save settings:", error.message);
    return { error: "Could not save settings. Please try again." };
  }

  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/admin/settings");

  return {
    success: true,
    message: "Settings saved. The public website has been updated.",
  };
}
