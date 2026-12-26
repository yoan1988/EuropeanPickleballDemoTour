"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidDateString, isValidHttpUrl, normalizeUrl } from "@/lib/validation";
import type { EventCategory, EventFormState } from "@/lib/types";
import { getRegions, isValidRegion } from "@/lib/regions";
import { getEventPriceFor, getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import {
  getStaffEffectiveScope,
  staffScopeAllowsWithScope,
} from "@/lib/admin-scope";
import { getSettings } from "@/lib/data";
import { notifyIndexNowPaths } from "@/lib/indexnow";
import { getEventProposal } from "@/lib/event-proposals";
import { deleteMediaUrls, uploadImage } from "@/lib/uploads";
import {
  sendAdminEventProposal,
  sendStaffEventProposalStatus,
} from "@/lib/email";

const CATEGORIES: EventCategory[] = ["TOURNAMENT", "CLUB_DEMO"];

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function revalidateProposalPaths() {
  revalidatePath("/admin/events/propose");
  revalidatePath("/admin/event-proposals");
  revalidatePath("/admin/events");
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
}

export async function submitEventProposal(
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff?.id) {
    return { error: "Only staff accounts can submit event proposals." };
  }
  const staffId = context.staff.id;
  const title = value(formData, "title");
  const city = value(formData, "city");
  const country = value(formData, "country");
  const region = value(formData, "region");
  const venue = value(formData, "venue");
  const startDate = value(formData, "start_date");
  const endDate = value(formData, "end_date");
  const category = value(formData, "category") as EventCategory;
  const description = value(formData, "description");
  const rawExternalUrl = value(formData, "external_url");
  const rawEstimatedPlayers = value(formData, "estimated_players");
  const rawBudget = value(formData, "budget");
  const imageFile = formData.get("image");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Title is required.";
  if (!city) fieldErrors.city = "City is required.";
  if (!country) fieldErrors.country = "Country is required.";
  const regions = await getRegions();
  if (!isValidRegion(region, regions)) fieldErrors.region = "Region is required.";
  if (!isValidDateString(startDate)) fieldErrors.start_date = "Start date is required.";
  if (endDate && !isValidDateString(endDate)) fieldErrors.end_date = "End date is invalid.";
  if (isValidDateString(startDate) && isValidDateString(endDate) && endDate < startDate) {
    fieldErrors.end_date = "End date cannot be before the start date.";
  }
  if (!CATEGORIES.includes(category)) fieldErrors.category = "Invalid category.";
  let estimatedPlayers: number | null = null;
  if (rawEstimatedPlayers) {
    const parsed = Number(rawEstimatedPlayers);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
      fieldErrors.estimated_players = "Estimated players must be a whole number between 1 and 100,000.";
    } else {
      estimatedPlayers = parsed;
    }
  }
  let budgetCents = 0;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(rawBudget)) {
    fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
  } else {
    budgetCents = Math.round(Number(rawBudget) * 100);
    if (!Number.isFinite(budgetCents) || budgetCents < 0 || budgetCents > 100_000_000) {
      fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
    }
  }
  let externalUrl: string | null = null;
  if (rawExternalUrl) {
    externalUrl = normalizeUrl(rawExternalUrl);
    if (!isValidHttpUrl(externalUrl)) {
      fieldErrors.external_url = "Enter a valid URL (https://…).";
    }
  }
  const marketCountries = await getMarketCountries();
  const matchedCountry = marketCountries.find(
    (item) => item.name.toLowerCase() === country.trim().toLowerCase(),
  );
  if (matchedCountry?.region_code && matchedCountry.region_code !== region) {
    const regionName =
      regions.find((item) => item.code === matchedCountry.region_code)?.name ??
      matchedCountry.region_code;
    fieldErrors.region = `${country} belongs to ${regionName}. Select the matching region.`;
  }
  const staffScope = await getStaffEffectiveScope(context.staff);
  if (!staffScopeAllowsWithScope(staffScope, { region, country })) {
    fieldErrors.region = "You can only propose events in your assigned region and country scope.";
    fieldErrors.country = "Select a country inside your assigned scope.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  let imageUrl: string | null = null;
  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await uploadImage(imageFile, "events");
    if (upload.error) return { error: upload.error };
    imageUrl = upload.url ?? null;
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin.from("event_proposals").insert({
    staff_id: staffId,
    title: title.slice(0, 240),
    category,
    city: city.slice(0, 160),
    country: country.slice(0, 160),
    region,
    venue: venue ? venue.slice(0, 240) : null,
    start_date: startDate,
    end_date: endDate || null,
    description: description ? description.slice(0, 4000) : null,
    external_url: externalUrl,
    estimated_players: estimatedPlayers,
    budget_cents: budgetCents,
    image_url: imageUrl,
    status: "pending",
    created_at: now,
    updated_at: now,
  });
  if (error) {
    console.error("Failed to submit event proposal:", error.message);
    return { error: "Could not save the event proposal. Please try again." };
  }

  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (recipient) {
      await sendAdminEventProposal({
        recipient,
        staffEmail: context.user.email ?? context.staff.email,
        title,
        category,
        city,
        country,
        startDate,
        endDate,
        budgetCents,
        venue,
        estimatedPlayers,
      });
    }
  } catch (error) {
    console.error("Event proposal admin email error:", error);
  }

  revalidateProposalPaths();
  redirect("/admin/events/propose?submitted=1");
}

export async function approveEventProposal(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const id = value(formData, "proposal_id");
  const adminNote = value(formData, "admin_note");
  if (!id) redirect("/admin/event-proposals");
  const proposal = await getEventProposal(id);
  if (!proposal) redirect("/admin/event-proposals?error=missing");
  if (proposal.status !== "pending") redirect("/admin/event-proposals?error=invalid");

  const admin = createAdminClient();
  const { data: staffData } = await admin
    .from("staff_users")
    .select("id, email, active, regions, countries")
    .eq("id", proposal.staff_id)
    .maybeSingle();
  const staff = staffData as {
    id: string;
    email: string;
    active: boolean;
    regions: string[] | null;
    countries: string[] | null;
  } | null;
  if (!staff || !staff.active) redirect("/admin/event-proposals?error=staff");
  const proposingScope = await getStaffEffectiveScope(staff);
  if (!staffScopeAllowsWithScope(proposingScope, { region: proposal.region, country: proposal.country })) {
    redirect("/admin/event-proposals?error=staff_scope");
  }

  const [pricing, locations] = await Promise.all([
    getEventPriceFor(proposal.region, proposal.category),
    getShippingLocations(true),
  ]);
  const shippingLocation = resolveShippingLocation(locations, proposal.region, proposal.country);
  if (!pricing || !shippingLocation) redirect("/admin/event-proposals?error=config");

  const { data: existingEvents } = await admin
    .from("events")
    .select("id, start_date, sort_order")
    .order("sort_order", { ascending: true });
  const ordered = (existingEvents ?? []) as {
    id: string;
    start_date: string;
    sort_order: number;
  }[];
  let insertIndex = ordered.findIndex((item) => item.start_date > proposal.start_date);
  if (insertIndex === -1) insertIndex = ordered.length;
  const now = new Date().toISOString();
  const { data: inserted, error } = await admin
    .from("events")
    .insert({
      title: proposal.title,
      city: proposal.city,
      country: proposal.country,
      region: proposal.region,
      venue: proposal.venue,
      start_date: proposal.start_date,
      end_date: proposal.end_date,
      category: proposal.category,
      description: proposal.description,
      image_url: proposal.image_url,
      external_url: proposal.external_url,
      status: "upcoming",
      sort_order: insertIndex,
      price_cents: pricing.amountCents,
      pricing_track: pricing.track,
      currency: pricing.currency,
      manager_staff_id: proposal.staff_id,
      budget_cents: proposal.budget_cents,
      financial_status: "pending",
      settlement_status: "pending",
      estimated_players: proposal.estimated_players,
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to approve event proposal:", error?.message);
    redirect("/admin/event-proposals?error=save");
  }
  const eventId = (inserted as { id: string }).id;

  await Promise.all(
    ordered.map((item, index) => {
      const newOrder = index >= insertIndex ? index + 1 : index;
      if (newOrder === item.sort_order) return Promise.resolve();
      return admin.from("events").update({ sort_order: newOrder }).eq("id", item.id);
    }),
  );

  const { error: updateError } = await admin
    .from("event_proposals")
    .update({
      status: "approved",
      admin_note: adminNote ? adminNote.slice(0, 1000) : null,
      reviewed_by_email: adminUser.email ?? null,
      reviewed_at: now,
      created_event_id: eventId,
      updated_at: now,
    })
    .eq("id", proposal.id)
    .eq("status", "pending");
  if (updateError) {
    console.error("Failed to update approved proposal:", updateError.message);
    await admin.from("events").delete().eq("id", eventId);
    redirect("/admin/event-proposals?error=save");
  }

  if (staff.email) {
    try {
      await sendStaffEventProposalStatus({
        to: staff.email,
        staffEmail: staff.email,
        title: proposal.title,
        status: "approved",
        adminNote,
        eventId,
      });
    } catch (error) {
      console.error("Event proposal approved email error:", error);
    }
  }

  revalidateProposalPaths();
  revalidatePath("/");
  revalidatePath("/admin/accounting");
  await notifyIndexNowPaths(["/"]);
  redirect("/admin/event-proposals?approved=1");
}

export async function rejectEventProposal(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const id = value(formData, "proposal_id");
  const adminNote = value(formData, "admin_note");
  if (!id) redirect("/admin/event-proposals");
  if (adminNote.length < 2) redirect("/admin/event-proposals?error=note");
  const proposal = await getEventProposal(id);
  if (!proposal) redirect("/admin/event-proposals?error=missing");
  if (proposal.status !== "pending") redirect("/admin/event-proposals?error=invalid");

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("event_proposals")
    .update({
      status: "rejected",
      admin_note: adminNote.slice(0, 1000),
      reviewed_by_email: adminUser.email ?? null,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", proposal.id)
    .eq("status", "pending");
  if (error) {
    console.error("Failed to reject event proposal:", error.message);
    redirect("/admin/event-proposals?error=save");
  }
  if (proposal.staff_email) {
    try {
      await sendStaffEventProposalStatus({
        to: proposal.staff_email,
        staffEmail: proposal.staff_email,
        title: proposal.title,
        status: "rejected",
        adminNote,
      });
    } catch (error) {
      console.error("Event proposal rejected email error:", error);
    }
  }
  revalidateProposalPaths();
  redirect("/admin/event-proposals?rejected=1");
}


export async function withdrawEventProposal(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff?.id) redirect("/admin/events/propose");
  const id = value(formData, "proposal_id");
  if (!id) redirect("/admin/events/propose");
  const proposal = await getEventProposal(id);
  if (!proposal || proposal.staff_id !== context.staff.id) {
    redirect("/admin/events/propose?error=missing");
  }
  if (proposal.status === "approved") {
    redirect("/admin/events/propose?error=invalid");
  }
  const admin = createAdminClient();
  const { error } = await admin.from("event_proposals").delete().eq("id", id).eq("staff_id", context.staff.id);
  if (error) {
    console.error("Failed to withdraw event proposal:", error.message);
    redirect("/admin/events/propose?error=save");
  }
  await deleteMediaUrls([proposal.image_url]).catch(() => undefined);
  revalidateProposalPaths();
  redirect("/admin/events/propose?withdrawn=1");
}


async function parseProposalFields(formData: FormData): Promise<{
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: {
    title: string;
    city: string;
    country: string;
    region: string;
    venue: string;
    startDate: string;
    endDate: string;
    category: EventCategory;
    description: string;
    externalUrl: string | null;
    estimatedPlayers: number | null;
    budgetCents: number;
  };
}> {
  const title = value(formData, "title");
  const city = value(formData, "city");
  const country = value(formData, "country");
  const region = value(formData, "region");
  const venue = value(formData, "venue");
  const startDate = value(formData, "start_date");
  const endDate = value(formData, "end_date");
  const category = value(formData, "category") as EventCategory;
  const description = value(formData, "description");
  const rawExternalUrl = value(formData, "external_url");
  const rawEstimatedPlayers = value(formData, "estimated_players");
  const rawBudget = value(formData, "budget");

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = "Title is required.";
  if (!city) fieldErrors.city = "City is required.";
  if (!country) fieldErrors.country = "Country is required.";
  const regions = await getRegions();
  if (!isValidRegion(region, regions)) fieldErrors.region = "Region is required.";
  if (!isValidDateString(startDate)) fieldErrors.start_date = "Start date is required.";
  if (endDate && !isValidDateString(endDate)) fieldErrors.end_date = "End date is invalid.";
  if (isValidDateString(startDate) && isValidDateString(endDate) && endDate < startDate) {
    fieldErrors.end_date = "End date cannot be before the start date.";
  }
  if (!CATEGORIES.includes(category)) fieldErrors.category = "Invalid category.";
  let estimatedPlayers: number | null = null;
  if (rawEstimatedPlayers) {
    const parsed = Number(rawEstimatedPlayers);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
      fieldErrors.estimated_players = "Estimated players must be a whole number between 1 and 100,000.";
    } else {
      estimatedPlayers = parsed;
    }
  }
  let budgetCents = 0;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(rawBudget)) {
    fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
  } else {
    budgetCents = Math.round(Number(rawBudget) * 100);
    if (!Number.isFinite(budgetCents) || budgetCents < 0 || budgetCents > 100_000_000) {
      fieldErrors.budget_cents = "Enter a valid approved direct-expense budget (max €1,000,000).";
    }
  }
  let externalUrl: string | null = null;
  if (rawExternalUrl) {
    externalUrl = normalizeUrl(rawExternalUrl);
    if (!isValidHttpUrl(externalUrl)) fieldErrors.external_url = "Enter a valid URL (https://…).";
  }
  const marketCountries = await getMarketCountries();
  const matchedCountry = marketCountries.find(
    (item) => item.name.toLowerCase() === country.trim().toLowerCase(),
  );
  if (!matchedCountry) {
    fieldErrors.country = "Select a valid market country.";
  } else if (matchedCountry.region_code && matchedCountry.region_code !== region) {
    const regionName = regions.find((item) => item.code === matchedCountry.region_code)?.name ?? matchedCountry.region_code;
    fieldErrors.region = `${country} belongs to ${regionName}. Select the matching region.`;
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  return {
    data: {
      title,
      city,
      country: matchedCountry?.name ?? country,
      region,
      venue,
      startDate,
      endDate,
      category,
      description,
      externalUrl,
      estimatedPlayers,
      budgetCents,
    },
  };
}

async function resolveProposalImage(
  formData: FormData,
  existingUrl: string | null,
): Promise<{ imageUrl?: string | null; error?: string }> {
  const removeImage = formData.get("remove_image") === "yes";
  const imageFile = formData.get("image");
  let imageUrl: string | null = removeImage ? null : existingUrl;
  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await uploadImage(imageFile, "events");
    if (upload.error) return { error: upload.error };
    imageUrl = upload.url ?? imageUrl;
  }
  if (existingUrl && imageUrl !== existingUrl) {
    await deleteMediaUrls([existingUrl]).catch(() => undefined);
  }
  return { imageUrl };
}

export async function updateEventProposal(
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff?.id) {
    return { error: "Only staff accounts can edit event proposals." };
  }
  const proposalId = value(formData, "proposal_id");
  const proposal = await getEventProposal(proposalId);
  if (!proposal || proposal.staff_id !== context.staff.id) {
    return { error: "Event proposal not found." };
  }
  if (proposal.status === "approved") {
    return { error: "Approved proposals cannot be edited." };
  }
  const parsed = await parseProposalFields(formData);
  if (parsed.error || !parsed.data) return { error: parsed.error, fieldErrors: parsed.fieldErrors };
  const scope = await getStaffEffectiveScope(context.staff);
  if (!staffScopeAllowsWithScope(scope, { region: parsed.data.region, country: parsed.data.country })) {
    return {
      error: "You can only propose events in your assigned region and country scope.",
      fieldErrors: { country: "Select a country inside your assigned scope." },
    };
  }
  const image = await resolveProposalImage(formData, proposal.image_url);
  if (image.error) return { error: image.error };
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("event_proposals")
    .update({
      title: parsed.data.title.slice(0, 240),
      category: parsed.data.category,
      city: parsed.data.city.slice(0, 160),
      country: parsed.data.country.slice(0, 160),
      region: parsed.data.region,
      venue: parsed.data.venue ? parsed.data.venue.slice(0, 240) : null,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate || null,
      description: parsed.data.description ? parsed.data.description.slice(0, 4000) : null,
      external_url: parsed.data.externalUrl,
      estimated_players: parsed.data.estimatedPlayers,
      budget_cents: parsed.data.budgetCents,
      image_url: image.imageUrl ?? null,
      status: "pending",
      admin_note: null,
      reviewed_by_email: null,
      reviewed_at: null,
      updated_at: now,
    })
    .eq("id", proposal.id)
    .eq("staff_id", context.staff.id)
    .in("status", ["pending", "rejected"]);
  if (error) {
    console.error("Failed to update event proposal:", error.message);
    return { error: "Could not save the event proposal. Please try again." };
  }
  revalidateProposalPaths();
  redirect("/admin/events/propose?updated=1");
}

export async function adminUpdateEventProposal(
  _prevState: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const adminUser = await requireAdmin();
  const proposalId = value(formData, "proposal_id");
  const proposal = await getEventProposal(proposalId);
  if (!proposal) return { error: "Event proposal not found." };
  if (proposal.status !== "pending") return { error: "Only pending proposals can be edited." };
  const parsed = await parseProposalFields(formData);
  if (parsed.error || !parsed.data) return { error: parsed.error, fieldErrors: parsed.fieldErrors };
  const image = await resolveProposalImage(formData, proposal.image_url);
  if (image.error) return { error: image.error };
  const admin = createAdminClient();
  const { error } = await admin
    .from("event_proposals")
    .update({
      title: parsed.data.title.slice(0, 240),
      category: parsed.data.category,
      city: parsed.data.city.slice(0, 160),
      country: parsed.data.country.slice(0, 160),
      region: parsed.data.region,
      venue: parsed.data.venue ? parsed.data.venue.slice(0, 240) : null,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate || null,
      description: parsed.data.description ? parsed.data.description.slice(0, 4000) : null,
      external_url: parsed.data.externalUrl,
      estimated_players: parsed.data.estimatedPlayers,
      budget_cents: parsed.data.budgetCents,
      image_url: image.imageUrl ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", proposal.id)
    .eq("status", "pending");
  if (error) {
    console.error("Failed to admin-update event proposal:", error.message);
    return { error: "Could not save the event proposal. Please try again." };
  }
  revalidateProposalPaths();
  redirect(`/admin/event-proposals?updated=1&admin=${encodeURIComponent(adminUser.email ?? "")}`);
}
