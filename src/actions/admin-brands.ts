"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadImage } from "@/lib/uploads";
import { isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { BrandFormState } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function saveBrand(
  _prevState: BrandFormState,
  formData: FormData,
): Promise<BrandFormState> {
  await requireAdmin();

  const id = value(formData, "id");
  const name = value(formData, "name");
  const rawWebsite = value(formData, "website_url");
  const visible = formData.get("visible") === "on";
  const removeLogo = formData.get("remove_logo") === "yes";
  const logoFile = formData.get("logo");

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Brand name is required.";

  let websiteUrl: string | null = null;
  if (rawWebsite) {
    websiteUrl = normalizeUrl(rawWebsite);
    if (!isValidHttpUrl(websiteUrl)) {
      fieldErrors.website_url = "Enter a valid URL (https://…).";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const supabase = createAdminClient();
  let existing: { logo_url: string | null } | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("brands")
      .select("logo_url")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return { error: "Brand not found." };
    existing = data as { logo_url: string | null };
  }

  let logoUrl: string | null = removeLogo ? null : (existing?.logo_url ?? null);
  if (logoFile instanceof File && logoFile.size > 0) {
    const upload = await uploadImage(logoFile, "brands");
    if (upload.error) return { error: upload.error };
    logoUrl = upload.url ?? logoUrl;
  }

  if (visible && !logoUrl) {
    return {
      error:
        "A logo is required for a brand displayed on the website. Upload a logo or hide the brand.",
      fieldErrors: { logo: "Upload a logo to display this brand on the site." },
    };
  }

  const payload = {
    name,
    website_url: websiteUrl,
    logo_url: logoUrl,
    visible,
    updated_at: new Date().toISOString(),
  };

  if (id) {
    const { error } = await supabase.from("brands").update(payload).eq("id", id);
    if (error) {
      console.error("Failed to update brand:", error.message);
      return { error: "Could not save the brand. Please try again." };
    }
  } else {
    const { data: maxRow } = await supabase
      .from("brands")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextSort = ((maxRow as { sort_order: number } | null)?.sort_order ?? -1) + 1;

    const { error } = await supabase
      .from("brands")
      .insert({ ...payload, sort_order: nextSort });
    if (error) {
      console.error("Failed to create brand:", error.message);
      return { error: "Could not create the brand. Please try again." };
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/brands");
  redirect("/admin/brands?saved=1");
}

export async function deleteBrand(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = createAdminClient();
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) console.error("Failed to delete brand:", error.message);

  revalidatePath("/");
  revalidatePath("/admin/brands");
  redirect("/admin/brands?deleted=1");
}

export async function toggleBrandVisibility(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("brands")
    .select("visible")
    .eq("id", id)
    .maybeSingle();
  if (!data) return;

  await supabase
    .from("brands")
    .update({ visible: !(data as { visible: boolean }).visible, updated_at: new Date().toISOString() })
    .eq("id", id);

  revalidatePath("/");
  revalidatePath("/admin/brands");
}

export async function moveBrand(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (!id || !["up", "down"].includes(direction)) return;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("brands")
    .select("id")
    .order("sort_order", { ascending: true });
  if (error || !data) return;

  const items = data as { id: string }[];
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  await Promise.all(
    reordered.map((item, orderIndex) =>
      supabase.from("brands").update({ sort_order: orderIndex }).eq("id", item.id),
    ),
  );

  revalidatePath("/");
  revalidatePath("/admin/brands");
}
