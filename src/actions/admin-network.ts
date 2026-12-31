"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMarketCountries } from "@/lib/event-pricing";
import { effectiveScopeForStaff, coveredCountryCodes } from "@/lib/network";
import type { StaffAccount } from "@/lib/auth";
import type { NetworkCountryStatus } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function refreshNetwork() {
  revalidateTag("network", "max");
  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePublicContent();
  revalidatePath("/admin/team");
  void notifyIndexNowPaths(["/", "/brands"]);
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
    redirect("/admin/team?tab=recruiting&country_error=code#recruiting");
  }
  const supabase = createAdminClient();
  const { data: activeStaff } = await supabase
    .from("staff_users")
    .select("id, user_id, email, regions, countries, active, created_at")
    .eq("active", true);
  const markets = await getMarketCountries();
  const market = markets.find((country) => country.code === countryCode);
  if (!market) redirect("/admin/team?tab=recruiting&country_error=country#recruiting");
  const active = (activeStaff ?? []) as StaffAccount[];
  const activeCodes = active.flatMap((staff) =>
    coveredCountryCodes(effectiveScopeForStaff(staff, active), markets),
  );
  if (activeCodes.includes(countryCode)) {
    redirect("/admin/team?tab=recruiting&country_error=active#recruiting");
  }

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
    console.error("Failed to save recruiting country:", error.message);
    redirect("/admin/team?tab=recruiting&country_error=save#recruiting");
  }
  refreshNetwork();
  redirect("/admin/team?tab=recruiting&country_saved=1#recruiting");
}

export async function deleteNetworkCountry(formData: FormData): Promise<void> {
  await requireAdmin();
  const countryCode = value(formData, "country_code").toUpperCase();
  if (!countryCode) return;
  const supabase = createAdminClient();
  const { error } = await supabase.from("network_countries").delete().eq("country_code", countryCode);
  if (error) {
    console.error("Failed to delete recruiting country:", error.message);
    redirect("/admin/team?tab=recruiting&country_error=save#recruiting");
  }
  refreshNetwork();
  redirect("/admin/team?tab=recruiting&country_deleted=1#recruiting");
}
