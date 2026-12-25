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

export interface StaffActionState {
  error?: string;
  email?: string;
  password?: string;
  emailSent?: boolean;
  message?: string;
}

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function parseScope(formData: FormData) {
  const regions = Array.from(
    new Set(formData.getAll("regions").map((item) => String(item)).filter(Boolean)),
  );
  const validRegions = await getRegions();
  const validCodes = new Set(validRegions.map((region) => region.code));
  const filteredRegions = regions.filter((code) => validCodes.has(code));
  const countries = Array.from(
    new Set(
      value(formData, "countries")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
  return { regions: filteredRegions, countries };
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
  const { regions, countries } = await parseScope(formData);
  if (!isEmail(email)) return { error: "Enter a valid staff email address." };
  if (regions.length === 0) return { error: "Select at least one region." };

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
  revalidatePath("/admin/staff");
  return {
    email,
    password,
    emailSent,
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
  const { regions, countries } = await parseScope(formData);
  if (regions.length === 0) redirect("/admin/staff?error=regions");
  const active = formData.get("active") === "on";
  const admin = createAdminClient();
  const { error } = await admin
    .from("staff_users")
    .update({ regions, countries, active })
    .eq("id", id);
  if (error) {
    console.error("Failed to update staff scope:", error.message);
    redirect("/admin/staff?error=save");
  }
  const { data: staffRow } = await admin.from("staff_users").select("id, email").eq("id", id).maybeSingle();
  if (staffRow) {
    const row = staffRow as { id: string; email: string };
    const sigInput = signatureFields(formData);
    const current = await getStaffSignature(row.id, row.email);
    await upsertSignature({
      ownerType: "staff",
      ownerId: row.id,
      displayName: sigInput.displayName || current.displayName,
      roleTitle: sigInput.roleTitle || current.roleTitle,
      email: sigInput.email || current.email,
      whatsapp: sigInput.whatsapp || current.whatsapp,
      zalo: sigInput.zalo || current.zalo,
      wechat: sigInput.wechat || current.wechat,
      enabled: formData.has("signature_enabled") ? formData.get("signature_enabled") === "on" : current.enabled,
    });
  }
  revalidatePath("/admin/staff");
  redirect("/admin/staff?updated=1");
}

export async function deleteStaff(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) return;
  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_users")
    .select("user_id")
    .eq("id", id)
    .maybeSingle();
  const { error } = await admin.from("staff_users").delete().eq("id", id);
  if (error) console.error("Failed to delete staff:", error.message);
  await admin.from("email_signatures").delete().eq("owner_type", "staff").eq("owner_id", id);
  const userId = (staff as { user_id?: string } | null)?.user_id;
  if (userId) {
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
  }
  revalidatePath("/admin/staff");
}
