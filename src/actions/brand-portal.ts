"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireBrand } from "@/lib/brand-auth";
import { createSupabaseAuthClient } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminDemoPaddles, getPendingSubmissions } from "@/lib/brand-portal";
import { deleteMediaUrls, mediaPathFromUrl, uploadImage } from "@/lib/uploads";
import { getSettings } from "@/lib/data";
import { getLanguages } from "@/lib/i18n";
import {
  sendAdminBrandBillingUpdated,
  sendAdminNewSubmission,
  sendEventRequestConfirmation,
  sendSubmissionReceived,
} from "@/lib/email";
import { isEmail, isValidDateString, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import { SPEC_FIELDS } from "@/lib/specs";
import { normalizePlayStyle } from "@/lib/paddles";
import { MAX_BRAND_ATHLETES, normalizeAthletes, normalizeInstagramHandle, type BrandAthlete } from "@/lib/athletes";
import {
  normalizeFeatureListHtml,
  richTextToPlain,
  sanitizeRichText,
} from "@/lib/rich-text";
import type { BrandOffer, BrandPasswordState, BrandProduct, BrandPortalState } from "@/lib/types";
import { getShippingLocations, resolveCountryHub } from "@/lib/shipping";
import { allocateStockForEvent, getBrandAvailableStockAtLocation, getEventAllocatedStock } from "@/lib/stock-ledger";
import {
  getEventDisplayStatus,
  getTodayIso,
  normalizeSavedEventCategory,
} from "@/lib/event-schedule";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function brandScheduleReturnPath(formData: FormData): string {
  const raw = value(formData, "return_to");
  if (
    !raw ||
    !raw.startsWith("/brand-portal/schedule") ||
    raw.startsWith("//") ||
    raw.includes("\\")
  ) {
    return "/brand-portal/schedule";
  }
  return raw;
}

function withQueryParam(path: string, key: string, value: string): string {
  const url = new URL(path, "https://www.pickleballdemotour.com");
  url.searchParams.set(key, value);
  return `${url.pathname}${url.search}`;
}

async function upsertPending(
  brandId: string,
  type: string,
  targetId: string | null,
  payload: Record<string, unknown>,
) {
  const admin = createAdminClient();
  let query = admin
    .from("brand_submissions")
    .select("id")
    .eq("brand_id", brandId)
    .eq("type", type)
    .eq("status", "pending");
  query = targetId ? query.eq("target_id", targetId) : query.is("target_id", null);
  const { data: existing } = await query.limit(1).maybeSingle();

  if (existing && typeof (existing as { id?: string }).id === "string") {
    const { error } = await admin
      .from("brand_submissions")
      .update({ payload })
      .eq("id", (existing as { id: string }).id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await admin.from("brand_submissions").insert({
      brand_id: brandId,
      type,
      target_id: targetId,
      payload,
    });
    if (error) throw new Error(error.message);
  }
}


async function notifySubmission(
  brand: { id: string; name: string; contact_email?: string | null; locale?: string | null },
  type: string,
) {
  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    const locale = brand.locale || "en";
    await Promise.allSettled([
      brand.contact_email
        ? sendSubmissionReceived({
            to: brand.contact_email,
            brandName: brand.name,
            locale,
          })
        : Promise.resolve({ sent: false }),
      recipient
        ? sendAdminNewSubmission({
            brandName: brand.name,
            brandId: brand.id,
            type,
            recipient,
          })
        : Promise.resolve({ sent: false }),
    ]);
  } catch (error) {
    console.error("Submission email error:", error);
  }
}

async function uploadOptionalImage(
  formData: FormData,
  field: string,
): Promise<{ url?: string | null; error?: string }> {
  const file = formData.get(field);
  if (file instanceof File && file.size > 0) {
    const upload = await uploadImage(file, "brands");
    if (upload.error) return { error: upload.error };
    return { url: upload.url ?? null };
  }
  return {};
}

export async function updateBrandInvoicing(
  _prevState: BrandPortalState,
  formData: FormData,
): Promise<BrandPortalState> {
  const { brand } = await requireBrand();
  const legalName = value(formData, "legal_name");
  const vatNumber = value(formData, "vat_number");
  const billingAddress = value(formData, "billing_address");
  const billingCity = value(formData, "billing_city");
  const billingPostalCode = value(formData, "billing_postal_code");
  const billingCountry = value(formData, "billing_country");
  const registrationNumber = value(formData, "registration_number");
  const billingContactName = value(formData, "billing_contact_name");
  const billingEmail = value(formData, "billing_email").toLowerCase();

  const fieldErrors: Record<string, string> = {};
  if (legalName.length < 2) fieldErrors.legal_name = "Legal entity name is required for invoicing.";
  if (billingAddress.length < 2) fieldErrors.billing_address = "Billing address is required for invoicing.";
  if (billingCity.length < 2) fieldErrors.billing_city = "Billing city is required for invoicing.";
  if (billingCountry.length < 2) fieldErrors.billing_country = "Billing country is required for invoicing.";
  if (billingEmail && !isEmail(billingEmail)) fieldErrors.billing_email = "Enter a valid billing email.";
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("brands")
    .update({
      legal_name: legalName.slice(0, 200),
      vat_number: vatNumber ? vatNumber.slice(0, 80) : null,
      billing_address: billingAddress.slice(0, 300),
      billing_city: billingCity.slice(0, 120),
      billing_postal_code: billingPostalCode ? billingPostalCode.slice(0, 40) : null,
      billing_country: billingCountry.slice(0, 120),
      registration_number: registrationNumber ? registrationNumber.slice(0, 80) : null,
      billing_contact_name: billingContactName ? billingContactName.slice(0, 160) : null,
      billing_email: billingEmail || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", brand.id);
  if (error) {
    console.error("Failed to update brand invoicing information:", error.message);
    return { error: "Could not save invoicing information. Please try again." };
  }

  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (recipient) {
      await sendAdminBrandBillingUpdated({
        recipient,
        brandName: brand.name,
        brandId: brand.id,
        legalName,
        vatNumber,
        billingAddress,
        billingCity,
        billingPostalCode,
        billingCountry,
        registrationNumber,
        billingContactName,
        billingEmail,
        updatedByEmail: brand.contact_email ?? null,
      });
    }
  } catch (error) {
    console.error("Brand billing update email error:", error);
  }

  revalidatePath("/brand-portal");
  revalidatePath("/brand-portal", "layout");
  revalidatePath(`/admin/brands/${brand.id}`);
  revalidatePath("/admin/brands");
  revalidatePath("/admin/invoices");
  revalidatePath("/admin", "layout");
  return { success: true, message: "Invoicing information saved." };
}

export async function submitBrandProfile(
  _prevState: BrandPortalState,
  formData: FormData,
): Promise<BrandPortalState> {
  const { brand } = await requireBrand();

  const description = value(formData, "description");
  const rawWebsite = value(formData, "website_url");
  const removeLogo = value(formData, "remove_logo") === "yes";
  const fieldErrors: Record<string, string> = {};

  if (description.length > 4000) {
    fieldErrors.description = "Description is too long (4,000 characters max).";
  }

  let websiteUrl: string | null = null;
  if (rawWebsite) {
    websiteUrl = normalizeUrl(rawWebsite);
    if (!isValidHttpUrl(websiteUrl)) {
      fieldErrors.website_url = "Enter a valid website URL.";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  let logoUrl = removeLogo ? null : (brand.logo_url ?? null);
  const logoUpload = await uploadOptionalImage(formData, "logo");
  if (logoUpload.error) return { error: logoUpload.error };
  if (logoUpload.url) logoUrl = logoUpload.url;

  try {
    await upsertPending(brand.id, "profile", null, {
      description: description || null,
      website_url: websiteUrl,
      logo_url: logoUrl,
    });
  } catch (error) {
    console.error("Profile submission error:", error);
    return { error: "Could not submit your changes. Please try again." };
  }

  await notifySubmission(brand, "profile");
  revalidatePath("/brand-portal");
  revalidatePath("/brand-portal", "layout");
  return {
    success: true,
    message: "Your brand page changes are pending admin approval.",
  };
}

async function getDemoModelName(demoPaddleId: string | null) {
  if (!demoPaddleId) return "";
  const admin = createAdminClient();
  const { data } = await admin
    .from("demo_paddles")
    .select("model_name")
    .eq("id", demoPaddleId)
    .maybeSingle();
  return (data as { model_name?: string } | null)?.model_name ?? "";
}

export async function submitBrandProduct(
  _prevState: BrandPortalState,
  formData: FormData,
): Promise<BrandPortalState> {
  const { brand } = await requireBrand();
  const admin = createAdminClient();

  const productId = value(formData, "product_id");
  const name = value(formData, "name");
  const rawDescription = String(formData.get("description") ?? "");
  const description = sanitizeRichText(rawDescription);
  const rawFeatures = String(formData.get("features") ?? "");
  const features = normalizeFeatureListHtml(rawFeatures);
  const rawProductUrl = value(formData, "product_url");
  const demoPaddleId = value(formData, "demo_paddle_id");
  const playStyle = normalizePlayStyle(value(formData, "play_style"));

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
    if (specValue.length > 160) {
      fieldErrors[`spec_${field.key}`] = "Maximum 160 characters.";
    } else if (specValue) {
      specifications[field.key] = specValue;
    }
  }

  let productUrl: string | null = null;
  if (rawProductUrl) {
    productUrl = normalizeUrl(rawProductUrl);
    if (!isValidHttpUrl(productUrl)) {
      fieldErrors.product_url = "Enter a valid product URL.";
    }
  }

  const keptImages = Array.from(
    new Set(
      formData
        .getAll("keep_image")
        .map((item) => String(item))
        .filter(Boolean),
    ),
  );
  const newImageFiles = formData
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (keptImages.length + newImageFiles.length > 8) {
    fieldErrors.images = "You can upload up to 8 images per paddle.";
  }
  if (keptImages.some((url) => !mediaPathFromUrl(url))) {
    fieldErrors.images = "One or more kept images are invalid. Re-upload the paddle images.";
  }

  let existingProduct: BrandProduct | null = null;
  if (productId) {
    const { data } = await admin
      .from("brand_products")
      .select("*")
      .eq("id", productId)
      .eq("brand_id", brand.id)
      .maybeSingle();
    existingProduct = (data as BrandProduct | null) ?? null;
    if (!existingProduct) return { error: "Paddle not found." };
    const { data: pendingDelete } = await admin
      .from("brand_submissions")
      .select("id")
      .eq("brand_id", brand.id)
      .eq("type", "product_delete")
      .eq("status", "pending")
      .eq("target_id", productId)
      .limit(1)
      .maybeSingle();
    if (pendingDelete) {
      return { error: "A deletion/revocation is already pending for this paddle. Wait for admin review." };
    }
  } else {
    if (!demoPaddleId) {
      fieldErrors.demo_paddle_id = "Select one of the demo paddles you sent.";
    } else {
      const { data: pendingRows } = await admin
        .from("brand_submissions")
        .select("payload")
        .eq("brand_id", brand.id)
        .eq("type", "product_create")
        .eq("status", "pending");
      const hasPendingCreate = (
        (pendingRows ?? []) as { payload: Record<string, unknown> }[]
      ).some((row) => row.payload?.demo_paddle_id === demoPaddleId);
      const paddles = await getAdminDemoPaddles(brand.id);
      const demo = paddles.find((item) => item.id === demoPaddleId);
      if (!demo) {
        fieldErrors.demo_paddle_id = "Select a demo paddle registered for your brand.";
      } else if (demo.revoked_at) {
        fieldErrors.demo_paddle_id = "This demo paddle has been revoked.";
      } else if (demo.used && !hasPendingCreate) {
        fieldErrors.demo_paddle_id =
          "This demo paddle is already linked to a paddle or a pending submission.";
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const uploadedImages: string[] = [];
  for (const file of newImageFiles) {
    const upload = await uploadImage(file, "brands");
    if (upload.error) {
      await deleteMediaUrls(uploadedImages).catch(() => undefined);
      return { error: upload.error };
    }
    if (upload.url) uploadedImages.push(upload.url);
  }
  const imageUrls = [...keptImages, ...uploadedImages].slice(0, 8);
  const imageUrl = imageUrls[0] ?? null;

  const demoLink = existingProduct?.demo_paddle_id ?? (demoPaddleId || null);
  const demoModel = await getDemoModelName(demoLink);

  try {
    if (existingProduct) {
      await upsertPending(brand.id, "product_update", existingProduct.id, {
        name,
        description: description || null,
        specifications,
        features: features || null,
        technologies: null,
        specs: null,
        image_url: imageUrl,
        image_urls: imageUrls,
        product_url: productUrl,
        play_style: playStyle,
        demo_paddle_id: demoLink,
        demo_model: demoModel,
      });
    } else {
      await upsertPending(brand.id, "product_create", demoPaddleId ?? null, {
        brand_id: brand.id,
        demo_paddle_id: demoPaddleId,
        demo_model: demoModel,
        name,
        description: description || null,
        specifications,
        features: features || null,
        technologies: null,
        specs: null,
        image_url: imageUrl,
        image_urls: imageUrls,
        product_url: productUrl,
        play_style: playStyle,
      });
    }
  } catch (error) {
    console.error("Product submission error:", error);
    await deleteMediaUrls(uploadedImages).catch(() => undefined);
    return { error: "Could not submit this paddle. Please try again." };
  }

  await notifySubmission(
    brand,
    existingProduct ? "product_update" : "product_create",
  );
  revalidatePath("/brand-portal/products");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal/products?submitted=1");
}

export async function deleteBrandProduct(formData: FormData): Promise<void> {
  const { brand } = await requireBrand();
  const id = String(formData.get("product_id") ?? "");
  if (!id) return;
  const admin = createAdminClient();
  const { data: product } = await admin
    .from("brand_products")
    .select("*")
    .eq("id", id)
    .eq("brand_id", brand.id)
    .maybeSingle();
  if (!product) return;

  const { data: existingPending } = await admin
    .from("brand_submissions")
    .select("id")
    .eq("brand_id", brand.id)
    .eq("target_id", id)
    .eq("status", "pending")
    .in("type", ["product_update", "product_delete"])
    .limit(1)
    .maybeSingle();
  if (existingPending) {
    redirect("/brand-portal/products?pending=1");
  }

  const productRow = product as BrandProduct;
  await admin.from("brand_submissions").insert({
    brand_id: brand.id,
    type: "product_delete",
    target_id: productRow.id,
    payload: {
      product_name: productRow.name,
      demo_paddle_id: productRow.demo_paddle_id,
    },
  });
  await notifySubmission(brand, "product_delete");
  revalidatePath("/brand-portal/products");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal/products?submitted=1");
}

export async function submitBrandOffer(
  _prevState: BrandPortalState,
  formData: FormData,
): Promise<BrandPortalState> {
  const { brand } = await requireBrand();
  const admin = createAdminClient();

  const offerId = value(formData, "offer_id");
  const title = value(formData, "title");
  const code = value(formData, "code").toUpperCase();
  const description = value(formData, "description");
  const expiresAt = value(formData, "expires_at");
  const active = formData.get("active") === "on";
  const rawCodeType = value(formData, "code_type");
  const codeType = rawCodeType === "attribution" || rawCodeType === "perk" ? rawCodeType : "discount";

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Offer title is required.";
  if (code.length < 2) fieldErrors.code = "Code is required.";
  if (!["attribution", "discount", "perk"].includes(rawCodeType || "discount")) {
    fieldErrors.code_type = "Select a valid code type.";
  }
  if (title.length > 160) fieldErrors.title = "Title is too long.";
  if (code.length > 60) fieldErrors.code = "Code is too long.";
  if (description.length > 1500) fieldErrors.description = "Description is too long.";
  if (expiresAt && !isValidDateString(expiresAt)) {
    fieldErrors.expires_at = "Expiry date is invalid.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  let existingOffer: BrandOffer | null = null;
  if (offerId) {
    const { data } = await admin
      .from("brand_offers")
      .select("*")
      .eq("id", offerId)
      .eq("brand_id", brand.id)
      .maybeSingle();
    existingOffer = (data as BrandOffer | null) ?? null;
    if (!existingOffer) return { error: "Offer not found." };
  } else {
    const [offersRes, pendingRes] = await Promise.all([
      admin
        .from("brand_offers")
        .select("id")
        .eq("brand_id", brand.id),
      admin
        .from("brand_submissions")
        .select("id")
        .eq("brand_id", brand.id)
        .eq("type", "offer_create")
        .eq("status", "pending"),
    ]);
    const totalOffers =
      (offersRes.data?.length ?? 0) + (pendingRes.data?.length ?? 0);
    if (totalOffers >= 3) {
      return {
        error:
          "You can add up to 3 offers. Delete an existing offer before adding a new one.",
      };
    }
  }

  const payload = {
    title,
    code,
    code_type: codeType,
    description: description || null,
    expires_at: expiresAt || null,
    active,
  };

  try {
    if (existingOffer) {
      await upsertPending(brand.id, "offer_update", existingOffer.id, payload);
    } else {
      await upsertPending(brand.id, "offer_create", null, payload);
    }
  } catch (error) {
    console.error("Offer submission error:", error);
    return { error: "Could not submit this offer. Please try again." };
  }

  await notifySubmission(
    brand,
    existingOffer ? "offer_update" : "offer_create",
  );
  revalidatePath("/brand-portal/offers");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal/offers?submitted=1");
}

export async function deleteBrandOffer(formData: FormData): Promise<void> {
  const { brand } = await requireBrand();
  const id = String(formData.get("offer_id") ?? "");
  if (!id) return;
  const admin = createAdminClient();
  const { data: offer } = await admin
    .from("brand_offers")
    .select("*")
    .eq("id", id)
    .eq("brand_id", brand.id)
    .maybeSingle();
  if (!offer) return;

  const { data: pending } = await admin
    .from("brand_submissions")
    .select("id")
    .eq("brand_id", brand.id)
    .eq("target_id", id)
    .eq("status", "pending")
    .in("type", ["offer_update", "offer_delete"])
    .limit(1)
    .maybeSingle();
  if (pending) redirect("/brand-portal/offers?pending=1");

  const offerRow = offer as BrandOffer;
  await admin.from("brand_submissions").insert({
    brand_id: brand.id,
    type: "offer_delete",
    target_id: offerRow.id,
    payload: { title: offerRow.title, code: offerRow.code },
  });
  await notifySubmission(brand, "offer_delete");
  revalidatePath("/brand-portal/offers");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal/offers?submitted=1");
}

export async function revokeBrandDemoPaddle(formData: FormData): Promise<void> {
  const { brand } = await requireBrand();
  const demoPaddleId = String(formData.get("demo_paddle_id") ?? "");
  if (!demoPaddleId) return;
  const admin = createAdminClient();
  const { data: paddle } = await admin
    .from("demo_paddles")
    .select("*")
    .eq("id", demoPaddleId)
    .eq("brand_id", brand.id)
    .maybeSingle();
  if (!paddle) return;
  const paddleRow = paddle as { id: string; model_name: string; revoked_at: string | null };
  if (paddleRow.revoked_at) redirect("/brand-portal/products?pending=1");

  const pending = await getPendingSubmissions(brand.id);
  const alreadyPending = pending.some(
    (item) =>
      item.type === "product_delete" &&
      item.payload?.demo_paddle_id === demoPaddleId,
  );
  if (alreadyPending) redirect("/brand-portal/products?pending=1");

  const { data: product } = await admin
    .from("brand_products")
    .select("id, name")
    .eq("demo_paddle_id", demoPaddleId)
    .eq("brand_id", brand.id)
    .maybeSingle();
  const productRow = product as { id: string; name: string } | null;
  const conflicting = pending.some(
    (item) =>
      (item.type === "product_create" && item.payload?.demo_paddle_id === demoPaddleId) ||
      (item.type === "product_update" && productRow && item.target_id === productRow.id),
  );
  if (conflicting) redirect("/brand-portal/products?pending=1");

  const { error: deleteRequestError } = await admin.from("brand_submissions").insert({
    brand_id: brand.id,
    type: "product_delete",
    target_id: productRow?.id ?? null,
    payload: {
      demo_paddle_id: demoPaddleId,
      demo_model: paddleRow.model_name,
      product_name: productRow?.name ?? null,
    },
  });
  if (deleteRequestError) redirect("/brand-portal/products?error=submit");
  await notifySubmission(brand, "product_delete");
  revalidatePath("/brand-portal/products");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal/products?submitted=1");
}

export async function requestEventParticipation(
  formData: FormData,
): Promise<void> {
  const { brand } = await requireBrand();
  const eventId = String(formData.get("event_id") ?? "");
  if (!eventId) return;
  const returnPath = brandScheduleReturnPath(formData);
  const fail = (code: string): never =>
    redirect(withQueryParam(returnPath, "error", code));
  if (brand.portal_stage !== "live") return fail("prelaunch");
  const admin = createAdminClient();
  const { data: event } = await admin
    .from("events")
    .select("id, status, start_date, end_date, title, region, country, price_cents")
    .eq("id", eventId)
    .maybeSingle();
  const eventRowBase = event as {
    status: string;
    start_date: string;
    end_date: string | null;
    title: string;
    region: string;
    country: string;
    price_cents: number | null;
  } | null;
  if (
    !eventRowBase ||
    getEventDisplayStatus(
      {
        status: eventRowBase.status,
        start_date: eventRowBase.start_date,
        end_date: eventRowBase.end_date,
      },
      getTodayIso(),
    ) !== "upcoming"
  ) {
    return fail("unavailable");
  }
  if (typeof eventRowBase.price_cents !== "number" || eventRowBase.price_cents <= 0) {
    return fail("unavailable");
  }
  const locations = await getShippingLocations(true);
  const location = resolveCountryHub(locations, eventRowBase.country);
  if (!location) return fail("shipping");
  const available = await getBrandAvailableStockAtLocation(brand.id, location.id);
  const existingAllocation = await getEventAllocatedStock([eventId]);
  const alreadyAllocated = Array.from(existingAllocation.get(eventId)?.values() ?? []).some((qty) => qty < 0);
  if (!alreadyAllocated && available < 1) fail("paddles");
  const { error } = await admin.from("brand_event_requests").upsert(
    {
      brand_id: brand.id,
      event_id: eventId,
      status: "requested",
    },
    { onConflict: "brand_id,event_id", ignoreDuplicates: true },
  );
  if (error) {
    console.error("Failed to request event participation:", error.message);
    return fail("request");
  }
  if (!alreadyAllocated) {
    const allocated = await allocateStockForEvent({
      brandId: brand.id,
      eventId,
      locationId: location.id,
      createdByEmail: brand.contact_email ?? null,
    });
    if (allocated.allocated === 0) {
      await admin.from("brand_event_requests").delete().eq("brand_id", brand.id).eq("event_id", eventId).eq("status", "requested");
      return fail("paddles");
    }
  }
  try {
    if (brand.contact_email) {
      await sendEventRequestConfirmation({
        to: brand.contact_email,
        brandName: brand.name,
        locale: brand.locale || "en",
        events: [
          {
            title: eventRowBase.title ?? "Event",
          },
        ],
      });
    }
  } catch (emailError) {
    console.error("Event request email error:", emailError);
  }
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/brand-portal", "layout");
  revalidatePath("/admin/events");
  revalidatePath("/admin/invoices");
  redirect(withQueryParam(returnPath, "requested", "1"));
}

export async function updateBrandLocale(formData: FormData): Promise<void> {
  const { brand } = await requireBrand();
  const locale = value(formData, "locale");
  const languages = await getLanguages();
  if (!languages.some((language) => language.code === locale)) return;
  const admin = createAdminClient();
  const { error } = await admin
    .from("brands")
    .update({ locale, updated_at: new Date().toISOString() })
    .eq("id", brand.id);
  if (error) {
    console.error("Failed to update brand language:", error.message);
    redirect("/brand-portal?language_error=1");
  }
  revalidatePath("/brand-portal");
  revalidatePath("/brand-portal", "layout");
  redirect("/brand-portal?saved=1");
}


export async function saveBrandScheduleFilters(filters: {
  category: string;
  region: string;
  country: string;
}): Promise<{ ok: boolean }> {
  const { brand } = await requireBrand();
  const category = normalizeSavedEventCategory(filters.category);
  const admin = createAdminClient();
  const { error } = await admin
    .from("brands")
    .update({
      schedule_category: category,
      schedule_region: (filters.region || "all").slice(0, 80),
      schedule_country: (filters.country || "all").slice(0, 120),
      updated_at: new Date().toISOString(),
    })
    .eq("id", brand.id);
  if (error) {
    console.error("Failed to save schedule filters:", error.message);
    return { ok: false };
  }
  revalidatePath("/brand-portal/schedule");
  revalidatePath("/brand-portal", "layout");
  return { ok: true };
}


export async function updateBrandPassword(
  _prevState: BrandPasswordState,
  formData: FormData,
): Promise<BrandPasswordState> {
  await requireBrand();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("password_confirm") ?? "");
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }
  const supabase = await createSupabaseAuthClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: "Could not update your password. Please try again." };
  }
  return { success: true, message: "Password updated." };
}


export async function submitBrandAthletes(
  _prevState: BrandPortalState,
  formData: FormData,
): Promise<BrandPortalState> {
  const { brand } = await requireBrand();
  const ids = formData.getAll("athlete_id").map((item) => String(item).trim());
  const names = formData.getAll("athlete_name").map((item) => String(item).trim());
  const instagrams = formData.getAll("athlete_instagram").map((item) => String(item).trim());
  const photoUrls = formData.getAll("athlete_photo_url").map((item) => String(item).trim());
  const files = formData.getAll("athlete_photo");
  const count = Math.max(names.length, instagrams.length, photoUrls.length, files.length);
  if (count > MAX_BRAND_ATHLETES) {
    return { error: `You can add up to ${MAX_BRAND_ATHLETES} athletes.` };
  }

  const fieldErrors: Record<string, string> = {};
  const uploadedUrls: string[] = [];
  const athletes: BrandAthlete[] = [];
  for (let index = 0; index < count; index += 1) {
    const name = (names[index] ?? "").trim();
    const instagram = normalizeInstagramHandle(instagrams[index] ?? "");
    const existingPhoto = (photoUrls[index] ?? "").trim();
    const file = files[index];
    let photoUrl = "";
    if (name.length < 2) {
      fieldErrors[`athlete_${index}_name`] = "Full name is required.";
    } else if (name.length > 120) {
      fieldErrors[`athlete_${index}_name`] = "Full name is limited to 120 characters.";
    }
    if (!instagram) {
      fieldErrors[`athlete_${index}_instagram`] = "Enter a valid Instagram account.";
    }
    if (file instanceof File && file.size > 0) {
      const upload = await uploadImage(file, "brands");
      if (upload.error) {
        await deleteMediaUrls(uploadedUrls).catch(() => undefined);
        return { error: upload.error };
      }
      if (upload.url) {
        photoUrl = upload.url;
        uploadedUrls.push(upload.url);
      }
    } else if (existingPhoto && mediaPathFromUrl(existingPhoto)) {
      photoUrl = existingPhoto;
    }
    if (!photoUrl) {
      fieldErrors[`athlete_${index}_photo`] = "Photo is required.";
    }
    if (name.length >= 2 && name.length <= 120 && instagram && photoUrl) {
      athletes.push({
        id: ids[index] || crypto.randomUUID(),
        name: name.slice(0, 120),
        photo_url: photoUrl,
        instagram,
      });
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    await deleteMediaUrls(uploadedUrls).catch(() => undefined);
    return { error: "Please fix the highlighted athlete fields.", fieldErrors };
  }

  const currentAthletes = normalizeAthletes(brand.athletes);
  const pending = await getPendingSubmissions(brand.id);
  const previousPending = pending.find((item) => item.type === "athletes") ?? null;
  const previousPendingAthletes = normalizeAthletes(previousPending?.payload?.athletes);

  try {
    await upsertPending(brand.id, "athletes", null, { athletes });
  } catch (error) {
    console.error("Athlete submission error:", error);
    await deleteMediaUrls(uploadedUrls).catch(() => undefined);
    return { error: "Could not submit athlete changes. Please try again." };
  }

  const keepPhotos = new Set([
    ...athletes.map((athlete) => athlete.photo_url),
    ...currentAthletes.map((athlete) => athlete.photo_url),
  ]);
  const stalePendingPhotos = previousPendingAthletes
    .map((athlete) => athlete.photo_url)
    .filter((url) => !keepPhotos.has(url));
  if (stalePendingPhotos.length > 0) {
    await deleteMediaUrls(stalePendingPhotos).catch(() => undefined);
  }

  await notifySubmission(brand, "athletes");
  revalidatePath("/brand-portal");
  redirect("/brand-portal?athletes_submitted=1");
}
