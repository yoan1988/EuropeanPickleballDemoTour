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
  const brandIds = Array.from(
    new Set(
      formData
        .getAll("brand_ids")
        .map((item) => String(item))
        .filter(Boolean),
    ),
  );
  const consent = formData.get("consent_marketing") === "yes";
  const eventId = value(formData, "event_id");
  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 2) fieldErrors.full_name = t("form.error.fullNameRequired");
  if (!isEmail(email)) fieldErrors.email = t("form.error.emailInvalid");
  if (phone && phone.length > 40) fieldErrors.phone = t("form.error.phoneTooLong");
  const location = await resolveContactLocation({ region: rawRegion, country, requireCountry: true });
  if (location.error === "country") fieldErrors.country = t("form.error.countryRequired");
  if (location.error === "region") fieldErrors.region = t("form.error.regionInvalid");
  if (!city) fieldErrors.city = t("form.error.cityRequired");
  if (brandIds.length === 0) fieldErrors.brand_ids = t("form.error.brandRequired");
  if (!consent) {
    fieldErrors.consent_marketing = t("form.error.marketingRequired");
  }
  let validEventId: string | null = null;
  if (eventId) {
    const adminEventCheck = createAdminClient();
    const { data: event } = await adminEventCheck
      .from("events")
      .select("id, status")
      .eq("id", eventId)
      .maybeSingle();
    if (!event || (event as { status: string }).status !== "upcoming") {
      fieldErrors.event_id = t("form.error.invalidEvent");
    } else {
      validEventId = eventId;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: t("form.error.checkFields"),
      fieldErrors,
    };
  }

  const admin = createAdminClient();
  const { data: brands } = await admin
    .from("brands")
    .select("id")
    .in("id", brandIds)
    .eq("visible", true);
  if ((brands ?? []).length !== brandIds.length) {
    return {
      status: "error",
      message: t("form.error.brandsUnavailable"),
    };
  }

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
  const { data: insertedTester, error } = await admin.from("testers").insert({
    full_name: fullName.slice(0, 200),
    email: email.slice(0, 254),
    phone: phone ? phone.slice(0, 40) : null,
    country: (location.country ?? country).slice(0, 120),
    region: location.region ?? null,
    city: city.slice(0, 120),
    locale,
    brand_ids: brandIds,
    event_id: validEventId,
    consent_marketing: true,
    consent_at: new Date().toISOString(),
    consent_version: COOKIE_CONSENT_VERSION,
    ip_hash: ipHash,
    user_agent: (headersList.get("user-agent") ?? "").slice(0, 500),
  }).select("id").single();

  if (error || !insertedTester) {
    console.error("Failed to save tester:", error.message);
    return {
      status: "error",
      message: t("form.error.genericSave"),
    };
  }

  revalidatePath("/admin/contacts");
  try {
    const [settings, brandsRes, eventRes] = await Promise.all([
      getSettings(),
      admin.from("brands").select("id, name").in("id", brandIds),
      validEventId
        ? admin.from("events").select("title").eq("id", validEventId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const brandNames = ((brandsRes.data ?? []) as { id: string; name: string }[])
      .map((item) => item.name);
    const eventTitle =
      (eventRes.data as { title?: string } | null)?.title ?? null;
    const recipient = settings.notificationEmail || settings.contactEmail;
    await Promise.allSettled([
      sendTesterConfirmation({
        to: email,
        name: fullName,
        locale,
        brands: brandNames,
        eventTitle,
        contactId: (insertedTester as { id: string }).id,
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
              eventTitle,
            },
            recipient,
            (insertedTester as { id: string }).id,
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
  revalidatePath("/admin/contacts");
  revalidatePath(back);
  revalidatePath("/admin/contacts");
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
