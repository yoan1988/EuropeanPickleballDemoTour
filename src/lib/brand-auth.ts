import { redirect } from "next/navigation";
import { createSupabaseAuthClient } from "./supabase/auth";
import { createAdminClient } from "./supabase/admin";
import type { Brand } from "./types";

export async function getCurrentBrandContext(): Promise<{
  user: { id: string; email?: string | null };
  brand: Brand;
} | null> {
  const supabase = await createSupabaseAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data: link } = await admin
    .from("brand_users")
    .select("brand_id, email")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!link) return null;
  const row = link as { brand_id: string; email: string };
  if (user.email && row.email.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
    return null;
  }

  const { data: brand } = await admin
    .from("brands")
    .select("*")
    .eq("id", row.brand_id)
    .maybeSingle();
  if (!brand) return null;

  return {
    user: { id: user.id, email: user.email },
    brand: brand as Brand,
  };
}

export async function requireBrand() {
  const context = await getCurrentBrandContext();
  if (!context) redirect("/brand-portal/login");
  return context;
}
