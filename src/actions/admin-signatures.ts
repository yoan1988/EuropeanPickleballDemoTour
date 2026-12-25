"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getAdminSignature, upsertSignature } from "@/lib/email-signatures";
import { isEmail } from "@/lib/validation";

export interface SignatureFormState {
  success?: boolean;
  error?: string;
  message?: string;
}

export async function saveAdminSignature(
  _prevState: SignatureFormState,
  formData: FormData,
): Promise<SignatureFormState> {
  const user = await requireAdmin();
  const emailAccount = (user.email ?? "").toLowerCase();
  if (!emailAccount) return { error: "Admin account email could not be resolved." };
  const displayName = String(formData.get("display_name") ?? "").trim();
  const roleTitle = String(formData.get("role_title") ?? "").trim();
  const shownEmail = String(formData.get("email") ?? "").trim().toLowerCase();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const zalo = String(formData.get("zalo") ?? "").trim();
  const wechat = String(formData.get("wechat") ?? "").trim();
  const enabled = formData.get("enabled") === "on";
  if (displayName.length < 2 || displayName.length > 120) {
    return { error: "Display name is required (max 120 characters)." };
  }
  if (roleTitle.length > 120 || whatsapp.length > 80 || zalo.length > 80 || wechat.length > 80) {
    return { error: "Role/title or contact details are too long." };
  }
  if (shownEmail && !isEmail(shownEmail)) {
    return { error: "Enter a valid email address for the signature." };
  }
  const result = await upsertSignature({
    ownerType: "admin",
    ownerId: emailAccount,
    displayName,
    roleTitle,
    email: shownEmail || (await getAdminSignature(emailAccount)).email,
    whatsapp,
    zalo,
    wechat,
    enabled,
  });
  if (result.error) return { error: result.error };
  revalidatePath("/admin/settings");
  return { success: true, message: "Admin email signature saved." };
}
