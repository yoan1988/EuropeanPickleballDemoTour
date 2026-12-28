"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidatePublicContent } from "@/lib/revalidate-public";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { getTranslator } from "@/lib/i18n";
import { sendAdminNewJobApplication } from "@/lib/email";
import { sanitizeFilename } from "@/lib/email-attachments";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import { slugify } from "@/lib/slug";
import { isEmail, isValidDateString } from "@/lib/validation";
import {
  type ApplicationStatus,
  type EmploymentType,
  type JobOfferStatus,
  type WorkMode,
  isOfferPubliclyOpen,
} from "@/lib/hiring";

export interface JobOfferFormState {
  success?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export interface CareerFormState {
  success?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

const EMPLOYMENT_TYPES: EmploymentType[] = ["full_time", "part_time", "contract", "volunteer", "internship"];
const WORK_MODES: WorkMode[] = ["onsite", "hybrid", "remote"];
const OFFER_STATUSES: JobOfferStatus[] = ["draft", "open", "closed"];
const APPLICATION_STATUSES: ApplicationStatus[] = ["new", "reviewing", "shortlisted", "rejected", "hired"];
const CV_MAX_BYTES = 10 * 1024 * 1024;
const CV_TYPES = new Map([
  ["application/pdf", "pdf"],
  ["application/msword", "doc"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
]);

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function parseOfferForm(formData: FormData) {
  const title = value(formData, "title");
  const employmentType = value(formData, "employment_type");
  const workMode = value(formData, "work_mode");
  const rawLocations = [
    ...formData.getAll("locations").map((entry) => String(entry ?? "")),
    value(formData, "location_input"),
    value(formData, "location"),
  ]
    .map((entry) => entry.trim())
    .filter(Boolean);
  const seenLocations = new Set<string>();
  const locations: string[] = [];
  let locationError = "";
  for (const entry of rawLocations) {
    const normalized = entry.slice(0, 160);
    if (normalized.length < 2) {
      locationError = "Each location must be at least 2 characters.";
      continue;
    }
    const key = normalized.toLowerCase();
    if (seenLocations.has(key)) continue;
    seenLocations.add(key);
    locations.push(normalized);
  }
  const shortDescription = value(formData, "short_description");
  const description = value(formData, "description");
  const responsibilities = value(formData, "responsibilities");
  const requirements = value(formData, "requirements");
  const compensation = value(formData, "compensation");
  const status = value(formData, "status");
  const expiresAt = value(formData, "expires_at");
  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Enter a job title.";
  if (!EMPLOYMENT_TYPES.includes(employmentType as EmploymentType)) fieldErrors.employment_type = "Select an employment type.";
  if (!WORK_MODES.includes(workMode as WorkMode)) fieldErrors.work_mode = "Select a work mode.";
  if (locationError) fieldErrors.locations = locationError;
  else if (locations.length === 0) fieldErrors.locations = "Add at least one region or country.";
  else if (locations.length > 40) fieldErrors.locations = "You can add up to 40 locations per job offer.";
  if (description.length < 20) fieldErrors.description = "Add a job description (at least 20 characters).";
  if (expiresAt && !isValidDateString(expiresAt)) fieldErrors.expires_at = "Enter a valid expiry date.";
  if (!OFFER_STATUSES.includes(status as JobOfferStatus)) fieldErrors.status = "Select a valid status.";
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, error: "Please fix the highlighted fields." };
  }
  return {
    fieldErrors,
    data: {
      title: title.slice(0, 200),
      employment_type: employmentType as EmploymentType,
      work_mode: workMode as WorkMode,
      location: locations.join(", "),
      locations,
      short_description: shortDescription ? shortDescription.slice(0, 500) : null,
      description: description.slice(0, 8000),
      responsibilities: responsibilities ? responsibilities.slice(0, 4000) : null,
      requirements: requirements ? requirements.slice(0, 4000) : null,
      compensation: compensation ? compensation.slice(0, 300) : null,
      status: status as JobOfferStatus,
      expires_at: expiresAt || null,
    },
  };
}


async function resolveOfferImage(
  formData: FormData,
  existingUrl?: string | null,
): Promise<{ imageUrl?: string | null; error?: string; uploadedUrl?: string }> {
  const removeImage = value(formData, "remove_image") === "yes";
  let imageUrl: string | null = removeImage ? null : existingUrl ?? null;
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    const uploaded = await uploadImage(file, "jobs");
    if (uploaded.error) return { error: uploaded.error };
    imageUrl = uploaded.url ?? null;
    return { imageUrl, uploadedUrl: imageUrl ?? undefined };
  }
  return { imageUrl };
}

function revalidateHiring() {
  revalidatePath("/admin/hiring");
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  revalidatePublicContent();
}

async function allocateOfferSlug(title: string, excludeId?: string): Promise<string> {
  const admin = createAdminClient();
  const base = slugify(title).slice(0, 80) || "job";
  let candidate = base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    let query = admin.from("job_offers").select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
}

export async function createJobOffer(
  _prevState: JobOfferFormState,
  formData: FormData,
): Promise<JobOfferFormState> {
  const user = await requireAdmin();
  const parsed = parseOfferForm(formData);
  if (!parsed.data) return { error: parsed.error, fieldErrors: parsed.fieldErrors };
  const image = await resolveOfferImage(formData);
  if (image.error) return { error: image.error };
  const admin = createAdminClient();
  const slug = await allocateOfferSlug(parsed.data.title);
  const now = new Date().toISOString();
  const { error } = await admin.from("job_offers").insert({
    ...parsed.data,
    image_url: image.imageUrl ?? null,
    slug,
    published_at: parsed.data.status === "open" ? now : null,
    created_by_email: user.email ?? null,
    created_at: now,
    updated_at: now,
  });
  if (error) {
    console.error("Failed to create job offer:", error.message);
    if (image.uploadedUrl) await deleteMediaUrls([image.uploadedUrl]);
    return { error: "Could not create the job offer. Please try again." };
  }
  revalidateHiring();
  redirect("/admin/hiring?tab=offers&created=1");
}

export async function updateJobOffer(
  _prevState: JobOfferFormState,
  formData: FormData,
): Promise<JobOfferFormState> {
  await requireAdmin();
  const offerId = value(formData, "offer_id");
  if (!offerId) return { error: "Job offer not found." };
  const parsed = parseOfferForm(formData);
  if (!parsed.data) return { error: parsed.error, fieldErrors: parsed.fieldErrors };
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("job_offers")
    .select("id, published_at, status, image_url")
    .eq("id", offerId)
    .maybeSingle();
  const row = existing as { id: string; published_at: string | null; status: string; image_url: string | null } | null;
  if (!row) return { error: "Job offer not found." };
  const image = await resolveOfferImage(formData, row.image_url);
  if (image.error) return { error: image.error };
  const now = new Date().toISOString();
  const { error } = await admin
    .from("job_offers")
    .update({
      ...parsed.data,
      image_url: image.imageUrl,
      published_at: parsed.data.status === "open" ? row.published_at ?? now : row.published_at,
      updated_at: now,
    })
    .eq("id", offerId);
  if (error) {
    console.error("Failed to update job offer:", error.message);
    if (image.uploadedUrl) await deleteMediaUrls([image.uploadedUrl]);
    return { error: "Could not update the job offer. Please try again." };
  }
  if (row.image_url && row.image_url !== image.imageUrl) {
    await deleteMediaUrls([row.image_url]);
  }
  revalidateHiring();
  redirect("/admin/hiring?tab=offers&updated=1");
}

export async function setJobOfferStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const offerId = value(formData, "offer_id");
  const status = value(formData, "status");
  if (!offerId || !OFFER_STATUSES.includes(status as JobOfferStatus)) {
    redirect("/admin/hiring?tab=offers&error=offer");
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: existing } = await admin
    .from("job_offers")
    .select("published_at")
    .eq("id", offerId)
    .maybeSingle();
  const publishedAt = (existing as { published_at: string | null } | null)?.published_at ?? null;
  const { error } = await admin
    .from("job_offers")
    .update({
      status,
      published_at: status === "open" ? publishedAt ?? now : publishedAt,
      updated_at: now,
    })
    .eq("id", offerId);
  if (error) {
    console.error("Failed to update job offer status:", error.message);
    redirect("/admin/hiring?tab=offers&error=offer");
  }
  revalidateHiring();
  redirect("/admin/hiring?tab=offers&updated=1");
}

export async function deleteJobOffer(formData: FormData): Promise<void> {
  await requireAdmin();
  const offerId = value(formData, "offer_id");
  if (!offerId) redirect("/admin/hiring?tab=offers");
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("job_applications")
    .select("id")
    .eq("offer_id", offerId)
    .limit(1);
  if ((existing ?? []).length > 0) {
    redirect("/admin/hiring?tab=offers&error=offer_has_applications");
  }
  const { data: offerRow } = await admin.from("job_offers").select("image_url").eq("id", offerId).maybeSingle();
  const { error } = await admin.from("job_offers").delete().eq("id", offerId);
  if (error) {
    console.error("Failed to delete job offer:", error.message);
    redirect("/admin/hiring?tab=offers&error=offer");
  }
  const oldImage = (offerRow as { image_url: string | null } | null)?.image_url;
  if (oldImage) await deleteMediaUrls([oldImage]);
  revalidateHiring();
  redirect("/admin/hiring?tab=offers&deleted=1");
}

export async function updateJobApplication(formData: FormData): Promise<void> {
  await requireAdmin();
  const applicationId = value(formData, "application_id");
  const status = value(formData, "status");
  const adminNote = value(formData, "admin_note");
  if (!applicationId || !APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
    redirect("/admin/hiring?tab=applications&error=application");
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("job_applications")
    .update({
      status,
      admin_note: adminNote ? adminNote.slice(0, 4000) : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", applicationId);
  if (error) {
    console.error("Failed to update job application:", error.message);
    redirect(`/admin/hiring/applications/${applicationId}?error=save`);
  }
  revalidateHiring();
  revalidatePath(`/admin/hiring/applications/${applicationId}`);
  redirect(`/admin/hiring/applications/${applicationId}?saved=1`);
}

export async function submitJobApplication(
  _prevState: CareerFormState,
  formData: FormData,
): Promise<CareerFormState> {
  const t = await getTranslator(value(formData, "_locale"));
  if (value(formData, "website_hp")) {
    return { success: true, message: t("career.successMessage") };
  }
  const startedAt = Number(value(formData, "form_started_at"));
  if (startedAt && Date.now() - startedAt < 1000) {
    return { error: t("form.error.takeMoment") };
  }
  const offerId = value(formData, "offer_id");
  const fullName = value(formData, "full_name");
  const email = value(formData, "email").toLowerCase();
  const phone = value(formData, "phone");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const instagramAccount = value(formData, "instagram_account");
  const tiktokAccount = value(formData, "tiktok_account");
  const playsPickleballRaw = value(formData, "plays_pickleball");
  const duprRaw = value(formData, "dupr_rating");
  const coverNote = value(formData, "cover_note");
  const consent = formData.get("consent") === "yes";
  const fieldErrors: Record<string, string> = {};

  const admin = createAdminClient();
  const { data: offer } = offerId
    ? await admin.from("job_offers").select("id, title, status, expires_at").eq("id", offerId).maybeSingle()
    : { data: null };
  const offerRow = offer as { id: string; title: string; status: JobOfferStatus; expires_at: string | null } | null;
  if (!offerRow || !isOfferPubliclyOpen(offerRow)) {
    return { error: t("career.error.positionClosed") };
  }
  if (fullName.length < 2) fieldErrors.full_name = t("form.error.fullNameRequired");
  if (!isEmail(email)) fieldErrors.email = t("form.error.emailInvalid");
  if (phone.length > 60) fieldErrors.phone = t("career.error.whatsappTooLong");
  if (country.length < 2) fieldErrors.country = t("form.error.countryRequired");
  else if (country.length > 160) fieldErrors.country = t("career.error.countryTooLong");
  if (city.length < 2) fieldErrors.city = t("form.error.cityRequired");
  else if (city.length > 160) fieldErrors.city = t("career.error.cityTooLong");
  if (instagramAccount.length > 100) fieldErrors.instagram_account = t("career.error.instagramTooLong");
  if (tiktokAccount.length > 100) fieldErrors.tiktok_account = t("career.error.tiktokTooLong");
  if (playsPickleballRaw !== "yes" && playsPickleballRaw !== "no") {
    fieldErrors.plays_pickleball = t("career.error.playsRequired");
  }
  let duprRating: number | null = null;
  if (playsPickleballRaw === "yes") {
    const parsedDupr = Number(duprRaw);
    if (!duprRaw || !Number.isFinite(parsedDupr) || parsedDupr < 0 || parsedDupr > 10) {
      fieldErrors.dupr_rating = t("career.error.duprInvalid");
    } else {
      duprRating = Math.round(parsedDupr * 100) / 100;
    }
  }
  if (coverNote.length > 4000) fieldErrors.cover_note = t("career.error.coverTooLong");
  if (!consent) fieldErrors.consent = t("form.error.consentRequired");

  const cvEntry = formData.get("cv");
  const cvFile = cvEntry instanceof File && cvEntry.size > 0 ? cvEntry : null;
  if (cvFile) {
    const mime = cvFile.type || "";
    const ext = cvFile.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExt = ["pdf", "doc", "docx"];
    if (!CV_TYPES.has(mime) && !allowedExt.includes(ext)) {
      fieldErrors.cv = t("career.error.cvType");
    } else if (cvFile.size > CV_MAX_BYTES) {
      fieldErrors.cv = t("career.error.cvTooLarge");
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: t("form.error.checkFields"), fieldErrors };
  }

  let cvPath: string | null = null;
  let cvFilename: string | null = null;
  if (cvFile) {
    const buffer = Buffer.from(await cvFile.arrayBuffer());
    const safeName = sanitizeFilename(cvFile.name);
    const mime = cvFile.type || (safeName.endsWith(".pdf") ? "application/pdf" : "application/octet-stream");
    cvPath = `applications/${offerRow.id}/${randomUUID()}-${safeName}`;
    cvFilename = safeName;
    const { error: uploadError } = await admin.storage.from("hiring").upload(cvPath, buffer, {
      contentType: mime,
      upsert: false,
    });
    if (uploadError) {
      console.error("Failed to upload application CV:", uploadError.message);
      return { error: t("career.error.cvUpload") };
    }
  }

  const now = new Date().toISOString();
  const { data: inserted, error } = await admin
    .from("job_applications")
    .insert({
      offer_id: offerRow.id,
      full_name: fullName.slice(0, 160),
      email,
      phone: phone || null,
      location: `${city}, ${country}`.slice(0, 160),
      country: country.slice(0, 160),
      city: city.slice(0, 160),
      instagram_account: instagramAccount ? instagramAccount.slice(0, 100) : null,
      tiktok_account: tiktokAccount ? tiktokAccount.slice(0, 100) : null,
      plays_pickleball: playsPickleballRaw === "yes",
      dupr_rating: playsPickleballRaw === "yes" ? duprRating : null,
      cover_note: coverNote || null,
      cv_path: cvPath,
      cv_filename: cvFilename,
      status: "new",
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create job application:", error?.message);
    if (cvPath) await admin.storage.from("hiring").remove([cvPath]);
    return { error: t("form.error.genericSave") };
  }
  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (recipient) {
      await sendAdminNewJobApplication({
        recipient,
        applicationId: (inserted as { id: string }).id,
        applicantName: fullName,
        applicantEmail: email,
        offerTitle: offerRow.title,
      });
    }
  } catch (emailError) {
    console.error("Job application admin email error:", emailError);
  }
  revalidateHiring();
  return { success: true, message: t("career.successMessage") };
}
