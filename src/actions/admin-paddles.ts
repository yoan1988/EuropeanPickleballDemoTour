"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteMediaUrls, mediaPathFromUrl, uploadImage } from "@/lib/uploads";
import { SPEC_FIELDS } from "@/lib/specs";
import { normalizePlayStyle, type AdminPaddleFormState } from "@/lib/paddles";
import { isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import { normalizeFeatureListHtml, richTextToPlain, sanitizeRichText } from "@/lib/rich-text";
import { revalidatePublicContent } from "@/lib/revalidate-public";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function updateAdminPaddle(
  _prevState: AdminPaddleFormState,
  formData: FormData,
): Promise<AdminPaddleFormState> {
  await requireAdmin();
  const admin = createAdminClient();
  const productId = value(formData, "product_id");
  if (!productId) return { error: "Paddle not found." };

  const { data: existing, error: existingError } = await admin
    .from("brand_products")
    .select("id, image_urls, image_url")
    .eq("id", productId)
    .maybeSingle();
  if (existingError || !existing) return { error: "Paddle not found." };
  const current = existing as { id: string; image_urls: string[] | null; image_url: string | null };

  const name = value(formData, "name");
  const playStyle = normalizePlayStyle(value(formData, "play_style"));
  const description = sanitizeRichText(String(formData.get("description") ?? ""));
  const features = normalizeFeatureListHtml(String(formData.get("features") ?? ""));
  const rawProductUrl = value(formData, "product_url");

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Paddle model name is required.";
  if (!playStyle) fieldErrors.play_style = "Select the primary playing style.";
  if (richTextToPlain(description).length === 0) {
    fieldErrors.description = "Description is required.";
  } else if (richTextToPlain(description).length > 400) {
    fieldErrors.description = "Description is limited to 400 characters.";
  }
  if (richTextToPlain(features).length > 1500) {
    fieldErrors.features = "Technologies and features are limited to 1,500 characters.";
  }

  const specifications: Record<string, string> = {};
  for (const field of SPEC_FIELDS) {
    const specValue = value(formData, `spec_${field.key}`);
    if (specValue.length > 160) fieldErrors[`spec_${field.key}`] = "Maximum 160 characters.";
    else if (specValue) specifications[field.key] = specValue;
  }

  let productUrl: string | null = null;
  if (rawProductUrl) {
    productUrl = normalizeUrl(rawProductUrl);
    if (!isValidHttpUrl(productUrl)) fieldErrors.product_url = "Enter a valid product URL.";
  }

  const keptImages = Array.from(
    new Set(formData.getAll("keep_image").map((item) => String(item)).filter(Boolean)),
  );
  const newImageFiles = formData
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (keptImages.length + newImageFiles.length > 8) {
    fieldErrors.images = "You can upload up to 8 images per paddle.";
  }
  if (keptImages.some((url) => !mediaPathFromUrl(url))) {
    fieldErrors.images = "One or more kept images are invalid.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const uploadedUrls: string[] = [];
  for (const file of newImageFiles) {
    const upload = await uploadImage(file, "brands");
    if (upload.error) {
      await deleteMediaUrls(uploadedUrls).catch(() => undefined);
      return { error: upload.error };
    }
    if (upload.url) uploadedUrls.push(upload.url);
  }
  const imageUrls = [...keptImages, ...uploadedUrls].slice(0, 8);
  const imageUrl = imageUrls[0] ?? null;
  const previousImages = Array.isArray(current.image_urls)
    ? current.image_urls
    : current.image_url
      ? [current.image_url]
      : [];

  const { error } = await admin
    .from("brand_products")
    .update({
      name,
      description: description || null,
      specifications,
      features: features || null,
      image_url: imageUrl,
      image_urls: imageUrls,
      product_url: productUrl,
      play_style: playStyle,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId);
  if (error) {
    await deleteMediaUrls(uploadedUrls).catch(() => undefined);
    return { error: `Could not save paddle: ${error.message}` };
  }

  const removedImages = previousImages.filter((url) => !imageUrls.includes(url));
  if (removedImages.length > 0) {
    await deleteMediaUrls(removedImages).catch(() => undefined);
  }

  revalidatePublicContent();
  revalidatePath("/admin/paddles");
  revalidatePath("/admin/approvals");
  revalidatePath("/brand-portal/products");
  revalidatePath("/brand-portal", "layout");

  const returnToRaw = value(formData, "return_to");
  let returnTo = "/admin/paddles?updated=1";
  if (returnToRaw.startsWith("/admin/paddles") && !returnToRaw.startsWith("//")) {
    const url = new URL(returnToRaw, "https://www.pickleballdemotour.com");
    url.searchParams.set("updated", "1");
    returnTo = `${url.pathname}${url.search}`;
  }
  redirect(returnTo);
}
