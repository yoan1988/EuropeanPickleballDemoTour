"use server";

import { redirect } from "next/navigation";
import { createSupabaseAuthClient } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type BrandLoginState = { error?: string };

export async function brandSignInAction(
  _prevState: BrandLoginState,
  formData: FormData,
): Promise<BrandLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Please enter your email and password." };
  }

  const supabase = await createSupabaseAuthClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) {
    return { error: "Invalid email or password." };
  }

  const admin = createAdminClient();
  const { data: link } = await admin
    .from("brand_users")
    .select("brand_id, email")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!link) {
    await supabase.auth.signOut();
    return { error: "This account is not linked to a brand portal." };
  }
  const linkRow = link as { brand_id: string; email: string };
  if (linkRow.email.trim().toLowerCase() !== email) {
    await supabase.auth.signOut();
    return { error: "This account is not linked to a brand portal." };
  }
  const { data: brand } = await admin
    .from("brands")
    .select("id")
    .eq("id", linkRow.brand_id)
    .maybeSingle();
  if (!brand) {
    await supabase.auth.signOut();
    return { error: "This brand portal no longer exists." };
  }

  redirect("/brand-portal");
}

export async function brandSignOutAction(): Promise<void> {
  const supabase = await createSupabaseAuthClient();
  await supabase.auth.signOut();
  redirect("/brand-portal/login");
}
