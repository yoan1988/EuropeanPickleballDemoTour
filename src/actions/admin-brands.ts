"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ensureBrandPortalAccount,
  generateTempPassword,
  getBrandPortalAccount,
} from "@/lib/brand-portal";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import { getSettings } from "@/lib/data";
import {
  sendAdminBrandPortalCreated,
  sendBrandPasswordResetEmail,
  sendBrandPortalInvite,
} from "@/lib/email";
import { isEmail, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import { slugify } from "@/lib/slug";
import type { BrandFormState, BrandPasswordState } from "@/lib/types";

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
  const description = value(formData, "description");
  const contactEmail = value(formData, "contact_email").toLowerCase();
  const rawWebsite = value(formData, "website_url");
  const legalName = value(formData, "legal_name");
  const vatNumber = value(formData, "vat_number");
  const billingAddress = value(formData, "billing_address");
  const billingCity = value(formData, "billing_city");
  const billingPostalCode = value(formData, "billing_postal_code");
  const billingCountry = value(formData, "billing_country");
  const registrationNumber = value(formData, "registration_number");
  const billingContactName = value(formData, "billing_contact_name");
  const billingEmail = value(formData, "billing_email").toLowerCase();
  const visible = formData.get("visible") === "on";
  const removeLogo = formData.get("remove_logo") === "yes";
  const logoFile = formData.get("logo");

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Brand name is required.";
  if (!contactEmail || !isEmail(contactEmail)) {
    fieldErrors.contact_email =
      "A valid contact email is required to create the private brand portal.";
  }
  if (description.length > 4000) fieldErrors.description = "Description is too long.";
  if (legalName.length < 2) fieldErrors.legal_name = "Legal entity name is required for invoicing.";
  if (billingAddress.length < 2) fieldErrors.billing_address = "Billing address is required for invoicing.";
  if (billingCity.length < 2) fieldErrors.billing_city = "Billing city is required for invoicing.";
  if (billingCountry.length < 2) fieldErrors.billing_country = "Billing country is required for invoicing.";
  if (billingEmail && !isEmail(billingEmail)) fieldErrors.billing_email = "Enter a valid billing email.";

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
  let existing: { logo_url: string | null; locale?: string | null } | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("brands")
      .select("logo_url, locale")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return { error: "Brand not found." };
    existing = data as { logo_url: string | null; locale?: string | null };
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

  let brandId = id;
  let slug: string | undefined;
  if (!id) {
    const base = slugify(name);
    let candidate = base;
    let suffix = 2;
    for (;;) {
      const { data: clash } = await supabase
        .from("brands")
        .select("id")
        .eq("slug", candidate)
        .maybeSingle();
      if (!clash) break;
      candidate = `${base}-${suffix++}`;
    }
    slug = candidate;
  }
  const payload = {
    name,
    ...(slug ? { slug } : {}),
    description: description || null,
    contact_email: contactEmail,
    legal_name: legalName.slice(0, 200),
    vat_number: vatNumber ? vatNumber.slice(0, 80) : null,
    billing_address: billingAddress.slice(0, 300),
    billing_city: billingCity.slice(0, 120),
    billing_postal_code: billingPostalCode ? billingPostalCode.slice(0, 40) : null,
    billing_country: billingCountry.slice(0, 120),
    registration_number: registrationNumber ? registrationNumber.slice(0, 80) : null,
    billing_contact_name: billingContactName ? billingContactName.slice(0, 160) : null,
    billing_email: billingEmail || null,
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
    if (existing?.logo_url && existing.logo_url !== logoUrl) {
      await deleteMediaUrls([existing.logo_url]).catch(() => undefined);
    }
  } else {
    const { data: maxRow } = await supabase
      .from("brands")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextSort = ((maxRow as { sort_order: number } | null)?.sort_order ?? -1) + 1;

    const { data: inserted, error } = await supabase
      .from("brands")
      .insert({ ...payload, sort_order: nextSort })
      .select("id")
      .single();
    if (error || !inserted) {
      console.error("Failed to create brand:", error.message);
      return { error: "Could not create the brand. Please try again." };
    }
    brandId = (inserted as { id: string }).id;
  }

  const portal = await ensureBrandPortalAccount({
    brandId,
    brandName: name,
    email: contactEmail,
  });

  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePath("/admin/brands");
  revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);

  if ("error" in portal) {
    return {
      success: true,
      brandId,
      portalError: portal.error,
    };
  }

  let portalWithEmail = portal;
  try {
    const locale = existing?.locale || "en";
    if (portal.password) {
      const sent = await sendBrandPortalInvite({
        to: portal.email,
        brandName: name,
        email: portal.email,
        password: portal.password,
        locale,
      });
      portalWithEmail = { ...portal, emailSent: sent.sent };
    }
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (portal.created && recipient) {
      await sendAdminBrandPortalCreated({
        brandName: name,
        brandId,
        email: portal.email,
        recipient,
      });
    }
  } catch (emailError) {
    console.error("Brand portal email error:", emailError);
  }

  return {
    success: true,
    brandId,
    portal: portalWithEmail,
  };
}

export async function deleteBrand(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/brands");
  const supabase = createAdminClient();
  const [{ data: brandData }, { data: linkData }, { data: productsData }, invoices, refunds, stock, submissions] = await Promise.all([
    supabase.from("brands").select("logo_url").eq("id", id).maybeSingle(),
    supabase.from("brand_users").select("user_id").eq("brand_id", id),
    supabase.from("brand_products").select("image_url, image_urls").eq("brand_id", id),
    supabase.from("brand_invoices").select("id", { count: "exact", head: true }).eq("brand_id", id),
    supabase.from("brand_refunds").select("id", { count: "exact", head: true }).eq("brand_id", id),
    supabase.from("brand_stock_receipts").select("id", { count: "exact", head: true }).eq("brand_id", id),
    supabase.from("brand_submissions").select("id", { count: "exact", head: true }).eq("brand_id", id).eq("status", "pending"),
  ]);
  if ((invoices.count ?? 0) + (refunds.count ?? 0) + (stock.count ?? 0) + (submissions.count ?? 0) > 0) {
    redirect("/admin/brands?error=in_use");
  }
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete brand:", error.message);
    redirect("/admin/brands?error=delete");
  }
  const mediaUrls: Array<string | null | undefined> = [
    (brandData as { logo_url?: string | null } | null)?.logo_url,
  ];
  for (const product of (productsData ?? []) as { image_url: string | null; image_urls: string[] | null }[]) {
    mediaUrls.push(product.image_url, ...(product.image_urls ?? []));
  }
  await deleteMediaUrls(mediaUrls).catch(() => undefined);
  for (const link of (linkData ?? []) as { user_id: string }[]) {
    await supabase.auth.admin.deleteUser(link.user_id).catch(() => undefined);
  }
  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePath("/admin/brands");
  revalidatePath("/admin/approvals");
  await notifyIndexNowPaths(["/", "/brands"]);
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

  const row = data as { visible: boolean };
  if (!row.visible) {
    const { data: brand } = await supabase.from("brands").select("logo_url").eq("id", id).maybeSingle();
    if (!brand || !(brand as { logo_url: string | null }).logo_url) {
      redirect("/admin/brands?error=logo");
    }
  }
  const { error } = await supabase
    .from("brands")
    .update({
      visible: !row.visible,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to update brand visibility:", error.message);
    redirect("/admin/brands?error=save");
  }

  revalidatePath("/");
  revalidatePath("/brands");
  revalidatePath("/admin/brands");
  await notifyIndexNowPaths(["/", "/brands"]);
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
  await notifyIndexNowPaths(["/", "/brands"]);
}

export async function addDemoPaddle(formData: FormData): Promise<void> {
  await requireAdmin();
  const brandId = String(formData.get("brand_id") ?? "");
  const modelName = String(formData.get("model_name") ?? "").trim();
  if (!brandId || modelName.length < 2) return;

  const supabase = createAdminClient();
  const { error } = await supabase.from("demo_paddles").insert({
    brand_id: brandId,
    model_name: modelName.slice(0, 140),
  });
  if (error) console.error("Failed to add demo paddle:", error.message);

  revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);
}

export async function deleteDemoPaddle(formData: FormData): Promise<void> {
  await requireAdmin();
  const brandId = String(formData.get("brand_id") ?? "");
  const paddleId = String(formData.get("demo_paddle_id") ?? "");
  if (!brandId || !paddleId) return;

  const supabase = createAdminClient();
  const { data: product } = await supabase
    .from("brand_products")
    .select("id")
    .eq("demo_paddle_id", paddleId)
    .limit(1)
    .maybeSingle();
  if (product) return;

  const { data: pending } = await supabase
    .from("brand_submissions")
    .select("payload")
    .eq("brand_id", brandId)
    .eq("type", "product_create")
    .eq("status", "pending");
  const usedInPending = ((pending ?? []) as { payload: Record<string, unknown> }[]).some(
    (row) => row.payload?.demo_paddle_id === paddleId,
  );
  if (usedInPending) return;

  const { error } = await supabase
    .from("demo_paddles")
    .delete()
    .eq("id", paddleId)
    .eq("brand_id", brandId);
  if (error) console.error("Failed to delete demo paddle:", error.message);

  revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);
}

export async function resetBrandPortalPassword(
  _prevState: BrandPasswordState,
  formData: FormData,
): Promise<BrandPasswordState> {
  await requireAdmin();
  const brandId = value(formData, "brand_id");
  if (!brandId) return { error: "Brand not found." };

  const supabase = createAdminClient();
  const { data: brand } = await supabase
    .from("brands")
    .select("id, name, contact_email, locale")
    .eq("id", brandId)
    .maybeSingle();
  if (!brand) return { error: "Brand not found." };
  const brandRow = brand as {
    id: string;
    name: string;
    contact_email: string | null;
    locale: string | null;
  };
  if (!brandRow.contact_email) {
    return {
      error: "Add and save a brand contact email first to create its portal account.",
    };
  }
  const email = brandRow.contact_email.trim().toLowerCase();
  const password = generateTempPassword();
  const existing = await getBrandPortalAccount(brandId);

  if (existing) {
    const { error } = await supabase.auth.admin.updateUserById(
      existing.user_id,
      {
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "brand", brand_id: brandId },
      },
    );
    if (error) {
      return { error: `Could not update the portal password: ${error.message}` };
    }
    if (existing.email.toLowerCase() !== email) {
      await supabase
        .from("brand_users")
        .update({ email })
        .eq("id", existing.id);
    }
    revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);
    try {
      await sendBrandPasswordResetEmail({
        to: email,
        brandName: brandRow.name,
        password,
        locale: brandRow.locale || "en",
      });
    } catch (emailError) {
      console.error("Password reset email error:", emailError);
    }
    return { success: true, email, password };
  }

  const result = await ensureBrandPortalAccount({
    brandId,
    brandName: brandRow.name,
    email,
  });
  if ("error" in result) return { error: result.error };
  revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);
  try {
    await sendBrandPasswordResetEmail({
      to: result.email,
      brandName: brandRow.name,
      password: result.password ?? password,
      locale: brandRow.locale || "en",
    });
  } catch (emailError) {
    console.error("Password reset email error:", emailError);
  }
  return {
    success: true,
    email: result.email,
    password: result.password ?? password,
  };
}
