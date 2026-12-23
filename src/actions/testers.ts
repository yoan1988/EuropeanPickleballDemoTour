"use server";

import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validation";
import type { TesterFormState } from "@/lib/types";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function submitTester(
  _prevState: TesterFormState,
  formData: FormData,
): Promise<TesterFormState> {
  if (value(formData, "website_hp")) {
    return { status: "success", message: "Thank you! Your information has been saved." };
  }
  const startedAt = Number(value(formData, "form_started_at"));
  if (startedAt && Date.now() - startedAt < 1200) {
    return {
      status: "error",
      message: "Please take a moment to complete the form and try again.",
    };
  }

  const fullName = value(formData, "full_name");
  const email = value(formData, "email").toLowerCase();
  const phone = value(formData, "phone");
  const country = value(formData, "country");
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

  if (fullName.length < 2) fieldErrors.full_name = "Please enter your full name.";
  if (!isEmail(email)) fieldErrors.email = "Please enter a valid email address.";
  if (phone && phone.length > 40) fieldErrors.phone = "Phone number is too long.";
  if (!country) fieldErrors.country = "Please enter your country.";
  if (!city) fieldErrors.city = "Please enter your city.";
  if (brandIds.length === 0) fieldErrors.brand_ids = "Select at least one brand.";
  if (!consent) {
    fieldErrors.consent_marketing =
      "Please accept to receive marketing from the brand partner(s).";
  }
  let validEventId: string | null = null;
  if (eventId) {
    const adminEventCheck = createAdminClient();
    const { data: event } = await adminEventCheck
      .from("events")
      .select("id")
      .eq("id", eventId)
      .maybeSingle();
    if (!event) {
      fieldErrors.event_id = "Please select a valid event.";
    } else {
      validEventId = eventId;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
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
      message: "One of the selected brands is no longer available.",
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
      message: "Please wait a minute before sending another submission.",
    };
  }

  const { error } = await admin.from("testers").insert({
    full_name: fullName.slice(0, 200),
    email: email.slice(0, 254),
    phone: phone ? phone.slice(0, 40) : null,
    country: country.slice(0, 120),
    city: city.slice(0, 120),
    brand_ids: brandIds,
    event_id: validEventId,
    consent_marketing: true,
    consent_at: new Date().toISOString(),
    ip_hash: ipHash,
    user_agent: (headersList.get("user-agent") ?? "").slice(0, 500),
  });

  if (error) {
    console.error("Failed to save tester:", error.message);
    return {
      status: "error",
      message: "Something went wrong while saving your information. Please try again.",
    };
  }

  revalidatePath("/admin/testers");
  return {
    status: "success",
    message: "Thank you! Your tester information has been saved. The relevant brand partner(s) may contact you.",
  };
}

export async function deleteTester(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const admin = createAdminClient();
  const { error } = await admin.from("testers").delete().eq("id", id);
  if (error) console.error("Failed to delete tester:", error.message);
  revalidatePath("/admin/testers");
}
