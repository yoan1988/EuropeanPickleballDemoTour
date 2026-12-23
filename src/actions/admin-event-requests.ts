"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUSES = ["requested", "invoiced", "paid"] as const;
type RequestStatus = (typeof STATUSES)[number];

export async function updateEventRequestStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as RequestStatus;
  if (!id || !STATUSES.includes(status)) return;
  const admin = createAdminClient();
  const { error } = await admin
    .from("brand_event_requests")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error("Failed to update event request:", error.message);
  revalidatePath("/admin/event-requests");
  revalidatePath("/brand-portal/schedule");
}
