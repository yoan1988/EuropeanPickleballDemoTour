"use server";

import { revalidatePath } from "next/cache";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeOfferCodeType } from "@/lib/attribution";
import type { BrandSubmission, SubmissionType } from "@/lib/types";
import { normalizeSpecs } from "@/lib/specs";
import { normalizePlayStyle } from "@/lib/paddles";
import { MAX_BRAND_ATHLETES, normalizeAthletes } from "@/lib/athletes";
import { getBrandEmailContext, sendSubmissionDecision } from "@/lib/email";
import { deleteMediaUrls } from "@/lib/uploads";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function text(payload: Record<string, unknown>, key: string): string | null {
  const value = payload?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}


function payloadImageUrls(payload: Record<string, unknown>): string[] {
  if (Array.isArray(payload.image_urls)) {
    const list = payload.image_urls.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    if (list.length > 0) return list.slice(0, 8);
  }
  const single = text(payload, "image_url");
  return single ? [single] : [];
}

function fail(message: string): never {
  redirect(`/admin/approvals?error=${encodeURIComponent(message)}`);
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePublicContent();
  revalidatePath("/brands");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/paddles");
  revalidatePath("/admin", "layout");
  revalidatePath("/brand-portal");
  revalidatePath("/brand-portal/products");
  revalidatePath("/brand-portal/offers");
  void notifyIndexNowPaths(["/", "/brands"]);
}

export async function reviewSubmission(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const id = value(formData, "submission_id");
  const decision = value(formData, "decision");
  const adminNote = value(formData, "admin_note");
  if (!id || !["approve", "reject"].includes(decision)) return;

  const admin = createAdminClient();
  const { data } = await admin
    .from("brand_submissions")
    .select("*, brands(name)")
    .eq("id", id)
    .eq("status", "pending")
    .maybeSingle();
  if (!data) fail("Submission not found or already reviewed.");

  const submission = data as BrandSubmission;
  const brand = Array.isArray(submission.brands)
    ? submission.brands[0]
    : submission.brands;
  const brandName = brand?.name ?? "Brand";

  if (decision === "reject") {
    const { data: rejectedRows, error: rejectError } = await admin
      .from("brand_submissions")
      .update({
        status: "rejected",
        admin_note: adminNote || null,
        reviewed_by_email: adminUser.email ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", submission.id)
      .eq("status", "pending")
      .select("id");
    if (rejectError || !rejectedRows || rejectedRows.length === 0) {
      fail("This submission was already reviewed or could not be updated.");
    }
    if (submission.type === "profile") {
      const currentLogo = text(submission.payload ?? {}, "logo_url");
      if (currentLogo) {
        const { data: brandRow } = await admin.from("brands").select("logo_url").eq("id", submission.brand_id).maybeSingle();
        if ((brandRow as { logo_url: string | null } | null)?.logo_url !== currentLogo) {
          await deleteMediaUrls([currentLogo]).catch(() => undefined);
        }
      }
    }
    if (submission.type === "athletes") {
      const pendingAthletes = normalizeAthletes(submission.payload?.athletes);
      const { data: brandRow } = await admin
        .from("brands")
        .select("athletes")
        .eq("id", submission.brand_id)
        .maybeSingle();
      const approved = normalizeAthletes((brandRow as { athletes?: unknown } | null)?.athletes);
      const approvedPhotos = new Set(approved.map((athlete) => athlete.photo_url));
      const stale = pendingAthletes
        .map((athlete) => athlete.photo_url)
        .filter((url) => !approvedPhotos.has(url));
      if (stale.length > 0) await deleteMediaUrls(stale).catch(() => undefined);
    }
    revalidateAll();
    try {
      const ctx = await getBrandEmailContext(submission.brand_id);
      if (ctx.email) {
        await sendSubmissionDecision({
          to: ctx.email,
          brandName: ctx.name,
          locale: ctx.locale,
          approved: false,
          note: adminNote || null,
        });
      }
    } catch (emailError) {
      console.error("Submission reject email error:", emailError);
    }
    redirect("/admin/approvals?done=rejected");
  }

  const payload = submission.payload ?? {};
  const type = submission.type as SubmissionType;
  const brandId = submission.brand_id;
  const now = new Date().toISOString();

  if (type === "profile") {
    const { data: currentBrand } = await admin
      .from("brands")
      .select("visible, logo_url")
      .eq("id", brandId)
      .maybeSingle();
    const brandState = currentBrand as { visible: boolean; logo_url: string | null } | null;
    const nextLogo = text(payload, "logo_url");
    if (brandState?.visible && !nextLogo) {
      fail("A logo is required for a visible brand. Hide the brand before approving logo removal.");
    }
    const { error } = await admin
      .from("brands")
      .update({
        description: text(payload, "description"),
        website_url: text(payload, "website_url"),
        logo_url: nextLogo,
        updated_at: now,
      })
      .eq("id", brandId);
    if (error) fail(`Could not update brand: ${error.message}`);
    if (brandState?.logo_url && brandState.logo_url !== nextLogo) {
      await deleteMediaUrls([brandState.logo_url]).catch(() => undefined);
    }
  } else if (type === "athletes") {
    const rawAthletes = payload.athletes;
    if (!Array.isArray(rawAthletes) || rawAthletes.length > MAX_BRAND_ATHLETES) {
      fail(`Athletes must be a list of up to ${MAX_BRAND_ATHLETES} entries.`);
    }
    const athletes = normalizeAthletes(rawAthletes);
    if (athletes.length !== rawAthletes.length) {
      fail("Some athlete entries are incomplete or have an invalid Instagram account.");
    }
    const { data: currentBrand } = await admin
      .from("brands")
      .select("athletes")
      .eq("id", brandId)
      .maybeSingle();
    const previous = normalizeAthletes((currentBrand as { athletes?: unknown } | null)?.athletes);
    const { error } = await admin
      .from("brands")
      .update({ athletes, updated_at: now })
      .eq("id", brandId);
    if (error) fail(`Could not update brand athletes: ${error.message}`);
    const nextPhotos = new Set(athletes.map((athlete) => athlete.photo_url));
    const removed = previous.map((athlete) => athlete.photo_url).filter((url) => !nextPhotos.has(url));
    if (removed.length > 0) await deleteMediaUrls(removed).catch(() => undefined);
  } else if (type === "product_create") {
    const demoPaddleId = text(payload, "demo_paddle_id");
    if (!demoPaddleId) fail("Missing demo paddle reference.");
    const { data: demo } = await admin
      .from("demo_paddles")
      .select("id, revoked_at")
      .eq("id", demoPaddleId)
      .eq("brand_id", brandId)
      .maybeSingle();
    if (!demo) fail("The demo paddle for this brand was not found.");
    if ((demo as { revoked_at?: string | null }).revoked_at) {
      fail("This demo paddle has been revoked and cannot be published.");
    }
    const { data: existingProduct } = await admin
      .from("brand_products")
      .select("id")
      .eq("demo_paddle_id", demoPaddleId)
      .maybeSingle();
    if (existingProduct) fail("This demo paddle is already linked to a paddle.");
    const imageUrls = payloadImageUrls(payload);
    const { error } = await admin.from("brand_products").insert({
      brand_id: brandId,
      demo_paddle_id: demoPaddleId,
      name: text(payload, "name") ?? "Paddle",
      description: text(payload, "description"),
      specifications: normalizeSpecs(payload.specifications),
      features: text(payload, "features"),
      image_url: imageUrls[0] ?? null,
      image_urls: imageUrls,
      product_url: text(payload, "product_url"),
      play_style: normalizePlayStyle(payload.play_style),
    });
    if (error) fail(`Could not publish paddle: ${error.message}`);
  } else if (type === "product_update") {
    if (!submission.target_id) fail("Missing paddle reference.");
    const { data: existing } = await admin
      .from("brand_products")
      .select("id")
      .eq("id", submission.target_id)
      .eq("brand_id", brandId)
      .maybeSingle();
    if (!existing) fail("Paddle not found for this brand.");
    const imageUrls = payloadImageUrls(payload);
    const { error } = await admin
      .from("brand_products")
      .update({
        name: text(payload, "name") ?? "Paddle",
        description: text(payload, "description"),
        specifications: normalizeSpecs(payload.specifications),
        features: text(payload, "features"),
        image_url: imageUrls[0] ?? null,
        image_urls: imageUrls,
        product_url: text(payload, "product_url"),
        ...(Object.prototype.hasOwnProperty.call(payload, "play_style")
          ? { play_style: normalizePlayStyle(payload.play_style) }
          : {}),
        updated_at: now,
      })
      .eq("id", submission.target_id)
      .eq("brand_id", brandId);
    if (error) fail(`Could not update paddle: ${error.message}`);
  } else if (type === "product_delete") {
    const demoPaddleId = text(payload, "demo_paddle_id");
    if (!submission.target_id && !demoPaddleId) {
      fail("Missing paddle reference.");
    }
    if (submission.target_id) {
      const { data: existing } = await admin
        .from("brand_products")
        .select("id")
        .eq("id", submission.target_id)
        .eq("brand_id", brandId)
        .maybeSingle();
      if (existing) {
        const { error } = await admin
          .from("brand_products")
          .delete()
          .eq("id", submission.target_id)
          .eq("brand_id", brandId);
        if (error) fail(`Could not delete paddle: ${error.message}`);
      }
    }
    if (demoPaddleId) {
      const { data: demo } = await admin
        .from("demo_paddles")
        .select("id")
        .eq("id", demoPaddleId)
        .eq("brand_id", brandId)
        .maybeSingle();
      if (!demo) fail("Demo paddle not found for this brand.");
      const { error } = await admin
        .from("demo_paddles")
        .update({ revoked_at: now })
        .eq("id", demoPaddleId)
        .eq("brand_id", brandId);
      if (error) fail(`Could not revoke demo paddle: ${error.message}`);
    }
  } else if (type === "offer_create") {
    const { count } = await admin
      .from("brand_offers")
      .select("id", { count: "exact", head: true })
      .eq("brand_id", brandId);
    if ((count ?? 0) >= 3) {
      fail("This brand already has 3 offers. Reject this submission or ask the brand to delete one.");
    }
    const active = payload.active !== false;
    const codeType = normalizeOfferCodeType(text(payload, "code_type"));
    if (active) {
      let deactivateQuery = admin
        .from("brand_offers")
        .update({ active: false, updated_at: now })
        .eq("brand_id", brandId)
        .eq("active", true);
      deactivateQuery = codeType === "attribution"
        ? deactivateQuery.eq("code_type", "attribution")
        : deactivateQuery.in("code_type", ["discount", "perk"]);
      const { error: deactivateError } = await deactivateQuery;
      if (deactivateError) fail(`Could not update active offer: ${deactivateError.message}`);
    }
    const { error } = await admin.from("brand_offers").insert({
      brand_id: brandId,
      title: text(payload, "title") ?? "Offer",
      code: text(payload, "code") ?? "OFFER",
      code_type: codeType,
      description: text(payload, "description"),
      expires_at: text(payload, "expires_at"),
      active,
    });
    if (error) fail(`Could not publish offer: ${error.message}`);
  } else if (type === "offer_update") {
    if (!submission.target_id) fail("Missing offer reference.");
    const { data: existing } = await admin
      .from("brand_offers")
      .select("id")
      .eq("id", submission.target_id)
      .eq("brand_id", brandId)
      .maybeSingle();
    if (!existing) fail("Offer not found for this brand.");
    const active = payload.active !== false;
    const codeType = normalizeOfferCodeType(text(payload, "code_type"));
    if (active) {
      let deactivateQuery = admin
        .from("brand_offers")
        .update({ active: false, updated_at: now })
        .eq("brand_id", brandId)
        .eq("active", true)
        .neq("id", submission.target_id);
      deactivateQuery = codeType === "attribution"
        ? deactivateQuery.eq("code_type", "attribution")
        : deactivateQuery.in("code_type", ["discount", "perk"]);
      const { error: deactivateError } = await deactivateQuery;
      if (deactivateError) fail(`Could not update active offer: ${deactivateError.message}`);
    }
    const { error } = await admin
      .from("brand_offers")
      .update({
        title: text(payload, "title") ?? "Offer",
        code: text(payload, "code") ?? "OFFER",
        code_type: codeType,
        description: text(payload, "description"),
        expires_at: text(payload, "expires_at"),
        active,
        updated_at: now,
      })
      .eq("id", submission.target_id)
      .eq("brand_id", brandId);
    if (error) fail(`Could not update offer: ${error.message}`);
  } else if (type === "offer_delete") {
    if (!submission.target_id) fail("Missing offer reference.");
    const { error } = await admin
      .from("brand_offers")
      .delete()
      .eq("id", submission.target_id)
      .eq("brand_id", brandId);
    if (error) fail(`Could not delete offer: ${error.message}`);
  } else {
    fail("Unsupported submission type.");
  }

  const { data: approvedRows, error: statusError } = await admin
    .from("brand_submissions")
    .update({
      status: "approved",
      admin_note: adminNote || null,
      reviewed_by_email: adminUser.email ?? null,
      reviewed_at: now,
    })
    .eq("id", submission.id)
    .eq("status", "pending")
    .select("id");
  if (statusError || !approvedRows || approvedRows.length === 0) {
    fail(`Could not mark submission approved: ${statusError?.message ?? "submission changed"}`);
  }

  revalidateAll();
  try {
    const ctx = await getBrandEmailContext(submission.brand_id);
    if (ctx.email) {
      await sendSubmissionDecision({
        to: ctx.email,
        brandName: ctx.name,
        locale: ctx.locale,
        approved: true,
        note: adminNote || null,
      });
    }
  } catch (emailError) {
    console.error("Submission approval email error:", emailError);
  }
  redirect(`/admin/approvals?done=approved&brand=${encodeURIComponent(brandName)}`);
}
