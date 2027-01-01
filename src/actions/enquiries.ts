"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { getTranslator } from "@/lib/i18n";
import { getRegions, isValidRegion } from "@/lib/regions";
import {
  sendAdminBrandRequestNotification,
  sendBrandRequestConfirmation,
  sendEnquiryConfirmation,
  sendEnquiryNotification,
} from "@/lib/email";
import { resolveLocale } from "@/lib/i18n";
import { isEmail, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { Enquiry, EnquiryFormState, EnquiryType } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function submitBrandEnquiry(
  _prevState: EnquiryFormState,
  formData: FormData,
): Promise<EnquiryFormState> {
  return handleEnquiry("brand", formData);
}

export async function submitClubEnquiry(
  _prevState: EnquiryFormState,
  formData: FormData,
): Promise<EnquiryFormState> {
  return handleEnquiry("club", formData);
}

export async function submitPlayerEnquiry(
  _prevState: EnquiryFormState,
  formData: FormData,
): Promise<EnquiryFormState> {
  return handleEnquiry("player", formData);
}

async function handleEnquiry(
  type: EnquiryType,
  formData: FormData,
): Promise<EnquiryFormState> {
  const t = await getTranslator(value(formData, "_locale"));
  // Honeypot: silently accept bot submissions without storing them.
  if (value(formData, "website_hp")) {
    return { status: "success", message: t(`enquiry.success.${type}`) };
  }

  const startedAt = Number(value(formData, "form_started_at"));
  if (startedAt && Date.now() - startedAt < 1200) {
    return {
      status: "error",
      message: t("form.error.takeMoment"),
    };
  }

  const fieldErrors: Record<string, string> = {};
  const contactName = value(formData, "contact_name");
  const email = value(formData, "email").toLowerCase();
  const phone = value(formData, "phone");
  const whatsapp = value(formData, "whatsapp");
  const wechat = value(formData, "wechat");
  const zalo = value(formData, "zalo");
  const organization = value(formData, "organization");
  const country = value(formData, "country");
  const rawRegion = value(formData, "region");
  const city = value(formData, "city");
  const rawWebsite = value(formData, "website");
  const instagram = value(formData, "instagram");
  const tiktok = value(formData, "tiktok");
  const preferredDates = value(formData, "preferred_dates");
  const message = value(formData, "message");
  const rawParticipants = value(formData, "estimated_participants");
  const consent = formData.get("consent") === "yes";

  if (contactName.length < 2) {
    fieldErrors.contact_name = t("form.error.nameRequired");
  }
  if (!isEmail(email)) {
    fieldErrors.email = t("form.error.emailInvalid");
  }
  if (type === "player" && message.length < 5) {
    fieldErrors.message = t("form.error.messageRequired");
  }
  if (message.length > 5000) {
    fieldErrors.message = t("form.error.messageTooLong");
  }
  if (rawRegion) {
    const regions = await getRegions();
    if (!isValidRegion(rawRegion, regions)) {
      fieldErrors.region = t("form.error.regionInvalid");
    }
  }
  if (!consent) {
    fieldErrors.consent = t("form.error.consentRequired");
  }

  let website: string | null = null;

  if (type === "brand") {
    if (organization.length < 2) {
      fieldErrors.organization = t("form.error.orgRequired");
    }
    if (rawWebsite) {
      website = normalizeUrl(rawWebsite);
      if (!isValidHttpUrl(website)) {
        fieldErrors.website = t("form.error.websiteInvalid");
      }
    }
  } else if (type === "club") {
    const participants = Number(rawParticipants);
    if (!rawParticipants || !Number.isInteger(participants) || participants < 10 || participants > 100) {
      fieldErrors.estimated_participants = t("form.error.participantsRequired");
    }
    if (organization.length < 2) {
      fieldErrors.organization = t("form.error.clubOrgRequired");
    }
    if (!city) fieldErrors.city = t("form.error.cityRequired");
    if (!country) fieldErrors.country = t("form.error.countryRequired");
    if (rawWebsite) website = rawWebsite.slice(0, 300);
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: t("form.error.checkFields"),
      fieldErrors,
    };
  }

  const headersList = await headers();
  const forwardedFor = headersList.get("x-forwarded-for") ?? "";
  const ip = forwardedFor.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256")
    .update(`${ip}:${process.env.IP_HASH_SALT ?? "epdt-demo-tour"}`)
    .digest("hex");

  const supabase = createAdminClient();

  const { data: recent } = await supabase
    .from("enquiries")
    .select("id")
    .eq("ip_hash", ipHash)
    .gte("created_at", new Date(Date.now() - 60_000).toISOString())
    .limit(1);

  if (recent && recent.length > 0) {
    return {
      status: "error",
      message: t("form.error.waitMinute"),
    };
  }

  const locale = await resolveLocale(value(formData, "_locale"));
  let resolvedRegion = rawRegion || null;
  if (type === "club" && country) {
    const { data: marketCountries } = await supabase
      .from("market_countries")
      .select("code, name, region_code");
    const normalized = country.trim().toLowerCase();
    const match = ((marketCountries ?? []) as { code: string; name: string; region_code: string | null }[])
      .find(
        (row) =>
          row.name?.toLowerCase() === normalized ||
          row.code?.toLowerCase() === normalized,
      );
    if (match?.region_code) resolvedRegion = match.region_code;
  }
  const payload = {
    type,
    contact_name: contactName.slice(0, 200),
    email: email.slice(0, 254),
    phone: phone ? phone.slice(0, 50) : null,
    whatsapp: whatsapp ? whatsapp.slice(0, 50) : null,
    wechat: wechat ? wechat.slice(0, 100) : null,
    zalo: zalo ? zalo.slice(0, 100) : null,
    organization: organization ? organization.slice(0, 200) : null,
    country: country ? country.slice(0, 120) : null,
    region: resolvedRegion,
    city: city ? city.slice(0, 120) : null,
    website: website ? website.slice(0, 300) : null,
    instagram: instagram ? instagram.slice(0, 200) : null,
    tiktok: tiktok ? tiktok.slice(0, 200) : null,
    preferred_dates: preferredDates ? preferredDates.slice(0, 200) : null,
    message: (type === "brand"
      ? message || `Brand page request${organization ? ` — ${organization}` : ""}`
      : message
    ).slice(0, 5000),
    estimated_participants: type === "club" ? Number(rawParticipants) : null,
    status: "new",
    locale,
    consent: true,
    consent_at: new Date().toISOString(),
    ip_hash: ipHash,
    user_agent: (headersList.get("user-agent") ?? "").slice(0, 500),
    entry_source: "website",
  };

  const { data: inserted, error } = await supabase
    .from("enquiries")
    .insert(payload)
    .select("*")
    .single();

  if (error || !inserted) {
    console.error("Failed to save enquiry:", error?.message);
    return {
      status: "error",
      message: t("form.error.genericMessage"),
    };
  }

  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    const row = inserted as Enquiry;
    await Promise.allSettled([
      recipient
        ? type === "brand"
          ? sendAdminBrandRequestNotification(row, recipient)
          : sendEnquiryNotification(row, recipient)
        : Promise.resolve({ sent: false }),
      row.email
        ? type === "brand"
          ? sendBrandRequestConfirmation({
              to: row.email,
              name: row.contact_name,
              brandName: row.organization ?? "your brand",
              locale,
              contactId: row.id,
            })
          : sendEnquiryConfirmation({
              to: row.email,
              name: row.contact_name,
              locale,
              contactId: row.id,
            })
        : Promise.resolve({ sent: false }),
    ]);
  } catch (emailError) {
    console.error("Notification error:", emailError);
  }

  return { status: "success", message: t(`enquiry.success.${type}`) };
}
