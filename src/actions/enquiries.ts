"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { sendEnquiryNotification } from "@/lib/email";
import { isEmail, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { Enquiry, EnquiryFormState, EnquiryType } from "@/lib/types";

const SUCCESS_MESSAGES: Record<EnquiryType, string> = {
  brand:
    "Thank you! Your brand enquiry has been received. We’ll get back to you shortly to discuss the next steps.",
  club: "Thank you! Your club or organizer enquiry has been received. We’ll be in touch soon.",
  player: "Thanks for reaching out! We’ll get back to you as soon as possible.",
};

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
  // Honeypot: silently accept bot submissions without storing them.
  if (value(formData, "website_hp")) {
    return { status: "success", message: SUCCESS_MESSAGES[type] };
  }

  const startedAt = Number(value(formData, "form_started_at"));
  if (startedAt && Date.now() - startedAt < 1200) {
    return {
      status: "error",
      message: "Please take a moment to complete the form and try again.",
    };
  }

  const fieldErrors: Record<string, string> = {};
  const contactName = value(formData, "contact_name");
  const email = value(formData, "email").toLowerCase();
  const organization = value(formData, "organization");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const rawWebsite = value(formData, "website");
  const instagram = value(formData, "instagram");
  const preferredDates = value(formData, "preferred_dates");
  const message = value(formData, "message");
  const consent = formData.get("consent") === "yes";

  if (contactName.length < 2) {
    fieldErrors.contact_name = "Please enter your name.";
  }
  if (!isEmail(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }
  if (message.length < 5) {
    fieldErrors.message = "Please write a short message.";
  }
  if (message.length > 5000) {
    fieldErrors.message = "Message is too long (5,000 characters max).";
  }
  if (!consent) {
    fieldErrors.consent = "Please accept the privacy policy to continue.";
  }

  let website: string | null = null;

  if (type === "brand") {
    if (organization.length < 2) {
      fieldErrors.organization = "Please enter your brand name.";
    }
    if (!country) fieldErrors.country = "Please enter your country.";
    if (!instagram) fieldErrors.instagram = "Please enter your Instagram profile.";
    if (!rawWebsite) {
      fieldErrors.website = "Please enter your website.";
    } else {
      website = normalizeUrl(rawWebsite);
      if (!isValidHttpUrl(website)) {
        fieldErrors.website = "Please enter a valid website URL.";
      }
    }
  } else if (type === "club") {
    if (organization.length < 2) {
      fieldErrors.organization = "Please enter your club or organization name.";
    }
    if (!city) fieldErrors.city = "Please enter your city.";
    if (!country) fieldErrors.country = "Please enter your country.";
    if (rawWebsite) website = rawWebsite.slice(0, 300);
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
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
      message: "Please wait a minute before sending another message.",
    };
  }

  const payload = {
    type,
    contact_name: contactName.slice(0, 200),
    email: email.slice(0, 254),
    organization: organization ? organization.slice(0, 200) : null,
    country: country ? country.slice(0, 120) : null,
    city: city ? city.slice(0, 120) : null,
    website: website ? website.slice(0, 300) : null,
    instagram: instagram ? instagram.slice(0, 200) : null,
    preferred_dates: preferredDates ? preferredDates.slice(0, 200) : null,
    message: message.slice(0, 5000),
    status: "new",
    consent: true,
    consent_at: new Date().toISOString(),
    ip_hash: ipHash,
    user_agent: (headersList.get("user-agent") ?? "").slice(0, 500),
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
      message: "Something went wrong while sending your message. Please try again.",
    };
  }

  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (recipient) {
      await sendEnquiryNotification(inserted as Enquiry, recipient);
    }
  } catch (emailError) {
    console.error("Notification error:", emailError);
  }

  return { status: "success", message: SUCCESS_MESSAGES[type] };
}
