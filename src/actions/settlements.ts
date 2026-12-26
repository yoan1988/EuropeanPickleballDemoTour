"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEventSettlements } from "@/lib/settlements";
import { syncEventSettlementPaid } from "@/lib/staff-payments";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateSettlements() {
  revalidatePath("/admin/accounting");
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
}

export async function markSettlementReady(formData: FormData): Promise<void> {
  await requireAdmin();
  const eventId = value(formData, "event_id");
  if (!eventId) redirect("/admin/accounting?tab=settlements&settlement_error=event");
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement) redirect("/admin/accounting?tab=settlements&settlement_error=event");
  if (!settlement.ready) redirect(`/admin/accounting?tab=settlements&settlement_error=not_ready&event=${eventId}`);
  const admin = createAdminClient();
  const { error } = await admin
    .from("events")
    .update({ settlement_status: "ready", updated_at: new Date().toISOString() })
    .eq("id", eventId)
    .neq("settlement_status", "paid");
  if (error) {
    console.error("Failed to mark settlement ready:", error.message);
    redirect(`/admin/accounting?tab=settlements&settlement_error=save&event=${eventId}`);
  }
  await syncEventSettlementPaid(eventId);
  const { data: refreshed } = await admin
    .from("events")
    .select("settlement_status")
    .eq("id", eventId)
    .maybeSingle();
  revalidateSettlements();
  if ((refreshed as { settlement_status?: string | null } | null)?.settlement_status === "paid") {
    redirect(`/admin/accounting?tab=settlements&settlement_paid=1&event=${eventId}`);
  }
  redirect(`/admin/accounting?tab=settlements&settlement_ready=1&event=${eventId}`);
}
