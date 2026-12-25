"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getKnownTags, getScopedEnquiry, getScopedTester } from "@/lib/admin-crm";
import { isEmail, isValidDateString } from "@/lib/validation";
import { isValidNextActionTime } from "@/lib/next-action";
import { getRegions } from "@/lib/regions";
import { scopeAllowed } from "@/lib/admin-scope";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

const TYPES: EnquiryType[] = ["brand", "club", "player", "other"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function normalizeTags(
  values: string[],
  category: string,
  allowed: string[],
): string[] {
  const tags = new Set<string>([category]);
  for (const item of values) {
    const tag = item.trim().toLowerCase();
    if (allowed.includes(tag)) tags.add(tag);
    if (tags.size >= 20) break;
  }
  return Array.from(tags);
}

function revalidateContactPaths(source: "enquiry" | "tester", id: string) {
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/testers");
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath(`/admin/testers/${id}`);
  revalidatePath(source === "enquiry" ? "/admin" : "/admin/testers");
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

  const admin = createAdminClient();

  // Website submissions are immutable contact data: only internal CRM fields
  // (role, pipeline status, next action) may be changed by admin or staff.
  if ((existing.entry_source ?? "website") === "website") {
    const { error } = await admin
      .from("enquiries")
      .update({
        role_title: roleTitle ? roleTitle.slice(0, 160) : null,
        status,
        next_action_date: nextActionDate,
        next_action_time: nextActionTime,
      })
      .eq("id", id);
    if (error) {
      console.error("Failed to update enquiry internal fields:", error.message);
      redirect(`/admin/enquiries/${id}?error=save`);
    }
    revalidateContactPaths("enquiry", id);
    redirect(`/admin/enquiries/${id}?saved=1`);
  }

  const type = value(formData, "type") as EnquiryType;
  const contactName = value(formData, "contact_name");
  const email = value(formData, "email").toLowerCase();
  const organization = value(formData, "organization");
  const region = value(formData, "region");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const website = value(formData, "website");
  const instagram = value(formData, "instagram");
  const preferredDates = value(formData, "preferred_dates");
  const message = value(formData, "message");
  const rawParticipants = value(formData, "estimated_participants");

  if (
    !TYPES.includes(type) ||
    contactName.length < 2 ||
    !isEmail(email) ||
    !STATUSES.includes(status) ||
    (rawNextAction && !isValidDateString(rawNextAction))
  ) {
    redirect(`/admin/enquiries/${id}?error=invalid`);
  }

  let participants: number | null = null;
  if (type === "club") {
    const parsed = Number(rawParticipants);
    if (!Number.isInteger(parsed) || parsed < 10 || parsed > 100) {
      redirect(`/admin/enquiries/${id}?error=participants`);
    }
    participants = parsed;
  }

  const allowedTags = await getKnownTags();
  const { error } = await admin
    .from("enquiries")
    .update({
      type,
      contact_name: contactName.slice(0, 200),
      email: email.slice(0, 254),
      organization: organization ? organization.slice(0, 200) : null,
      role_title: roleTitle ? roleTitle.slice(0, 160) : null,
      region: region || null,
      country: country ? country.slice(0, 120) : null,
      city: city ? city.slice(0, 120) : null,
      website: website ? website.slice(0, 300) : null,
      instagram: instagram ? instagram.slice(0, 200) : null,
      preferred_dates: preferredDates ? preferredDates.slice(0, 200) : null,
      message: message.slice(0, 5000),
      estimated_participants: participants,
      next_action_date: nextActionDate,
      next_action_time: nextActionTime,
      status,
      tags: normalizeTags(
        (existing.tags ?? []).filter(
          (tag) => tag !== existing.type && allowedTags.includes(tag),
        ),
        type,
        allowedTags,
      ),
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
      .select("id")
      .eq("id", staffId)
      .eq("active", true)
      .maybeSingle();
    if (!staff) redirect(`/admin/enquiries/${id}?error=assign`);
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

export async function updateEnquiryStatus(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as EnquiryStatus;
  if (!id || !STATUSES.includes(status)) return;
  const existing = await getScopedEnquiry(context, id);
  if (!existing) return;
  const admin = createAdminClient();
  const { error } = await admin.from("enquiries").update({ status }).eq("id", id);
  if (error) console.error("Failed to update enquiry status:", error.message);
  revalidateContactPaths("enquiry", id);
}

export async function quickUpdateEnquiryStatus(formData: FormData): Promise<void> {
  await updateEnquiryStatus(formData);
}

export async function updateContactTags(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const source = value(formData, "source") === "tester" ? "tester" : "enquiry";
  const id = value(formData, "id");
  const selectedTags = formData.getAll("tags").map((item) => String(item));
  const record =
    source === "tester"
      ? await getScopedTester(context, id)
      : await getScopedEnquiry(context, id);
  if (!record) return;
  const category = source === "tester" ? "tester" : (record as { type: string }).type;
  const tags = normalizeTags(selectedTags, category, await getKnownTags());
  const admin = createAdminClient();
  const { error } = await admin
    .from(source === "tester" ? "testers" : "enquiries")
    .update({ tags })
    .eq("id", id);
  if (error) console.error("Failed to update tags:", error.message);
  revalidateContactPaths(source, id);
}

export async function addContactNote(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const source = value(formData, "source") === "tester" ? "tester" : "enquiry";
  const id = value(formData, "id");
  const body = value(formData, "body");
  if (!body || body.length > 2000) return;
  const record =
    source === "tester"
      ? await getScopedTester(context, id)
      : await getScopedEnquiry(context, id);
  if (!record) return;
  const admin = createAdminClient();
  const { error } = await admin.from("contact_notes").insert({
    source,
    record_id: id,
    author_id: context.user.id,
    author_email: context.user.email ?? null,
    body,
  });
  if (error) console.error("Failed to add note:", error.message);
  revalidateContactPaths(source, id);
}

export async function deleteEnquiry(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = createAdminClient();
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) console.error("Failed to delete enquiry:", error.message);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin/pipeline");
  revalidatePath("/admin/contacts");
  revalidatePath("/admin");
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
}

export async function createContact(
  _prevState: CreateContactState,
  formData: FormData,
): Promise<CreateContactState> {
  const context = await requireStaffContext();
  const type = value(formData, "type") as EnquiryType;
  const contactName = value(formData, "contact_name");
  const email = value(formData, "email").toLowerCase();
  const organization = value(formData, "organization");
  const roleTitle = value(formData, "role_title");
  const region = value(formData, "region");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const website = value(formData, "website");
  const instagram = value(formData, "instagram");
  const preferredDates = value(formData, "preferred_dates");
  const message = value(formData, "message");
  const rawParticipants = value(formData, "estimated_participants");
  const selectedTags = formData.getAll("tags").map((item) => String(item));
  const requestedStaffId = value(formData, "assigned_staff_id");

  if (!TYPES.includes(type)) return { error: "Select a contact type." };
  if (contactName.length < 2) return { error: "Contact name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (!region) return { error: "Select a region." };
  if (!country) return { error: "Country is required." };
  const regions = await getRegions();
  if (!regions.some((item) => item.code === region)) {
    return { error: "Select a valid region." };
  }
  if (!scopeAllowed(context, { region, country })) {
    return { error: "This region/country is outside your assigned scope." };
  }
  let participants: number | null = null;
  if (type === "club") {
    const parsed = Number(rawParticipants);
    if (!Number.isInteger(parsed) || parsed < 10 || parsed > 100) {
      return { error: "Participant estimate must be between 10 and 100." };
    }
    participants = parsed;
  }
  const admin = createAdminClient();
  let assignedStaffId: string | null = null;
  if (context.role === "staff") {
    // Staff-created contacts are automatically assigned to their creator + admin.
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
      type,
      contact_name: contactName.slice(0, 200),
      email: email.slice(0, 254),
      organization: organization ? organization.slice(0, 200) : null,
      role_title: roleTitle ? roleTitle.slice(0, 160) : null,
      region,
      country: country.slice(0, 120),
      city: city ? city.slice(0, 120) : null,
      website: website ? website.slice(0, 300) : null,
      instagram: instagram ? instagram.slice(0, 200) : null,
      preferred_dates: preferredDates ? preferredDates.slice(0, 200) : null,
      message: message.slice(0, 5000),
      estimated_participants: participants,
      next_action_date: null,
      tags: normalizeTags(selectedTags, type, await getKnownTags()),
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
