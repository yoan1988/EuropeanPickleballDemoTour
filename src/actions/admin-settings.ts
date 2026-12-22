"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_SETTINGS } from "@/lib/settings";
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
  const rawInstagramPersonal = value(formData, "instagramPersonalUrl");
  const rawInstagramTour = value(formData, "instagramTourUrl");
  const heroTitle = value(formData, "heroTitle");
  const heroSubtitle = value(formData, "heroSubtitle");
  const footerDescription = value(formData, "footerDescription");
  const footerCopyright = value(formData, "footerCopyright");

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

  let instagramPersonalUrl = "";
  if (rawInstagramPersonal) {
    instagramPersonalUrl = normalizeUrl(rawInstagramPersonal);
    if (!isValidHttpUrl(instagramPersonalUrl)) {
      fieldErrors.instagramPersonalUrl = "Enter a valid URL.";
    }
  }

  let instagramTourUrl = "";
  if (rawInstagramTour) {
    instagramTourUrl = normalizeUrl(rawInstagramTour);
    if (!isValidHttpUrl(instagramTourUrl)) {
      fieldErrors.instagramTourUrl = "Enter a valid URL.";
    }
  }

  if (!heroTitle) fieldErrors.heroTitle = "Hero headline is required.";
  if (!heroSubtitle) fieldErrors.heroSubtitle = "Hero supporting text is required.";
  if (heroTitle.length > 120) fieldErrors.heroTitle = "Maximum 120 characters.";
  if (heroSubtitle.length > 500) fieldErrors.heroSubtitle = "Maximum 500 characters.";
  if (footerDescription.length > 300) {
    fieldErrors.footerDescription = "Maximum 300 characters.";
  }
  if (footerCopyright.length > 200) {
    fieldErrors.footerCopyright = "Maximum 200 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const values: Record<keyof typeof DEFAULT_SETTINGS, string> = {
    whatsappNumber,
    contactEmail,
    notificationEmail,
    instagramPersonalUrl,
    instagramTourUrl,
    heroTitle,
    heroSubtitle,
    footerDescription,
    footerCopyright,
  };

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const rows = (Object.keys(values) as (keyof typeof DEFAULT_SETTINGS)[]).map(
    (key) => ({ key, value: values[key], updated_at: now }),
  );

  const { error } = await supabase
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });

  if (error) {
    console.error("Failed to save settings:", error.message);
    return { error: "Could not save settings. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/admin/settings");

  return {
    success: true,
    message: "Settings saved. The public website has been updated.",
  };
}
