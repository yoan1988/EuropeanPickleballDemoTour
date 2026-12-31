"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTempPassword } from "@/lib/brand-portal";
import { isEmail } from "@/lib/validation";
import { getRegions } from "@/lib/regions";
import { sendStaffInvite } from "@/lib/email";
import { getStaffSignature, upsertSignature } from "@/lib/email-signatures";
import { deleteMediaUrls } from "@/lib/uploads";
import { getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import { coveredCountryCodes, effectiveScopeForStaff } from "@/lib/network";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import type { StaffAccount } from "@/lib/auth";

export interface StaffActionState {
  error?: string;
  email?: string;
  password?: string;
  emailSent?: boolean;
  message?: string;
  staffId?: string;
}

function refreshTeamNetwork() {
  revalidatePath("/admin/team");
  revalidatePath("/admin/staff");
  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePublicContent();
  void notifyIndexNowPaths(["/", "/brands"]);
}

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function parseScope(formData: FormData, excludeStaffId?: string) {
  const regions = Array.from(
    new Set(formData.getAll("regions").map((item) => String(item)).filter(Boolean)),
  );
  const validRegions = await getRegions();
  const validCodes = new Set(validRegions.map((region) => region.code));
  const filteredRegions = regions.filter((code) => validCodes.has(code));
  if (filteredRegions.length !== regions.length) {
    return {
      regions: filteredRegions,
      countries: [] as string[],
      error: { code: "region" as const, message: "Select valid regions from the list." },
    };
  }
  const rawCountries = Array.from(
    new Set(
      formData
        .getAll("countries")
        .flatMap((item) => String(item).split(","))
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
  if (rawCountries.length === 0) {
    return { regions: filteredRegions, countries: [] as string[], error: undefined };
  }
  const admin = createAdminClient();
  const [{ data: marketCountries }, { data: activeStaff }] = await Promise.all([
    admin.from("market_countries").select("name, region_code"),
    admin.from("staff_users").select("id, email, countries").eq("active", true),
  ]);
  const marketMap = new Map(
    ((marketCountries ?? []) as { name: string; region_code: string | null }[]).map((row) => [
      row.name.trim().toLowerCase(),
      row,
    ]),
  );
  const countries: string[] = [];
  for (const rawCountry of rawCountries) {
    const market = marketMap.get(rawCountry.toLowerCase());
    if (!market) {
      return {
        regions: filteredRegions,
        countries: [] as string[],
        error: {
          code: "country" as const,
          message: `Unknown country override: ${rawCountry}. Use a country from the country list.`,
        },
      };
    }
    if (!market.region_code || !filteredRegions.includes(market.region_code)) {
      return {
        regions: filteredRegions,
        countries: [] as string[],
        error: {
          code: "country" as const,
          message: `${market.name} is outside the selected regions. Select its region or remove the country override.`,
        },
      };
    }
    countries.push(market.name);
  }
  const conflictOwner = ((activeStaff ?? []) as {
    id: string;
    email: string;
    countries: string[] | null;
  }[])
    .filter((member) => member.id !== excludeStaffId)
    .flatMap((member) =>
      (member.countries ?? []).map((country) => ({
        country: country.trim().toLowerCase(),
        email: member.email,
      })),
    )
    .find((memberCountry) =>
      countries.some((country) => country.toLowerCase() === memberCountry.country),
    );
  if (conflictOwner) {
    const country = countries.find(
      (item) => item.toLowerCase() === conflictOwner.country,
    );
    return {
      regions: filteredRegions,
      countries: [] as string[],
      error: {
        code: "conflict" as const,
        message: `${country} is already assigned as a country override to ${conflictOwner.email}. Country overrides are exclusive to one active staff member.`,
      },
    };
  }
  return { regions: filteredRegions, countries, error: undefined };
}

function signatureFields(formData: FormData) {
  return {
    displayName: value(formData, "signature_display_name"),
    roleTitle: value(formData, "signature_role_title"),
    email: value(formData, "signature_email").toLowerCase(),
    whatsapp: value(formData, "signature_whatsapp"),
    zalo: value(formData, "signature_zalo"),
    wechat: value(formData, "signature_wechat"),
    enabled: formData.get("signature_enabled") !== "off",
  };
}

export async function createStaff(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  await requireAdmin();
  const email = value(formData, "email").toLowerCase();
  const { regions, countries, error: scopeError } = await parseScope(formData);
  if (!isEmail(email)) return { error: "Enter a valid staff email address." };
  if (regions.length === 0) return { error: "Select at least one region." };
  if (scopeError) return { error: scopeError.message };

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("staff_users")
    .select("id")
    .eq("email", email)
    .maybeSingle();
  if (existing) return { error: "A staff account already exists for this email." };

  const password = generateTempPassword();
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "staff" },
  });
  if (error || !created.user) {
    return { error: `Could not create the staff account: ${error?.message ?? "unknown error"}` };
  }
  const { data: staffRow, error: insertError } = await admin
    .from("staff_users")
    .insert({
      user_id: created.user.id,
      email,
      regions,
      countries,
      active: true,
    })
    .select("id")
    .single();
  if (insertError || !staffRow) {
    await admin.auth.admin.deleteUser(created.user.id).catch(() => undefined);
    return { error: "Could not save the staff account. Please try again." };
  }
  const staffId = (staffRow as { id: string }).id;
  const sigInput = signatureFields(formData);
  const defaultSignature = await getStaffSignature(staffId, email);
  await upsertSignature({
    ownerType: "staff",
    ownerId: staffId,
    displayName: sigInput.displayName || defaultSignature.displayName,
    roleTitle: sigInput.roleTitle || defaultSignature.roleTitle,
    email: sigInput.email || defaultSignature.email,
    whatsapp: sigInput.whatsapp || defaultSignature.whatsapp,
    zalo: sigInput.zalo || defaultSignature.zalo,
    wechat: sigInput.wechat || defaultSignature.wechat,
    enabled: true,
  });
  let emailSent = false;
  try {
    const result = await sendStaffInvite({ to: email, password });
    emailSent = result.sent;
  } catch (error) {
    console.error("Staff invite email error:", error);
  }
  refreshTeamNetwork();
  return {
    email,
    password,
    emailSent,
    staffId,
    message: "Staff account created.",
  };
}

export async function resetStaffPassword(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  await requireAdmin();
  const id = value(formData, "id");
  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_users")
    .select("id, user_id, email")
    .eq("id", id)
    .maybeSingle();
  if (!staff) return { error: "Staff account not found." };
  const row = staff as { id: string; user_id: string; email: string };
  const password = generateTempPassword();
  const { error } = await admin.auth.admin.updateUserById(row.user_id, {
    password,
    email_confirm: true,
  });
  if (error) return { error: `Could not reset password: ${error.message}` };
  let emailSent = false;
  try {
    const result = await sendStaffInvite({
      to: row.email,
      password,
      reset: true,
    });
    emailSent = result.sent;
  } catch (error) {
    console.error("Staff reset email error:", error);
  }
  revalidatePath("/admin/team");
  revalidatePath("/admin/staff");
  return {
    email: row.email,
    password,
    emailSent,
    message: "Password reset.",
  };
}

export async function updateStaffScope(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return;
  const { regions, countries, error: scopeError } = await parseScope(formData, id);
  if (regions.length === 0) redirect(`/admin/team?member=${id}&error=regions`);
  if (scopeError) redirect(`/admin/team?member=${id}&error=${scopeError.code}`);
  const active = formData.get("active") === "on";
  const admin = createAdminClient();
  if (!active) {
    const [enq, mails, events, proposals, payments] = await Promise.all([
      admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", id).in("status", ["new", "in_progress"]),
      admin.from("email_messages").select("id", { count: "exact", head: true }).eq("assigned_staff_id", id).eq("direction", "inbound").is("handled_at", null),
      admin.from("events").select("id", { count: "exact", head: true }).eq("manager_staff_id", id).eq("status", "upcoming"),
      admin.from("event_proposals").select("id", { count: "exact", head: true }).eq("staff_id", id).eq("status", "pending"),
      admin.from("staff_payment_requests").select("id", { count: "exact", head: true }).eq("staff_id", id).eq("status", "pending"),
    ]);
    const open = (enq.count ?? 0) + (mails.count ?? 0) + (events.count ?? 0) + (proposals.count ?? 0) + (payments.count ?? 0);
    if (open > 0) redirect(`/admin/team?member=${id}&error=assigned`);
  }

  // If this staff member has a published public profile, changing their coverage must not
  // create overlapping countries with another published manager or uncovered hub regions.
  if (active) {
    const [{ data: staffRow }, { data: profile }, { data: activeStaffRows }] = await Promise.all([
      admin.from("staff_users").select("id, user_id, email, regions, countries, active, created_at").eq("id", id).maybeSingle(),
      admin.from("staff_public_profiles").select("staff_id, is_published").eq("staff_id", id).maybeSingle(),
      admin.from("staff_users").select("id, user_id, email, regions, countries, active, created_at").eq("active", true),
    ]);
    const isPublished = Boolean((profile as { is_published?: boolean } | null)?.is_published);
    if (staffRow && isPublished) {
      const current = staffRow as StaffAccount;
      const candidate: StaffAccount = {
        ...current,
        regions,
        countries,
        active: true,
      };
      const allActive = [
        ...((activeStaffRows ?? []) as StaffAccount[]).filter((member) => member.id !== id),
        candidate,
      ];
      const markets = await getMarketCountries();
      const scope = effectiveScopeForStaff(candidate, allActive);
      const codes = coveredCountryCodes(scope, markets);
      const [{ data: otherProfiles }, shippingLocations] = await Promise.all([
        admin
          .from("staff_public_profiles")
          .select("staff_id")
          .eq("is_published", true)
          .neq("staff_id", id),
        getShippingLocations(true),
      ]);
      const otherIds = ((otherProfiles ?? []) as { staff_id: string }[]).map((row) => row.staff_id);
      for (const other of allActive) {
        if (other.id === id || !otherIds.includes(other.id)) continue;
        const otherScope = effectiveScopeForStaff(other, allActive);
        const shared = codes.filter((code) =>
          coveredCountryCodes(otherScope, markets).includes(code),
        );
        if (shared.length > 0) {
          redirect(`/admin/team?member=${id}&error=overlap`);
        }
      }
      const missingHub = codes.some((code) => {
        const market = markets.find((country) => country.code === code);
        return !market || !resolveShippingLocation(shippingLocations, market.region_code, market.name);
      });
      if (missingHub) redirect(`/admin/team?member=${id}&error=hubs`);
    }
  }

  const { error } = await admin
    .from("staff_users")
    .update({ regions, countries, active })
    .eq("id", id);
  if (error) {
    console.error("Failed to update staff scope:", error.message);
    redirect(`/admin/team?member=${id}&error=save`);
  }
  refreshTeamNetwork();
  redirect(`/admin/team?member=${id}&updated=1#access`);
}

export async function deleteStaff(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return;
  const admin = createAdminClient();
  const [enq, mails, events, proposals, payments] = await Promise.all([
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", id),
    admin.from("email_messages").select("id", { count: "exact", head: true }).eq("assigned_staff_id", id),
    admin.from("events").select("id", { count: "exact", head: true }).eq("manager_staff_id", id),
    admin.from("event_proposals").select("id", { count: "exact", head: true }).eq("staff_id", id),
    admin.from("staff_payment_requests").select("id", { count: "exact", head: true }).eq("staff_id", id),
  ]);
  const open = (enq.count ?? 0) + (mails.count ?? 0) + (events.count ?? 0) + (proposals.count ?? 0) + (payments.count ?? 0);
  if (open > 0) redirect(`/admin/team?member=${id}&error=assigned`);
  const [{ data: staff }, { data: profile }] = await Promise.all([
    admin.from("staff_users").select("user_id").eq("id", id).maybeSingle(),
    admin.from("staff_public_profiles").select("photo_url").eq("staff_id", id).maybeSingle(),
  ]);
  const { error } = await admin.from("staff_users").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete staff:", error.message);
    redirect(`/admin/team?member=${id}&error=save`);
  }
  await admin.from("email_signatures").delete().eq("owner_type", "staff").eq("owner_id", id);
  const photoUrl = (profile as { photo_url?: string | null } | null)?.photo_url;
  if (photoUrl) await deleteMediaUrls([photoUrl]).catch(() => undefined);
  const userId = (staff as { user_id?: string } | null)?.user_id;
  if (userId) {
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
  }
  refreshTeamNetwork();
  redirect("/admin/team?tab=people&deleted=1");
}
