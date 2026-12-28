"use server";

import { revalidatePath } from "next/cache";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveUiTranslation(formData: FormData): Promise<void> {
  await requireAdmin();
  const key = text(formData, "key");
  const locale = text(formData, "locale");
  const value = String(formData.get("value") ?? "");
  if (!key || !locale || !value.trim()) return;
  const admin = createAdminClient();
  const { error } = await admin
    .from("ui_translations")
    .upsert({ key, locale, value, updated_at: new Date().toISOString() }, {
      onConflict: "key,locale",
    });
  if (error) console.error("Failed to update UI translation:", error.message);
  revalidatePath("/admin/translations");
  revalidatePath(`/${locale}`, "layout");
  revalidatePublicContent();
  void notifyIndexNowPaths(["/", "/brands", "/privacy", "/cookies"]);
}

export async function saveContentTranslation(formData: FormData): Promise<void> {
  await requireAdmin();
  const entityType = text(formData, "entity_type");
  const entityId = text(formData, "entity_id");
  const field = text(formData, "field");
  const locale = text(formData, "locale");
  const value = String(formData.get("value") ?? "");
  if (!entityType || !entityId || !field || !locale || !value.trim()) return;
  const admin = createAdminClient();
  const { error } = await admin
    .from("content_translations")
    .upsert(
      {
        entity_type: entityType,
        entity_id: entityId,
        field,
        locale,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "entity_type,entity_id,field,locale" },
    );
  if (error) console.error("Failed to update content translation:", error.message);
  revalidatePath("/admin/translations");
  revalidatePath(`/${locale}`, "layout");
  revalidatePublicContent();
  void notifyIndexNowPaths(["/", "/brands", "/privacy", "/cookies"]);
}
