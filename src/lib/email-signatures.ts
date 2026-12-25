import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import type { AdminContext } from "@/lib/auth";
import { CONTACT_EMAIL } from "@/lib/site";

export interface EmailSignature {
  ownerType: "admin" | "staff";
  ownerId: string;
  displayName: string;
  roleTitle: string;
  email: string;
  whatsapp: string;
  zalo: string;
  wechat: string;
  enabled: boolean;
}

function clean(value: unknown, max = 160): string {
  return String(value ?? "").trim().slice(0, max);
}

function titleFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local
    .replace(/[._-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Tour Team";
}

export async function getAdminSignature(email: string): Promise<EmailSignature> {
  const ownerId = email.trim().toLowerCase();
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_signatures")
    .select("*")
    .eq("owner_type", "admin")
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (data) {
    const row = data as Record<string, unknown>;
    return {
      ownerType: "admin",
      ownerId,
      displayName: clean(row.display_name),
      roleTitle: clean(row.role_title),
      email: clean(row.email) || CONTACT_EMAIL,
      whatsapp: clean(row.whatsapp, 80),
      zalo: clean(row.zalo, 80),
      wechat: clean(row.wechat, 80),
      enabled: row.enabled !== false,
    };
  }
  const settings = await getSettings();
  return {
    ownerType: "admin",
    ownerId,
    displayName: ownerId === "yoansimons@gmail.com" ? "Yoan Simons" : titleFromEmail(ownerId),
    roleTitle: "Tour Director",
    email: CONTACT_EMAIL,
    whatsapp: settings.whatsappNumber ?? "",
    zalo: "",
    wechat: "",
    enabled: true,
  };
}

export async function getStaffSignature(
  staffId: string,
  staffEmail: string,
): Promise<EmailSignature> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_signatures")
    .select("*")
    .eq("owner_type", "staff")
    .eq("owner_id", staffId)
    .maybeSingle();
  if (data) {
    const row = data as Record<string, unknown>;
    return {
      ownerType: "staff",
      ownerId: staffId,
      displayName: clean(row.display_name),
      roleTitle: clean(row.role_title),
      email: clean(row.email) || CONTACT_EMAIL,
      whatsapp: clean(row.whatsapp, 80),
      zalo: clean(row.zalo, 80),
      wechat: clean(row.wechat, 80),
      enabled: row.enabled !== false,
    };
  }
  return {
    ownerType: "staff",
    ownerId: staffId,
    displayName: titleFromEmail(staffEmail),
    roleTitle: "Tour Staff",
    email: CONTACT_EMAIL,
    whatsapp: "",
    zalo: "",
    wechat: "",
    enabled: true,
  };
}

export async function resolveSignatureForContext(
  context: AdminContext,
): Promise<EmailSignature> {
  if (context.role === "staff" && context.staff) {
    return getStaffSignature(context.staff.id, context.staff.email);
  }
  return getAdminSignature(context.user.email ?? "");
}

export async function upsertSignature({
  ownerType,
  ownerId,
  displayName,
  roleTitle,
  email,
  whatsapp,
  zalo,
  wechat,
  enabled,
}: {
  ownerType: "admin" | "staff";
  ownerId: string;
  displayName: string;
  roleTitle?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  zalo?: string | null;
  wechat?: string | null;
  enabled?: boolean;
}): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("email_signatures").upsert(
    {
      owner_type: ownerType,
      owner_id: ownerId,
      display_name: clean(displayName, 120),
      role_title: clean(roleTitle, 120) || null,
      email: clean(email) || CONTACT_EMAIL,
      whatsapp: clean(whatsapp, 80) || null,
      zalo: clean(zalo, 80) || null,
      wechat: clean(wechat, 80) || null,
      enabled: enabled !== false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "owner_type,owner_id" },
  );
  if (error) {
    console.error("Failed to save email signature:", error.message);
    return { error: "Could not save the email signature." };
  }
  return {};
}
