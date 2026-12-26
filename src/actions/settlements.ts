"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEventSettlements } from "@/lib/settlements";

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
  if (!eventId) redirect("/admin/accounting?settlement_error=event");
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement) redirect("/admin/accounting?settlement_error=event");
  if (!settlement.ready) redirect(`/admin/accounting?settlement_error=not_ready&event=${eventId}`);
  const admin = createAdminClient();
  const { error } = await admin
    .from("events")
    .update({ settlement_status: "ready", updated_at: new Date().toISOString() })
    .eq("id", eventId)
    .neq("settlement_status", "paid");
  if (error) {
    console.error("Failed to mark settlement ready:", error.message);
    redirect(`/admin/accounting?settlement_error=save&event=${eventId}`);
  }
  revalidateSettlements();
  redirect(`/admin/accounting?settlement_ready=1&event=${eventId}`);
}

export async function markSettlementPaid(formData: FormData): Promise<void> {
  await requireAdmin();
  const eventId = value(formData, "event_id");
  if (!eventId) redirect("/admin/accounting?settlement_error=event");
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement) redirect("/admin/accounting?settlement_error=event");
  if (settlement.storedStatus === "paid") redirect(`/admin/accounting?event=${eventId}`);
  if (!settlement.ready || settlement.storedStatus !== "ready") {
    redirect(`/admin/accounting?settlement_error=not_ready&event=${eventId}`);
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("events")
    .update({
      settlement_status: "paid",
      settlement_paid_at: now,
      staff_payout_amount_cents: settlement.staffTotalPayoutCents,
      company_share_cents: settlement.companyShareCents,
      updated_at: now,
    })
    .eq("id", eventId)
    .eq("settlement_status", "ready");
  if (error) {
    console.error("Failed to mark settlement paid:", error.message);
    redirect(`/admin/accounting?settlement_error=save&event=${eventId}`);
  }
  revalidateSettlements();
  redirect(`/admin/accounting?settlement_paid=1&event=${eventId}`);
}
