"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { getStaffEffectiveScope, staffScopeAllowsWithScope } from "@/lib/admin-scope";
import { resolveContactLocation } from "@/lib/contact-location";
import { isValidDateString } from "@/lib/validation";
import { readContactFormValues, validateContactCore, validateParticipants } from "@/lib/contact-fields";
import { isValidNextActionTime } from "@/lib/next-action";
import { getRegions } from "@/lib/regions";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";
import {
  deleteContactNoteAttachmentsForRecord,
  deleteStoredNoteAttachments,
  stageNoteAttachments,
} from "@/lib/note-attachments";

const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done", "archived"];

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function filesFromForm(formData: FormData): File[] {
  return formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

function revalidateContactPaths(source: "enquiry" | "tester", id: string) {
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/contacts");
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath(`/admin/testers/${id}`);
  revalidatePath(`/admin/contacts/${source}/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
}

export async function updateEnquiry(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const existing = await getScopedEnquiry(context, id);
  if (!existing) redirect("/admin/enquiries");

  const roleTitle = value(formData, "role_title");
  const status = value(formData, "status") as EnquiryStatus;
  const rawNextAction = value(formData, "next_action_date");
  const rawNextActionTime = value(formData, "next_action_time");
  const nextActionDate =
    rawNextAction && isValidDateString(rawNextAction) ? rawNextAction : null;
  const nextActionTime =
    nextActionDate && rawNextActionTime && isValidNextActionTime(rawNextActionTime)
      ? rawNextActionTime
      : null;

  if (
    !STATUSES.includes(status) ||
    (rawNextAction && !isValidDateString(rawNextAction)) ||
    (rawNextActionTime && !isValidNextActionTime(rawNextActionTime))
  ) {
    redirect(`/admin/enquiries/${id}?error=invalid`);
  }
  if (status === "archived" && existing.status !== "archived") {
    redirect(`/admin/enquiries/${id}?error=archive`);
  }

  const admin = createAdminClient();

  // Website submissions are immutable contact data: only internal CRM fields
  // (role, pipeline status, next action) may be changed by admin or staff.
  if ((existing.entry_source ?? "website") === "website") {
    const website = value(formData, "website");
    const instagram = value(formData, "instagram");
    const tiktok = value(formData, "tiktok");
    const phone = value(formData, "phone");
    const whatsapp = value(formData, "whatsapp");
    const wechat = value(formData, "wechat");
    const zalo = value(formData, "zalo");
    const update: Record<string, unknown> = {
      role_title: roleTitle ? roleTitle.slice(0, 160) : null,
      status,
      next_action_date: nextActionDate,
      next_action_time: nextActionTime,
    };
    // Submitted values stay immutable. Admin/staff may only fill empty fields.
    if (!existing.website && website) update.website = website.slice(0, 300);
    if (!existing.instagram && instagram) update.instagram = instagram.slice(0, 200);
    if (!existing.tiktok && tiktok) update.tiktok = tiktok.slice(0, 200);
    if (!existing.phone && phone) update.phone = phone.slice(0, 50);
    if (!existing.whatsapp && whatsapp) update.whatsapp = whatsapp.slice(0, 50);
    if (!existing.wechat && wechat) update.wechat = wechat.slice(0, 100);
    if (!existing.zalo && zalo) update.zalo = zalo.slice(0, 100);
    const { error } = await admin
      .from("enquiries")
      .update(update)
      .eq("id", id);
    if (error) {
      console.error("Failed to update enquiry internal fields:", error.message);
      redirect(`/admin/enquiries/${id}?error=save`);
    }
    revalidateContactPaths("enquiry", id);
    redirect(`/admin/enquiries/${id}?saved=1`);
  }

  const values = readContactFormValues(formData);
  const regions = await getRegions();
  const coreErrors = validateContactCore(values, regions);
  const participantResult = validateParticipants(values.type, values.rawParticipants);
  if (Object.keys(coreErrors).length > 0) {
    redirect(`/admin/enquiries/${id}?error=invalid`);
  }
  if (participantResult.error) {
    redirect(`/admin/enquiries/${id}?error=participants`);
  }
  const type = values.type as EnquiryType;
  const contactName = values.contact_name;
  const email = values.email;
  const phone = values.phone;
  const whatsapp = values.whatsapp;
  const wechat = values.wechat;
  const zalo = values.zalo;
  const organization = values.organization;
  const location = await resolveContactLocation({ region: values.region, country: values.country });
  if (location.error) redirect(`/admin/enquiries/${id}?error=invalid`);
  const region = location.region;
  const country = location.country;
  if (context.role === "staff") {
    const scope = await getStaffEffectiveScope(context.staff);
    const locationChanged = region !== (existing.region ?? null) || country !== (existing.country ?? null);
    if (locationChanged) {
      if (!region || !country || !staffScopeAllowsWithScope(scope, { region, country })) {
        redirect(`/admin/enquiries/${id}?error=scope`);
      }
    }
  }
  const city = values.city;
  const website = values.website;
  const instagram = values.instagram;
  const preferredDates = values.preferred_dates;
  const message = values.message;
  const participants = participantResult.value;

  const { error } = await admin
    .from("enquiries")
    .update({
      type,
      contact_name: contactName.slice(0, 200),
      email: email.slice(0, 254),
      phone: phone ? phone.slice(0, 50) : null,
      whatsapp: whatsapp ? whatsapp.slice(0, 50) : null,
      wechat: wechat ? wechat.slice(0, 100) : null,
      zalo: zalo ? zalo.slice(0, 100) : null,
      organization: organization ? organization.slice(0, 200) : null,
      role_title: roleTitle ? roleTitle.slice(0, 160) : null,
      region: region || null,
      country: country ? country.slice(0, 120) : null,
      city: city ? city.slice(0, 120) : null,
      website: website ? website.slice(0, 300) : null,
      instagram: instagram ? instagram.slice(0, 200) : null,
      tiktok: values.tiktok ? values.tiktok.slice(0, 200) : null,
      preferred_dates: preferredDates ? preferredDates.slice(0, 200) : null,
      message: message.slice(0, 5000),
      estimated_participants: participants,
      next_action_date: nextActionDate,
      next_action_time: nextActionTime,
      status,
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to update enquiry:", error.message);
    redirect(`/admin/enquiries/${id}?error=save`);
  }
  revalidateContactPaths("enquiry", id);
  redirect(`/admin/enquiries/${id}?saved=1`);
}

export async function assignEnquiry(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  const staffId = value(formData, "staff_id");
  const returnTo = value(formData, "return");
  if (!id) redirect("/admin/enquiries");
  const admin = createAdminClient();
  const { data: existing } = await admin.from("enquiries").select("id").eq("id", id).maybeSingle();
  if (!existing) redirect("/admin/enquiries");

  if (staffId) {
    const { data: staff } = await admin
      .from("staff_users")
      .select("id, regions, countries")
      .eq("id", staffId)
      .eq("active", true)
      .maybeSingle();
    if (!staff) redirect(`/admin/enquiries/${id}?error=assign`);
    const { data: enquiryLocation } = await admin
      .from("enquiries")
      .select("region, country")
      .eq("id", id)
      .maybeSingle();
    const loc = enquiryLocation as { region: string | null; country: string | null } | null;
    if (loc?.region && loc?.country) {
      const scope = await getStaffEffectiveScope(staff as { id: string; regions: string[]; countries: string[] });
      if (!staffScopeAllowsWithScope(scope, { region: loc.region, country: loc.country })) {
        redirect(`/admin/enquiries/${id}?error=assign_scope`);
      }
    }
  }
  const { error } = await admin
    .from("enquiries")
    .update({
      assigned_staff_id: staffId || null,
      assigned_at: staffId ? new Date().toISOString() : null,
    })
    .eq("id", id);
  if (error) {
    console.error("Failed to assign enquiry:", error.message);
    redirect(`/admin/enquiries/${id}?error=assign`);
  }
  revalidateContactPaths("enquiry", id);
  revalidatePath("/admin/emails");
  const targets: Record<string, string> = {
    enquiries: "/admin/enquiries",
    pipeline: "/admin/pipeline",
    contacts: "/admin/contacts",
  };
  const target = targets[returnTo] ?? `/admin/enquiries/${id}`;
  redirect(`${target}?assigned=1`);
}

export async function archiveEnquiry(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const existing = await getScopedEnquiry(context, id);
  if (!existing) redirect("/admin/enquiries");
  if (existing.status !== "done") redirect(`/admin/enquiries/${id}?error=archive`);
  const admin = createAdminClient();
  const { error } = await admin.from("enquiries").update({ status: "archived" }).eq("id", id);
  if (error) {
    console.error("Failed to archive enquiry:", error.message);
    redirect(`/admin/enquiries/${id}?error=archive`);
  }
  revalidateContactPaths("enquiry", id);
  const returnTo = value(formData, "return");
  if (returnTo === "pipeline") redirect("/admin/pipeline?archived=1");
  if (returnTo === "enquiries") redirect("/admin/enquiries?archived=1");
  redirect(`/admin/enquiries/${id}?archived=1`);
}

export async function restoreEnquiry(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const existing = await getScopedEnquiry(context, id);
  if (!existing) redirect("/admin/enquiries");
  if (existing.status !== "archived") redirect(`/admin/enquiries/${id}`);
  const admin = createAdminClient();
  const { error } = await admin.from("enquiries").update({ status: "done" }).eq("id", id);
  if (error) {
    console.error("Failed to restore enquiry:", error.message);
    redirect(`/admin/enquiries/${id}?error=archive`);
  }
  revalidateContactPaths("enquiry", id);
  const returnTo = value(formData, "return");
  if (returnTo === "pipeline") redirect("/admin/pipeline?status=archived&restored=1");
  if (returnTo === "enquiries") redirect("/admin/enquiries?status=archived&restored=1");
  redirect(`/admin/enquiries/${id}?restored=1`);
}

export async function updateEnquiryStatus(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as EnquiryStatus;
  if (!id || !STATUSES.includes(status)) return;
  const existing = await getScopedEnquiry(context, id);
  if (!existing) return;
  if (status === "archived" && existing.status !== "archived") return;
  const admin = createAdminClient();
  const { error } = await admin.from("enquiries").update({ status }).eq("id", id);
  if (error) console.error("Failed to update enquiry status:", error.message);
  revalidateContactPaths("enquiry", id);
}

export async function quickUpdateEnquiryStatus(formData: FormData): Promise<void> {
  await updateEnquiryStatus(formData);
}

export async function addContactNote(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const source = value(formData, "source") === "tester" ? "tester" : "enquiry";
  const id = value(formData, "id");
  const body = value(formData, "body");
  const basePath = `/admin/contacts/${source}/${id}`;
  const activityPath = `${basePath}?tab=activity`;
  if (!id) redirect("/admin/pipeline");
  if (!body || body.length > 2000) redirect(`${activityPath}&note_error=body`);
  const record =
    source === "tester"
      ? await getScopedTester(context, id)
      : await getScopedEnquiry(context, id);
  if (!record) redirect("/admin/pipeline");
  const staged = await stageNoteAttachments(filesFromForm(formData));
  if (staged.error) {
    redirect(`${activityPath}&note_error=${staged.error.includes("type") || staged.error.includes("large") || staged.error.includes("Maximum") || staged.error.includes("total") ? "attachment" : "save"}`);
  }
  const admin = createAdminClient();
  const { data: note, error } = await admin
    .from("contact_notes")
    .insert({
      source,
      record_id: id,
      author_id: context.user.id,
      author_email: context.user.email ?? null,
      body,
    })
    .select("id")
    .single();
  if (error || !note) {
    console.error("Failed to add note:", error?.message);
    await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
    redirect(`${activityPath}&note_error=save`);
  }
  const noteId = (note as { id: string }).id;
  if (staged.attachments.length > 0) {
    const { error: attachError } = await admin.from("note_attachments").insert(
      staged.attachments.map((attachment) => ({
        note_kind: "contact_note",
        note_id: noteId,
        filename: attachment.filename,
        content_type: attachment.contentType,
        size_bytes: attachment.size,
        storage_path: attachment.storagePath,
        uploaded_by_email: context.user.email ?? null,
      })),
    );
    if (attachError) {
      console.error("Failed to link contact note attachments:", attachError.message);
      await admin.from("contact_notes").delete().eq("id", noteId);
      await deleteStoredNoteAttachments(staged.attachments.map((item) => item.storagePath));
      redirect(`${activityPath}&note_error=save`);
    }
  }
  revalidateContactPaths(source, id);
  redirect(`${activityPath}&note_added=1`);
}

export async function deleteEnquiry(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = createAdminClient();
  await deleteContactNoteAttachmentsForRecord("enquiry", id);
  await supabase.from("contact_notes").delete().eq("source", "enquiry").eq("record_id", id);
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete enquiry:", error.message);
    redirect("/admin/enquiries?error=delete");
  }
  await supabase
    .from("email_messages")
    .update({ contact_source: null, contact_id: null })
    .eq("contact_source", "enquiry")
    .eq("contact_id", id);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
  redirect("/admin/enquiries?deleted=1");
}


export async function updateEnquiryNextAction(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = value(formData, "id");
  const rawDate = value(formData, "next_action_date");
  const rawTime = value(formData, "next_action_time");
  const existing = await getScopedEnquiry(context, id);
  if (!existing) return;
  const nextDate = rawDate && isValidDateString(rawDate) ? rawDate : null;
  const nextTime = nextDate && rawTime && isValidNextActionTime(rawTime) ? rawTime : null;
  const admin = createAdminClient();
  const { error } = await admin
    .from("enquiries")
    .update({ next_action_date: nextDate, next_action_time: nextTime })
    .eq("id", id);
  if (error) console.error("Failed to update next action date:", error.message);
  revalidateContactPaths("enquiry", id);
}

export interface CreateContactState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function createContact(
  _prevState: CreateContactState,
  formData: FormData,
): Promise<CreateContactState> {
  const context = await requireStaffContext();
  const values = readContactFormValues(formData);
  const requestedStaffId = value(formData, "assigned_staff_id");
  const regions = await getRegions();
  const coreErrors = validateContactCore(values, regions);
  if (Object.keys(coreErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors: coreErrors };
  }
  const participantResult = validateParticipants(values.type, values.rawParticipants);
  if (participantResult.error) {
    return { error: participantResult.error, fieldErrors: { estimated_participants: participantResult.error } };
  }
  const location = await resolveContactLocation({
    region: values.region,
    country: values.country,
    requireCountry: context.role === "staff",
  });
  if (location.error) {
    return {
      error: "Select a valid country and matching region.",
      fieldErrors: {
        [location.error]: location.error === "country" ? "Select a valid country." : "Select the matching region.",
      },
    };
  }
  values.region = location.region ?? "";
  values.country = location.country ?? "";
  if (context.role === "staff") {
    const staff = context.staff;
    if (!staff) return { error: "Staff account could not be resolved." };
    const staffScope = await getStaffEffectiveScope(staff);
    if (!values.region || !values.country || !staffScopeAllowsWithScope(staffScope, { region: values.region, country: values.country })) {
      return { error: "This location is outside your assigned scope.", fieldErrors: { country: "Outside your assigned scope." } };
    }
  }
  const admin = createAdminClient();
  let assignedStaffId: string | null = null;
  if (context.role === "staff") {
    if (!context.staff?.id) return { error: "Staff account could not be resolved." };
    assignedStaffId = context.staff.id;
  } else if (requestedStaffId) {
    const { data: staff } = await admin
      .from("staff_users")
      .select("id")
      .eq("id", requestedStaffId)
      .eq("active", true)
      .maybeSingle();
    if (!staff) return { error: "Select an active staff member." };
    assignedStaffId = requestedStaffId;
  }
  const { data: inserted, error } = await admin
    .from("enquiries")
    .insert({
      type: values.type,
      contact_name: values.contact_name.slice(0, 200),
      email: values.email.slice(0, 254),
      phone: values.phone ? values.phone.slice(0, 50) : null,
      whatsapp: values.whatsapp ? values.whatsapp.slice(0, 50) : null,
      wechat: values.wechat ? values.wechat.slice(0, 100) : null,
      zalo: values.zalo ? values.zalo.slice(0, 100) : null,
      organization: values.organization ? values.organization.slice(0, 200) : null,
      role_title: values.role_title ? values.role_title.slice(0, 160) : null,
      region: values.region || null,
      country: values.country ? values.country.slice(0, 120) : null,
      city: values.city ? values.city.slice(0, 120) : null,
      website: values.website ? values.website.slice(0, 300) : null,
      instagram: values.instagram ? values.instagram.slice(0, 200) : null,
      tiktok: values.tiktok ? values.tiktok.slice(0, 200) : null,
      preferred_dates: values.preferred_dates ? values.preferred_dates.slice(0, 200) : null,
      message: values.message.slice(0, 5000),
      estimated_participants: participantResult.value,
      next_action_date: null,
      status: "new",
      locale: "en",
      consent: false,
      consent_at: null,
      ip_hash: "manual-entry",
      user_agent: "admin-contact",
      entry_source: context.role === "admin" ? "admin" : "staff",
      created_by_email: context.user.email ?? null,
      assigned_staff_id: assignedStaffId,
      assigned_at: assignedStaffId ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create contact:", error?.message);
    return { error: "Could not create the contact. Please try again." };
  }
  revalidateContactPaths("enquiry", (inserted as { id: string }).id);
  redirect("/admin/pipeline?created=1");
}
