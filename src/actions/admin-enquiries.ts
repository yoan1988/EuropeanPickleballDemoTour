"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EnquiryStatus } from "@/lib/types";

const STATUSES: EnquiryStatus[] = ["new", "read", "contacted"];

export async function updateEnquiryStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as EnquiryStatus;
  if (!id || !STATUSES.includes(status)) return;

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("enquiries")
    .update({ status })
    .eq("id", id);
  if (error) console.error("Failed to update enquiry status:", error.message);

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}

export async function deleteEnquiry(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = createAdminClient();
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) console.error("Failed to delete enquiry:", error.message);

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}
