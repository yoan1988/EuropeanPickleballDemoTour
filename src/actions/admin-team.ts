"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import {
  coveredCountryCodes,
  effectiveScopeForStaff,
} from "@/lib/network";
import { upsertSignature } from "@/lib/email-signatures";
import { isEmail } from "@/lib/validation";
import type { StaffAccount } from "@/lib/auth";
import type {
  StaffPublicProfile,
  StaffPublicProfileFormState,
} from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function refreshPublicNetwork() {
  revalidateTag("network", "max");
  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePublicContent();
  revalidatePath("/admin/team");
  void notifyIndexNowPaths(["/", "/brands"]);
}

async function getActiveStaff(): Promise<StaffAccount[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("staff_users")
    .select("id, user_id, email, regions, countries, active, created_at")
    .eq("active", true);
  return (data ?? []) as StaffAccount[];
}

async function coverageForStaff(
  staff: StaffAccount,
  otherActiveStaff: StaffAccount[],
) {
  const markets = await getMarketCountries();
  const scope = effectiveScopeForStaff(
    { ...staff, active: true },
    [...otherActiveStaff.filter((item) => item.id !== staff.id), staff],
  );
  const codes = coveredCountryCodes(scope, markets);
  return { codes, markets };
}

export async function saveStaffPublicProfile(
  _prevState: StaffPublicProfileFormState,
  formData: FormData,
): Promise<StaffPublicProfileFormState> {
  await requireAdmin();
  const staffId = value(formData, "staff_id");
  if (!staffId) return { error: "Staff member not found." };

  const admin = createAdminClient();
  const [{ data: staffData }, { data: profileData }, activeStaff] = await Promise.all([
    admin.from("staff_users").select("id, user_id, email, regions, countries, active, created_at").eq("id", staffId).maybeSingle(),
    admin.from("staff_public_profiles").select("*").eq("staff_id", staffId).maybeSingle(),
    getActiveStaff(),
  ]);
  if (!staffData) return { error: "Staff member not found." };
  const staff = staffData as StaffAccount;
  const existing = (profileData as StaffPublicProfile | null) ?? null;

  const publicName = value(formData, "public_name") || staff.email.split("@")[0];
  const bio = value(formData, "bio");
  const isPublished = formData.get("is_published") === "on";
  const isFeatured = formData.get("is_featured") === "on";
  const displayOrder = Number.isFinite(Number(value(formData, "display_order")))
    ? Math.trunc(Number(value(formData, "display_order")))
    : 0;
  const consent = formData.get("consent_confirmed") === "on";
  const removePhoto = formData.get("remove_photo") === "yes";
  const photoFile = formData.get("photo");

  const fieldErrors: Record<string, string> = {};
  if (publicName.length < 2) fieldErrors.public_name = "Public name is required.";
  if (bio.length < 10) fieldErrors.bio = "Write a short bio of at least 10 characters.";
  if (bio.length > 320) fieldErrors.bio = "Keep the bio to 320 characters maximum (2–3 sentences).";
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const { codes, markets } = await coverageForStaff(staff, activeStaff);
  if (isPublished) {
    if (!staff.active) {
      return { error: "Activate this staff member before publishing their public profile." };
    }
    if (codes.length === 0) {
      return {
        error:
          "This staff member has no covered countries. Select at least one region or add country overrides first.",
      };
    }
  }

  if (isPublished) {
    const [{ data: otherProfiles }, shippingLocations] = await Promise.all([
      admin
        .from("staff_public_profiles")
        .select("staff_id")
        .eq("is_published", true)
        .neq("staff_id", staffId),
      getShippingLocations(true),
    ]);
    const otherPublishedIds = ((otherProfiles ?? []) as { staff_id: string }[]).map(
      (row) => row.staff_id,
    );
    const conflicts: string[] = [];
    for (const other of activeStaff) {
      if (!otherPublishedIds.includes(other.id)) continue;
      const otherCoverage = await coverageForStaff(other, activeStaff);
      const shared = codes.filter((code) => otherCoverage.codes.includes(code));
      if (shared.length > 0) {
        const names = shared
          .slice(0, 4)
          .map((code) => markets.find((country) => country.code === code)?.name ?? code);
        conflicts.push(`${other.email}: ${names.join(", ")}${shared.length > 4 ? "…" : ""}`);
      }
    }
    if (conflicts.length > 0) {
      return {
        error: `Country coverage overlaps another published public manager (${conflicts.join("; ")}). Resolve with country overrides before publishing.`,
      };
    }
    const missingHubs = codes.filter((code) => {
      const market = markets.find((country) => country.code === code);
      if (!market) return true;
      return !resolveShippingLocation(shippingLocations, market.region_code, market.name);
    });
    if (missingHubs.length > 0) {
      const names = missingHubs
        .slice(0, 6)
        .map((code) => markets.find((country) => country.code === code)?.name ?? code);
      return {
        error: `Missing an active shipping hub for: ${names.join(", ")}${missingHubs.length > 6 ? "…" : ""}. Add a hub in Hubs before publishing.`,
      };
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
  if (isPublished && !photoUrl) {
    fieldErrors.photo = "Upload a profile photo before publishing.";
  }
  if (isPublished && !consent) {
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
  const publishedAt = isPublished
    ? existing?.is_published
      ? (existing.published_at ?? now)
      : now
    : (existing?.published_at ?? null);
  const payload = {
    staff_id: staffId,
    public_name: publicName.slice(0, 160),
    bio: bio.slice(0, 320),
    photo_url: photoUrl,
    is_published: isPublished,
    is_featured: isFeatured,
    display_order: displayOrder,
    consent_confirmed_at: consentConfirmedAt,
    published_at: publishedAt,
    updated_at: now,
  };
  const { error } = existing
    ? await admin.from("staff_public_profiles").update(payload).eq("staff_id", staffId)
    : await admin.from("staff_public_profiles").insert(payload);
  if (error) {
    if (uploadedPhoto) await deleteMediaUrls([uploadedPhoto]).catch(() => undefined);
    console.error("Failed to save staff public profile:", error.message);
    return { error: "Could not save the public profile. Please try again." };
  }
  if (existing?.photo_url && existing.photo_url !== photoUrl) {
    await deleteMediaUrls([existing.photo_url]).catch(() => undefined);
  }
  if (isPublished && codes.length > 0) {
    await admin.from("network_countries").delete().in("country_code", codes);
  }
  refreshPublicNetwork();
  return { success: true, message: "Public profile saved." };
}

export async function saveStaffSignature(formData: FormData): Promise<void> {
  await requireAdmin();
  const staffId = value(formData, "staff_id");
  if (!staffId) redirect("/admin/team");
  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_users")
    .select("id, email")
    .eq("id", staffId)
    .maybeSingle();
  if (!staff) redirect("/admin/team?tab=people&error=not_found");
  const row = staff as { id: string; email: string };
  const signatureEmail = value(formData, "signature_email").toLowerCase();
  if (signatureEmail && !isEmail(signatureEmail)) {
    redirect(`/admin/team?member=${staffId}&error=signature_email`);
  }
  await upsertSignature({
    ownerType: "staff",
    ownerId: row.id,
    displayName: value(formData, "signature_display_name") || row.email.split("@")[0] || row.email,
    roleTitle: value(formData, "signature_role_title"),
    email: signatureEmail,
    whatsapp: value(formData, "signature_whatsapp"),
    zalo: value(formData, "signature_zalo"),
    wechat: value(formData, "signature_wechat"),
    enabled: formData.get("signature_enabled") === "on",
  });
  revalidatePath("/admin/team");
  redirect(`/admin/team?member=${staffId}&signature_saved=1#signature`);
}
