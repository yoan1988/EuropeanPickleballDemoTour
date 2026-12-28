import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export type JobOfferStatus = "draft" | "open" | "closed";
export type EmploymentType = "full_time" | "part_time" | "contract" | "volunteer" | "internship";
export type WorkMode = "onsite" | "hybrid" | "remote";
export type ApplicationStatus = "new" | "reviewing" | "shortlisted" | "rejected" | "hired";

export interface JobOffer {
  id: string;
  title: string;
  slug: string;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  location: string;
  locations?: string[] | null;
  image_url?: string | null;
  short_description: string | null;
  description: string;
  responsibilities: string | null;
  requirements: string | null;
  compensation: string | null;
  status: JobOfferStatus;
  expires_at: string | null;
  published_at: string | null;
  sort_order: number;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobApplication {
  id: string;
  offer_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  country?: string | null;
  city?: string | null;
  instagram_account?: string | null;
  tiktok_account?: string | null;
  plays_pickleball?: boolean | null;
  dupr_rating?: number | string | null;
  cover_note: string | null;
  cv_path: string | null;
  cv_filename: string | null;
  portfolio_url: string | null;
  linkedin_url: string | null;
  status: ApplicationStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  job_offers?: { title?: string; slug?: string } | { title?: string; slug?: string }[] | null;
}

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  volunteer: "Volunteer",
  internship: "Internship",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  onsite: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const JOB_OFFER_STATUS_LABELS: Record<JobOfferStatus, string> = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  new: "New",
  reviewing: "Reviewing",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  hired: "Hired",
};

export const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  new: "bg-brand/10 text-brand-ink",
  reviewing: "bg-amber-100 text-amber-800",
  shortlisted: "bg-blue-100 text-blue-800",
  rejected: "bg-slate-100 text-slate-600",
  hired: "bg-emerald-100 text-emerald-700",
};

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function jobOfferLocations(offer: Pick<JobOffer, "locations" | "location">): string[] {
  const list = Array.isArray(offer.locations)
    ? offer.locations.map((item) => item.trim()).filter(Boolean)
    : [];
  if (list.length > 0) return list;
  return offer.location && offer.location.trim() ? [offer.location.trim()] : [];
}

export function jobOfferLocationLabel(offer: Pick<JobOffer, "locations" | "location">): string {
  return jobOfferLocations(offer).join(" · ");
}

export function applicationOffer(application: JobApplication): { title?: string; slug?: string } | null {
  return one(application.job_offers);
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isOfferPubliclyOpen(offer: Pick<JobOffer, "status" | "expires_at">, today = todayString()): boolean {
  if (offer.status !== "open") return false;
  return !offer.expires_at || offer.expires_at >= today;
}

async function loadPublicJobOffers(): Promise<JobOffer[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("job_offers")
    .select("*")
    .eq("status", "open")
    .order("sort_order", { ascending: true })
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load public job offers:", error.message);
    return [];
  }
  return ((data ?? []) as JobOffer[]).filter((offer) => isOfferPubliclyOpen(offer));
}

export const getPublicJobOffers = unstable_cache(loadPublicJobOffers, ["public-job-offers"], {
  tags: ["public", "jobs"],
  revalidate: 3600,
});

export async function getAllJobOffers(): Promise<JobOffer[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("job_offers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load job offers:", error.message);
    return [];
  }
  return (data ?? []) as JobOffer[];
}

export async function getJobOffer(id: string): Promise<JobOffer | null> {
  if (!id) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("job_offers")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data as JobOffer;
}

export async function getJobApplicationCountsByOffer(): Promise<Record<string, number>> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("job_applications").select("offer_id");
  if (error) {
    console.error("Failed to count job applications:", error.message);
    return {};
  }
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { offer_id: string }[]) {
    counts[row.offer_id] = (counts[row.offer_id] ?? 0) + 1;
  }
  return counts;
}

export async function getJobApplications(filters?: {
  offerId?: string;
  status?: ApplicationStatus | "";
  q?: string;
}): Promise<JobApplication[]> {
  const admin = createAdminClient();
  let query = admin
    .from("job_applications")
    .select("*, job_offers(title, slug)")
    .order("created_at", { ascending: false });
  if (filters?.offerId) query = query.eq("offer_id", filters.offerId);
  if (filters?.status) query = query.eq("status", filters.status);
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load job applications:", error.message);
    return [];
  }
  const term = (filters?.q ?? "").trim().toLowerCase();
  const rows = (data ?? []) as JobApplication[];
  if (!term) return rows;
  return rows.filter((row) => {
    const offer = applicationOffer(row);
    return [row.full_name, row.email, row.phone ?? "", offer?.title ?? "", row.location ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });
}

export async function getJobApplication(id: string): Promise<JobApplication | null> {
  if (!id) return null;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("job_applications")
    .select("*, job_offers(title, slug)")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data as JobApplication;
}

export async function getApplicationCvSignedUrl(cvPath: string | null): Promise<string | null> {
  if (!cvPath) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("hiring").createSignedUrl(cvPath, 60 * 10);
  if (error) {
    console.error("Failed to sign application CV:", error.message);
    return null;
  }
  return data?.signedUrl ?? null;
}
