"use server";

import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteContactNoteAttachmentsForRecord } from "@/lib/note-attachments";
import { isEmail } from "@/lib/validation";
import type { TesterFormState } from "@/lib/types";
import { getTranslator, resolveLocale } from "@/lib/i18n";
import { sendAdminNewTester, sendTesterConfirmation } from "@/lib/email";
import { getSettings } from "@/lib/data";
import { COOKIE_CONSENT_VERSION } from "@/lib/cookie-consent";
import { getScopedTester } from "@/lib/admin-crm";
import { resolveContactLocation } from "@/lib/contact-location";
import { getStaffEffectiveScope, staffScopeAllowsWithScope } from "@/lib/admin-scope";
import { getTesterCatalog, isTesterEventOngoing } from "@/lib/tester-catalog";
import { normalizeOfferCodeType, pickAttributionCode } from "@/lib/attribution";
import { getTodayIso } from "@/lib/event-schedule";
import { RATING_CRITERIA, type RatingCriterion } from "@/lib/paddles";
import { revalidatePublicContent } from "@/lib/revalidate-public";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function submitTester(
  _prevState: TesterFormState,
  formData: FormData,
): Promise<TesterFormState> {
  const t = await getTranslator(value(formData, "_locale"));
  if (value(formData, "website_hp")) {
    return { status: "success", message: t("tester.honeypotSuccess") };
  }
  const startedAt = Number(value(formData, "form_started_at"));
  if (startedAt && Date.now() - startedAt < 1200) {
    return {
      status: "error",
      message: t("form.error.takeMoment"),
    };
  }

  const fullName = value(formData, "full_name");
  const email = value(formData, "email").toLowerCase();
  const phone = value(formData, "phone");
  const country = value(formData, "country");
  const rawRegion = value(formData, "region");
  const city = value(formData, "city");
  const eventId = value(formData, "event_id");
  const modelIds = Array.from(
    new Set(
      formData
        .getAll("model_ids")
        .map((item) => String(item))
        .filter(Boolean),
    ),
  );
  const consent = formData.get("consent_marketing") === "yes";
  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 2) fieldErrors.full_name = t("form.error.fullNameRequired");
  if (!isEmail(email)) fieldErrors.email = t("form.error.emailInvalid");
  if (phone && phone.length > 40) fieldErrors.phone = t("form.error.phoneTooLong");
  const location = await resolveContactLocation({ region: rawRegion, country, requireCountry: true });
  if (location.error === "country") fieldErrors.country = t("form.error.countryRequired");
  if (location.error === "region") fieldErrors.region = t("form.error.regionInvalid");
  if (!city) fieldErrors.city = t("form.error.cityRequired");
  if (!consent) {
    fieldErrors.consent_marketing = t("form.error.marketingRequired");
  }

  const admin = createAdminClient();
  type OngoingEventCheck = {
    id: string;
    title: string | null;
    start_date: string;
    end_date: string | null;
    status: string;
  };
  let validEvent: OngoingEventCheck | null = null;
  if (!eventId) {
    fieldErrors.event_id = t("tester.eventRequired");
  } else {
    const { data: event } = await admin
      .from("events")
      .select("id, title, status, start_date, end_date")
      .eq("id", eventId)
      .maybeSingle();
    const eventRow = event as OngoingEventCheck | null;
    if (!eventRow || !isTesterEventOngoing(eventRow, getTodayIso())) {
      fieldErrors.event_id = t("form.error.invalidEvent");
    } else {
      validEvent = eventRow;
    }
  }

  if (modelIds.length === 0) {
    fieldErrors.model_ids = t("tester.modelRequired");
  }

  const catalog = await getTesterCatalog();
  const selectedModels = modelIds
    .map((id) => catalog.models.find((model) => model.demo_paddle_id === id))
    .filter((model): model is NonNullable<typeof model> => Boolean(model));
  if (modelIds.length > 0 && selectedModels.length !== modelIds.length) {
    fieldErrors.model_ids = t("form.error.brandsUnavailable");
  }
  const brandIds = Array.from(new Set(selectedModels.map((model) => model.brand_id)));
  const ratingsByModel = new Map<string, Record<RatingCriterion, number>>();
  for (const model of selectedModels) {
    const rawScores = RATING_CRITERIA.map((criterion) =>
      value(formData, `rating_${model.demo_paddle_id}_${criterion.key}`),
    );
    const filled = rawScores.filter(Boolean).length;
    if (filled === 0) continue;
    const parsed = rawScores.map((raw) => Number(raw));
    if (
      filled !== RATING_CRITERIA.length ||
      parsed.some((score) => !Number.isInteger(score) || score < 1 || score > 10)
    ) {
      fieldErrors[`rating_${model.demo_paddle_id}`] = t("tester.ratingIncomplete");
      continue;
    }
    const scores = {} as Record<RatingCriterion, number>;
    RATING_CRITERIA.forEach((criterion, index) => {
      scores[criterion.key] = parsed[index];
    });
    ratingsByModel.set(model.demo_paddle_id, scores);
  }

  if (Object.keys(fieldErrors).length > 0 || !validEvent) {
    return {
      status: "error",
      message: t("form.error.checkFields"),
      fieldErrors,
    };
  }

  const activeEvent = validEvent;
  const headersList = await headers();
  const forwardedFor = headersList.get("x-forwarded-for") ?? "";
  const ip = forwardedFor.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256")
    .update(`${ip}:${process.env.IP_HASH_SALT ?? "epdt-demo-tour"}`)
    .digest("hex");

  const { data: recent } = await admin
    .from("testers")
    .select("id")
    .eq("ip_hash", ipHash)
    .gte("created_at", new Date(Date.now() - 60_000).toISOString())
    .limit(1);
  if (recent && recent.length > 0) {
    return {
      status: "error",
      message: t("form.error.waitMinuteSubmission"),
    };
  }

  const locale = await resolveLocale(value(formData, "_locale"));
  const { data: existingTester } = await admin
    .from("testers")
    .select("id, brand_ids")
    .eq("email_normalized", email)
    .eq("event_id", activeEvent.id)
    .maybeSingle();
  const existingRow = existingTester as { id: string; brand_ids: string[] | null } | null;
  const existingBrandIds = Array.from(
    new Set([...(existingRow?.brand_ids ?? []), ...brandIds]),
  );
  const testerFields = {
    full_name: fullName.slice(0, 200),
    email: email.slice(0, 254),
    phone: phone ? phone.slice(0, 40) : null,
    country: (location.country ?? country).slice(0, 120),
    region: location.region ?? null,
    city: city.slice(0, 120),
    locale,
    brand_ids: existingBrandIds,
    event_id: activeEvent.id,
    consent_marketing: true,
    consent_at: new Date().toISOString(),
    consent_version: COOKIE_CONSENT_VERSION,
    ip_hash: ipHash,
    user_agent: (headersList.get("user-agent") ?? "").slice(0, 500),
  };

  let testerId: string;
  let createdNewTester = false;
  if (existingRow) {
    testerId = existingRow.id;
    const { error } = await admin.from("testers").update(testerFields).eq("id", testerId);
    if (error) {
      console.error("Failed to update tester:", error.message);
      return { status: "error", message: t("form.error.genericSave") };
    }
  } else {
    const { data: insertedTester, error } = await admin
      .from("testers")
      .insert(testerFields)
      .select("id")
      .single();
    if (error || !insertedTester) {
      console.error("Failed to save tester:", error?.message);
      return { status: "error", message: t("form.error.genericSave") };
    }
    testerId = (insertedTester as { id: string }).id;
    createdNewTester = true;
  }

  const testRows = selectedModels.map((model) => {
    const rating = ratingsByModel.get(model.demo_paddle_id);
    return {
      tester_id: testerId,
      brand_id: model.brand_id,
      product_id: model.product_id,
      demo_paddle_id: model.demo_paddle_id,
      model_name: model.name,
      power: rating?.power ?? null,
      pop: rating?.pop ?? null,
      control: rating?.control ?? null,
      spin: rating?.spin ?? null,
      forgiveness: rating?.forgiveness ?? null,
    };
  });
  const { error: testsError } = await admin
    .from("tester_tests")
    .upsert(testRows, { onConflict: "tester_id,brand_id,model_name", ignoreDuplicates: true });
  if (testsError) {
    console.error("Failed to save tester tests:", testsError.message);
    if (createdNewTester) await admin.from("testers").delete().eq("id", testerId);
    return { status: "error", message: t("form.error.genericSave") };
  }

  revalidatePath("/admin/contacts");
  revalidatePath("/admin/events");
  revalidatePath("/brand-portal/testers");
  revalidatePath("/brand-portal");
  revalidatePath("/brand-portal/products");
  revalidatePath("/admin/paddles");
  revalidatePublicContent();
  try {
    const [settings, brandsRes, offersRes] = await Promise.all([
      getSettings(),
      admin
        .from("brands")
        .select("id, name, slug, logo_url, website_url")
        .in("id", brandIds),
      admin
        .from("brand_offers")
        .select("brand_id, title, code, code_type, expires_at")
        .in("brand_id", brandIds)
        .eq("active", true)
        .order("created_at", { ascending: false }),
    ]);
    const todayIso = getTodayIso();
    const brandRows = new Map(
      ((brandsRes.data ?? []) as {
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        website_url: string | null;
      }[]).map((brand) => [brand.id, brand]),
    );
    const offerRows = ((offersRes.data ?? []) as {
      brand_id: string;
      title: string;
      code: string;
      code_type: string | null;
      expires_at: string | null;
    }[]).filter((offer) => !offer.expires_at || offer.expires_at >= todayIso);
    const emailBrands = brandIds.map((brandId) => {
      const brand = brandRows.get(brandId);
      const brandOffers = offerRows.filter((offer) => offer.brand_id === brandId);
      const attributionCode = pickAttributionCode(brandOffers, brand?.slug || brandId);
      return {
        id: brandId,
        name: brand?.name ?? "Brand",
        logoUrl: brand?.logo_url ?? null,
        attributionCode,
        models: selectedModels
          .filter((model) => model.brand_id === brandId)
          .map((model) => ({
            name: model.name,
            url: model.product_url || brand?.website_url || null,
          })),
        offers: brandOffers.filter(
          (offer) => normalizeOfferCodeType(offer.code_type) !== "attribution",
        ),
      };
    });
    const brandNames = emailBrands.map((brand) => brand.name);
    const recipient = settings.notificationEmail || settings.contactEmail;
    await Promise.allSettled([
      sendTesterConfirmation({
        to: email,
        name: fullName,
        locale,
        brands: emailBrands,
        eventTitle: activeEvent.title,
        contactId: testerId,
      }),
      recipient
        ? sendAdminNewTester(
            {
              full_name: fullName,
              email,
              country,
              region: rawRegion || null,
              city,
              brands: brandNames,
              eventTitle: activeEvent.title,
            },
            recipient,
            testerId,
          )
        : Promise.resolve({ sent: false }),
    ]);
  } catch (emailError) {
    console.error("Tester email error:", emailError);
  }
  return {
    status: "success",
    message: t("tester.success"),
  };
}

export async function updateTester(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const existing = await getScopedTester(context, id);
  if (!existing) redirect("/admin/contacts?tab=tester");
  const back = `/admin/testers/${id}`;
  const fullName = value(formData, "full_name");
  const email = value(formData, "email").toLowerCase();
  const phone = value(formData, "phone");
  const country = value(formData, "country");
  const rawRegion = value(formData, "region");
  const city = value(formData, "city");
  const eventId = value(formData, "event_id");
  const consentMarketing = formData.get("consent_marketing") === "yes";
  const brandIds = Array.from(new Set(formData.getAll("brand_ids").map((item) => String(item)).filter(Boolean)));

  if (fullName.length < 2 || city.length < 2 || !country) redirect(`${back}?error=invalid`);
  if (!isEmail(email)) redirect(`${back}?error=email`);
  if (phone.length > 40) redirect(`${back}?error=phone`);
  if (brandIds.length === 0) redirect(`${back}?error=brands`);
  const location = await resolveContactLocation({ region: rawRegion, country });
  if (location.error) redirect(`${back}?error=${location.error === "country" ? "invalid" : "region"}`);
  const region = location.region;
  const canonicalCountry = location.country ?? country;
  if (context.role === "staff") {
    const scope = await getStaffEffectiveScope(context.staff);
    if (!region || !staffScopeAllowsWithScope(scope, { region, country: canonicalCountry })) {
      redirect(`${back}?error=scope`);
    }
  }
  const admin = createAdminClient();
  const { data: brands } = await admin.from("brands").select("id").in("id", brandIds);
  if ((brands ?? []).length !== brandIds.length) redirect(`${back}?error=brands`);
  let validEventId: string | null = null;
  if (eventId) {
    const { data: event } = await admin.from("events").select("id, status").eq("id", eventId).maybeSingle();
    const eventRow = event as { id: string; status: string } | null;
    if (!eventRow) redirect(`${back}?error=event`);
    if (eventRow.status !== "upcoming" && eventId !== existing.event_id) redirect(`${back}?error=event`);
    validEventId = eventId;
  }
  const { error } = await admin
    .from("testers")
    .update({
      full_name: fullName.slice(0, 200),
      email: email.slice(0, 254),
      phone: phone ? phone.slice(0, 40) : null,
      country: canonicalCountry.slice(0, 120),
      region,
      city: city.slice(0, 120),
      brand_ids: brandIds,
      event_id: validEventId,
      consent_marketing: consentMarketing,
      consent_at: consentMarketing ? existing.consent_at ?? new Date().toISOString() : null,
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to update tester:", error.message);
    redirect(`${back}?error=save`);
  }
  const { data: currentTests } = await admin
    .from("tester_tests")
    .select("id, brand_id")
    .eq("tester_id", id);
  const removed = ((currentTests ?? []) as { id: string; brand_id: string }[]).filter(
    (row) => !brandIds.includes(row.brand_id),
  );
  if (removed.length > 0) {
    await admin.from("tester_tests").delete().in("id", removed.map((row) => row.id));
  }
  const existingBrands = new Set(
    ((currentTests ?? []) as { brand_id: string }[])
      .filter((row) => brandIds.includes(row.brand_id))
      .map((row) => row.brand_id),
  );
  const added = brandIds.filter((brandId) => !existingBrands.has(brandId));
  if (added.length > 0) {
    await admin.from("tester_tests").upsert(
      added.map((brandId) => ({
        tester_id: id,
        brand_id: brandId,
        product_id: null,
        demo_paddle_id: null,
        model_name: "Model not specified",
      })),
      { onConflict: "tester_id,brand_id,model_name", ignoreDuplicates: true },
    );
  }
  revalidatePath("/admin/contacts");
  revalidatePath(back);
  revalidatePath(`/admin/contacts/tester/${id}`);
  revalidatePath("/brand-portal/testers");
  revalidatePath("/brand-portal");
  revalidatePath("/admin", "layout");
  redirect(`${back}?saved=1`);
}

export async function deleteTester(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const admin = createAdminClient();
  await deleteContactNoteAttachmentsForRecord("tester", id);
  await admin.from("contact_notes").delete().eq("source", "tester").eq("record_id", id);
  const { error } = await admin.from("testers").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete tester:", error.message);
    redirect("/admin/contacts?tab=tester&error=delete");
  }
  await admin
    .from("email_messages")
    .update({ contact_source: null, contact_id: null })
    .eq("contact_source", "tester")
    .eq("contact_id", id);
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin", "layout");
}
