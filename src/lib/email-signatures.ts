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
  phone: string;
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
      phone: clean(row.phone, 60),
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
    phone: settings.whatsappNumber ?? "",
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
      phone: clean(row.phone, 60),
      enabled: row.enabled !== false,
    };
  }
  return {
    ownerType: "staff",
    ownerId: staffId,
    displayName: titleFromEmail(staffEmail),
    roleTitle: "Tour Staff",
    email: CONTACT_EMAIL,
    phone: "",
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
  phone,
  enabled,
}: {
  ownerType: "admin" | "staff";
  ownerId: string;
  displayName: string;
  roleTitle?: string | null;
  email?: string | null;
  phone?: string | null;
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
      phone: clean(phone, 60) || null,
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
