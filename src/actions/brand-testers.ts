"use server";

import { revalidatePath } from "next/cache";
import { requireBrand } from "@/lib/brand-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function toggleTesterPurchase(formData: FormData): Promise<void> {
  const { user, brand } = await requireBrand();
  const testerId = String(formData.get("tester_id") ?? "").trim();
  if (!testerId) return;
  const admin = createAdminClient();
  const { data: test } = await admin
    .from("tester_tests")
    .select("id")
    .eq("tester_id", testerId)
    .eq("brand_id", brand.id)
    .limit(1)
    .maybeSingle();
  if (!test) return;

  const { data: existing } = await admin
    .from("tester_brand_flags")
    .select("made_purchase")
    .eq("tester_id", testerId)
    .eq("brand_id", brand.id)
    .maybeSingle();
  const next = !(existing as { made_purchase?: boolean } | null)?.made_purchase;
  const { error } = await admin.from("tester_brand_flags").upsert(
    {
      tester_id: testerId,
      brand_id: brand.id,
      made_purchase: next,
      updated_by_email: user.email ?? brand.contact_email ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "tester_id,brand_id" },
  );
  if (error) {
    console.error("Failed to update tester purchase flag:", error.message);
  }
  revalidatePath("/brand-portal/testers");
  revalidatePath("/brand-portal");
}
