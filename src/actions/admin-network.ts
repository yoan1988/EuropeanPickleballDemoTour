"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import { countryDisplayName } from "@/lib/network";
import type {
  NetworkCountryStatus,
  NetworkManager,
  NetworkManagerFormState,
  NetworkManagerStatus,
} from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function refreshNetwork() {
  revalidateTag("network", "max");
  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/brands");
  revalidatePath("/admin/network");
  void notifyIndexNowPaths(["/", "/brands"]);
}

export async function saveNetworkManager(
  _prevState: NetworkManagerFormState,
  formData: FormData,
): Promise<NetworkManagerFormState> {
  await requireAdmin();

  const id = value(formData, "id");
  const fullName = value(formData, "full_name");
  const countryCode = value(formData, "country_code").toUpperCase();
  const bio = value(formData, "bio");
  const rawStatus = value(formData, "status");
  const status: NetworkManagerStatus = ["draft", "published", "archived"].includes(rawStatus)
    ? (rawStatus as NetworkManagerStatus)
    : "draft";
  const isFeatured = formData.get("is_featured") === "on";
  const displayOrderRaw = value(formData, "display_order");
  const displayOrder = Number.isFinite(Number(displayOrderRaw)) ? Math.trunc(Number(displayOrderRaw)) : 0;
  const consent = formData.get("consent_confirmed") === "on";
  const removePhoto = formData.get("remove_photo") === "yes";
  const photoFile = formData.get("photo");

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 2) fieldErrors.full_name = "Full name is required.";
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    fieldErrors.country_code = "Enter a 2-letter ISO country code (e.g. FR, GB, US).";
  }
  if (bio.length < 10) fieldErrors.bio = "Write a short bio of at least 10 characters.";
  if (bio.length > 320) fieldErrors.bio = "Keep the bio to 320 characters maximum (about 2–3 sentences).";

  const supabase = createAdminClient();
  let existing: NetworkManager | null = null;
  if (id) {
    const { data, error } = await supabase.from("network_managers").select("*").eq("id", id).maybeSingle();
    if (error || !data) return { error: "Country manager not found." };
    existing = data as NetworkManager;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  if (status === "published") {
    const duplicate = supabase
      .from("network_managers")
      .select("id")
      .eq("status", "published")
      .eq("country_code", countryCode)
      .limit(1);
    if (id) {
      const { data: clash, error } = await duplicate.neq("id", id).maybeSingle();
      if (error) console.error("Failed to check duplicate network manager:", error.message);
      if (clash) {
        fieldErrors.country_code = `A published country manager already exists for ${countryDisplayName(countryCode)}. Archive or unpublish the current manager first.`;
      }
    } else {
      const { data: clash, error } = await duplicate.maybeSingle();
      if (error) console.error("Failed to check duplicate network manager:", error.message);
      if (clash) {
        fieldErrors.country_code = `A published country manager already exists for ${countryDisplayName(countryCode)}. Archive or unpublish the current manager first.`;
      }
    }
    if (Object.keys(fieldErrors).length > 0) {
      return { error: fieldErrors.country_code, fieldErrors };
    }
  }

  let photoUrl = removePhoto ? null : (existing?.photo_url ?? null);
  let uploadedPhoto: string | null = null;
  if (photoFile instanceof File && photoFile.size > 0) {
    const upload = await uploadImage(photoFile, "network");
    if (upload.error) return { error: upload.error, fieldErrors: { photo: upload.error } };
    uploadedPhoto = upload.url ?? null;
    photoUrl = uploadedPhoto ?? photoUrl;
  }

  if (status === "published" && !photoUrl) {
    fieldErrors.photo = "Upload a profile photo before publishing.";
  }
  if (status === "published" && !consent) {
    fieldErrors.consent_confirmed = "Confirm written consent before publishing this profile.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    if (uploadedPhoto) await deleteMediaUrls([uploadedPhoto]).catch(() => undefined);
    return {
      error:
        fieldErrors.photo ??
        fieldErrors.consent_confirmed ??
        "Complete the publishing checklist before publishing.",
      fieldErrors,
    };
  }

  const now = new Date().toISOString();
  const consentConfirmedAt = consent ? (existing?.consent_confirmed_at ?? now) : null;
  const publishedAt =
    status === "published"
      ? existing?.status === "published"
        ? (existing.published_at ?? now)
        : now
      : (existing?.published_at ?? null);

  let managerId = id;
  if (id && existing) {
    const { error } = await supabase
      .from("network_managers")
      .update({
        full_name: fullName.slice(0, 160),
        country_code: countryCode,
        bio: bio.slice(0, 320),
        photo_url: photoUrl,
        status,
        is_featured: isFeatured,
        display_order: displayOrder,
        published_at: publishedAt,
        consent_confirmed_at: consentConfirmedAt,
        updated_at: now,
      })
      .eq("id", id);
    if (error) {
      if (uploadedPhoto) await deleteMediaUrls([uploadedPhoto]).catch(() => undefined);
      console.error("Failed to update network manager:", error.message);
      return { error: "Could not save the country manager. Please try again." };
    }
    if (existing.photo_url && existing.photo_url !== photoUrl) {
      await deleteMediaUrls([existing.photo_url]).catch(() => undefined);
    }
  } else {
    const { data: inserted, error } = await supabase
      .from("network_managers")
      .insert({
        full_name: fullName.slice(0, 160),
        country_code: countryCode,
        bio: bio.slice(0, 320),
        photo_url: photoUrl,
        status,
        is_featured: isFeatured,
        display_order: displayOrder,
        published_at: publishedAt,
        consent_confirmed_at: consentConfirmedAt,
        updated_at: now,
      })
      .select("id")
      .single();
    if (error || !inserted) {
      if (uploadedPhoto) await deleteMediaUrls([uploadedPhoto]).catch(() => undefined);
      console.error("Failed to create network manager:", error?.message);
      return { error: "Could not create the country manager. Please try again." };
    }
    managerId = (inserted as { id: string }).id;
  }

  if (status === "published") {
    await supabase.from("network_countries").delete().eq("country_code", countryCode);
  }

  refreshNetwork();
  return { success: true, managerId };
}

export async function deleteNetworkManager(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) redirect("/admin/network");
  const supabase = createAdminClient();
  const { data } = await supabase.from("network_managers").select("photo_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("network_managers").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete network manager:", error.message);
    redirect("/admin/network?error=delete");
  }
  const photoUrl = (data as { photo_url?: string | null } | null)?.photo_url;
  if (photoUrl) await deleteMediaUrls([photoUrl]).catch(() => undefined);
  refreshNetwork();
  redirect("/admin/network?deleted=1");
}

export async function saveNetworkCountry(formData: FormData): Promise<void> {
  await requireAdmin();
  const countryCode = value(formData, "country_code").toUpperCase();
  const rawStatus = value(formData, "status");
  const status: NetworkCountryStatus = rawStatus === "recruiting" ? "recruiting" : "coming_soon";
  const note = value(formData, "note");
  const displayOrderRaw = value(formData, "display_order");
  const displayOrder = Number.isFinite(Number(displayOrderRaw)) ? Math.trunc(Number(displayOrderRaw)) : 0;
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    redirect("/admin/network?country_error=code#countries");
  }
  const supabase = createAdminClient();
  const { data: active } = await supabase
    .from("network_managers")
    .select("id")
    .eq("status", "published")
    .eq("country_code", countryCode)
    .limit(1)
    .maybeSingle();
  if (active) redirect("/admin/network?country_error=active#countries");

  const now = new Date().toISOString();
  const { error } = await supabase.from("network_countries").upsert(
    {
      country_code: countryCode,
      status,
      display_order: displayOrder,
      note: note ? note.slice(0, 500) : null,
      updated_at: now,
    },
    { onConflict: "country_code" },
  );
  if (error) {
    console.error("Failed to save network country:", error.message);
    redirect("/admin/network?country_error=save#countries");
  }
  refreshNetwork();
  redirect("/admin/network?country_saved=1#countries");
}

export async function deleteNetworkCountry(formData: FormData): Promise<void> {
  await requireAdmin();
  const countryCode = value(formData, "country_code").toUpperCase();
  if (!countryCode) return;
  const supabase = createAdminClient();
  const { error } = await supabase.from("network_countries").delete().eq("country_code", countryCode);
  if (error) {
    console.error("Failed to delete network country:", error.message);
    redirect("/admin/network?country_error=save#countries");
  }
  refreshNetwork();
  redirect("/admin/network?country_deleted=1#countries");
}
