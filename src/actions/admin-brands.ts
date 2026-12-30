"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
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
import type { BrandFormState, BrandPasswordState, BrandPortalStage } from "@/lib/types";
import { getBrandReadiness } from "@/lib/brand-onboarding";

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
  const sourceEnquiryId = value(formData, "source_enquiry_id") || null;

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Brand name is required.";
  if (!contactEmail || !isEmail(contactEmail)) {
    fieldErrors.contact_email =
      "A valid contact email is required to create the private brand portal.";
  }
  if (description.length > 4000) fieldErrors.description = "Description is too long.";
  if (legalName && legalName.length < 2) fieldErrors.legal_name = "Legal entity name is too short.";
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
  let existing: {
    logo_url: string | null;
    locale?: string | null;
    portal_stage?: BrandPortalStage | null;
  } | null = null;

  if (id) {
    const { data, error } = await supabase
      .from("brands")
      .select("logo_url, locale, portal_stage")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return { error: "Brand not found." };
    existing = data as {
      logo_url: string | null;
      locale?: string | null;
      portal_stage?: BrandPortalStage | null;
    };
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
    legal_name: legalName ? legalName.slice(0, 200) : null,
    vat_number: vatNumber ? vatNumber.slice(0, 80) : null,
    billing_address: billingAddress ? billingAddress.slice(0, 300) : null,
    billing_city: billingCity ? billingCity.slice(0, 120) : null,
    billing_postal_code: billingPostalCode ? billingPostalCode.slice(0, 40) : null,
    billing_country: billingCountry ? billingCountry.slice(0, 120) : null,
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
      .insert({
        ...payload,
        sort_order: nextSort,
        portal_stage: "draft" satisfies BrandPortalStage,
        source_enquiry_id: sourceEnquiryId,
      })
      .select("id")
      .single();
    if (error || !inserted) {
      console.error("Failed to create brand:", error.message);
      return { error: "Could not create the brand. Please try again." };
    }
    brandId = (inserted as { id: string }).id;
  }

  if (!id && sourceEnquiryId) {
    await supabase
      .from("enquiries")
      .update({ status: "in_progress" })
      .eq("id", sourceEnquiryId)
      .eq("type", "brand")
      .eq("status", "new");
    revalidatePath("/admin/enquiries");
    revalidatePath(`/admin/enquiries/${sourceEnquiryId}`);
  }

  const shouldSyncPortal =
    Boolean(id) && existing?.portal_stage !== "draft" && Boolean(contactEmail);
  const portal = shouldSyncPortal
    ? await ensureBrandPortalAccount({
        brandId,
        brandName: name,
        email: contactEmail,
      })
    : null;

  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/brands");
  revalidatePath("/admin/brands");
  revalidatePath(`/admin/brands/${brandId}`);
  await notifyIndexNowPaths(["/", "/brands"]);

  if (portal && "error" in portal) {
    return {
      success: true,
      brandId,
      portalError: portal.error,
    };
  }

  let portalWithEmail = portal ?? undefined;
  if (portal) {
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
  }

  const showPortal =
    portalWithEmail && (portalWithEmail.password || portalWithEmail.created)
      ? portalWithEmail
      : undefined;
  return {
    success: true,
    brandId,
    portal: showPortal,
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
  revalidatePublicContent();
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
  revalidatePublicContent();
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
  revalidatePublicContent();
  revalidatePath("/admin/brands");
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

export async function openBrandPortal(
  _prevState: BrandPasswordState,
  formData: FormData,
): Promise<BrandPasswordState> {
  await requireAdmin();
  const brandId = value(formData, "brand_id");
  if (!brandId) return { error: "Brand not found." };

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("brands")
    .select(
      "id, name, contact_email, logo_url, description, legal_name, billing_address, billing_city, billing_country, locale, portal_stage",
    )
    .eq("id", brandId)
    .maybeSingle();
  if (!data) return { error: "Brand not found." };
  const brand = data as {
    id: string;
    name: string;
    contact_email: string | null;
    logo_url: string | null;
    description: string | null;
    legal_name: string | null;
    billing_address: string | null;
    billing_city: string | null;
    billing_country: string | null;
    locale: string | null;
    portal_stage: BrandPortalStage | null;
  };
  if (brand.portal_stage && brand.portal_stage !== "draft") {
    return { error: "The brand portal is already open. Change its stage below." };
  }
  const readiness = getBrandReadiness(brand);
  const missing: string[] = [];
  if (!readiness.hasContactEmail) missing.push("a valid contact email");
  if (!readiness.hasLogo) missing.push("a logo");
  if (!readiness.hasDescription) missing.push("a public description (at least 10 characters)");
  if (missing.length > 0) {
    return { error: `Complete the readiness checklist first: add ${missing.join(", ")}.` };
  }

  const result = await ensureBrandPortalAccount({
    brandId,
    brandName: brand.name,
    email: brand.contact_email as string,
  });
  if ("error" in result) return { error: result.error };

  let password = result.password;
  if (!password) {
    const account = await getBrandPortalAccount(brandId);
    if (account) {
      password = generateTempPassword();
      const { error } = await supabase.auth.admin.updateUserById(account.user_id, {
        email: result.email,
        password,
        email_confirm: true,
        app_metadata: { role: "brand", brand_id: brandId },
      });
      if (error) {
        return { error: `Could not prepare the portal password: ${error.message}` };
      }
    }
  }

  const now = new Date().toISOString();
  const { error: stageError } = await supabase
    .from("brands")
    .update({
      portal_stage: "prelaunch",
      portal_opened_at: now,
      updated_at: now,
    })
    .eq("id", brandId);
  if (stageError) {
    return { error: "Could not open the brand portal. Please try again." };
  }

  let emailSent = false;
  if (password) {
    try {
      const sent = await sendBrandPortalInvite({
        to: result.email,
        brandName: brand.name,
        email: result.email,
        password,
        locale: brand.locale || "en",
      });
      emailSent = sent.sent;
    } catch (emailError) {
      console.error("Brand portal invite error:", emailError);
    }
  }

  revalidatePath(`/admin/brands/${brandId}`);
  revalidatePath("/admin/brands");
  revalidatePath("/brand-portal", "layout");

  return {
    success: true,
    email: result.email,
    password,
    stage: "prelaunch",
    message: emailSent
      ? "Brand portal opened in pre-launch mode and the invitation email was sent."
      : "Brand portal opened in pre-launch mode. The invitation email could not be sent; share the credentials securely.",
  };
}

export async function setBrandPortalStage(formData: FormData): Promise<void> {
  await requireAdmin();
  const brandId = value(formData, "brand_id");
  const stage = value(formData, "stage") as BrandPortalStage;
  if (!brandId || !["prelaunch", "live"].includes(stage)) return;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("brands")
    .select(
      "id, contact_email, logo_url, description, legal_name, billing_address, billing_city, billing_country, portal_stage, launched_at",
    )
    .eq("id", brandId)
    .maybeSingle();
  if (!data) redirect(`/admin/brands/${brandId}?portal_error=not_found`);
  const brand = data as {
    id: string;
    contact_email: string | null;
    logo_url: string | null;
    description: string | null;
    legal_name: string | null;
    billing_address: string | null;
    billing_city: string | null;
    billing_country: string | null;
    portal_stage: BrandPortalStage | null;
    launched_at: string | null;
  };
  if (!brand.portal_stage || brand.portal_stage === "draft") {
    redirect(`/admin/brands/${brandId}?portal_error=open_first`);
  }
  if (stage === "live") {
    const readiness = getBrandReadiness(brand);
    const account = await getBrandPortalAccount(brandId);
    if (!account || !readiness.canOpenPortal) {
      redirect(`/admin/brands/${brandId}?portal_error=not_ready`);
    }
  }
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("brands")
    .update({
      portal_stage: stage,
      launched_at: stage === "live" ? brand.launched_at ?? now : brand.launched_at,
      updated_at: now,
    })
    .eq("id", brandId);
  if (error) {
    console.error("Failed to update brand portal stage:", error.message);
    redirect(`/admin/brands/${brandId}?portal_error=save`);
  }
  revalidatePath(`/admin/brands/${brandId}`);
  revalidatePath("/admin/brands");
  revalidatePath("/brand-portal", "layout");
  redirect(`/admin/brands/${brandId}?portal=${stage}`);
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
    .select("id, name, contact_email, locale, portal_stage")
    .eq("id", brandId)
    .maybeSingle();
  if (!brand) return { error: "Brand not found." };
  const brandRow = brand as {
    id: string;
    name: string;
    contact_email: string | null;
    locale: string | null;
    portal_stage: BrandPortalStage | null;
  };
  if (brandRow.portal_stage === "draft") {
    return {
      error: "Open the brand portal from the readiness checklist first, then you can reset its password.",
    };
  }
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
