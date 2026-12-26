import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminContext, StaffAccount } from "@/lib/auth";
import {
  applyEnquiryScope,
  applyScope,
  getStaffEffectiveScope,
} from "@/lib/admin-scope";
import type { Enquiry, EnquiryStatus, EnquiryType, Tester } from "@/lib/types";
import {
  getNoteAttachmentsForNotes,
  type NoteAttachmentRow,
} from "@/lib/note-attachments";

export interface PipelineFilters {
  type?: EnquiryType | "all";
  status?: EnquiryStatus | "all";
  region?: string;
  country?: string;
  from?: string;
  to?: string;
  nextAction?: "overdue" | "today" | "upcoming" | "none";
  staff?: string;
}

export interface EnquiryInboxFilters {
  type?: EnquiryType | "all";
  status?: EnquiryStatus | "all";
  region?: string;
  country?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
}

export interface ContactFilters {
  q?: string;
  source?: "all" | "enquiry" | "tester";
  type?: string;
  status?: string;
  region?: string;
  country?: string;
  from?: string;
  to?: string;
  brand?: string;
  event?: string;
  minParticipants?: string;
  maxParticipants?: string;
  page?: number;
}

export interface ContactDirectoryRow {
  source: "enquiry" | "tester";
  id: string;
  type: string;
  contact_name: string;
  email: string;
  phone?: string | null;
  whatsapp?: string | null;
  wechat?: string | null;
  zalo?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  preferred_dates?: string | null;
  next_action_date?: string | null;
  consent_marketing?: boolean | null;
  consent_at?: string | null;
  event_start_date?: string | null;
  event_status?: string | null;
  event_city?: string | null;
  event_country?: string | null;
  organization: string | null;
  role_title?: string | null;
  region: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  status: string | null;
  estimated_participants: number | null;
  created_at: string;
  locale: string | null;
  assigned_staff_id?: string | null;
  brand_ids: string[] | null;
  event_id: string | null;
  event_title: string | null;
}

export const DIRECTORY_PAGE_SIZE = 50;

function dateBoundary(value: string | undefined, end = false) {
  if (!value) return undefined;
  const date = new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export async function getPipelineEnquiries(
  context: AdminContext,
  filters: PipelineFilters,
): Promise<Enquiry[]> {
  const admin = createAdminClient();
  let query = admin
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });
  query = applyEnquiryScope(query, context);
  if (context.role === "admin" && filters.staff && filters.staff !== "all") {
    if (filters.staff === "admin_only") query = query.is("assigned_staff_id", null);
    else query = query.eq("assigned_staff_id", filters.staff);
  }
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);
  else query = query.neq("status", "archived");
  if (filters.region) query = query.eq("region", filters.region);
  if (filters.country) query = query.eq("country", filters.country);
  const today = new Date().toISOString().slice(0, 10);
  if (filters.nextAction === "overdue") {
    query = query.lt("next_action_date", today).neq("status", "done");
  } else if (filters.nextAction === "today") {
    query = query.eq("next_action_date", today);
  } else if (filters.nextAction === "upcoming") {
    query = query.gt("next_action_date", today);
  } else if (filters.nextAction === "none") {
    query = query.is("next_action_date", null);
  }
  const from = dateBoundary(filters.from);
  const to = dateBoundary(filters.to, true);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load pipeline:", error.message);
    return [];
  }
  return (data ?? []) as Enquiry[];
}

export async function getEnquiryTypeCounts(
  context: AdminContext,
): Promise<{ all: number; brand: number; club: number; player: number; other: number }> {
  const admin = createAdminClient();
  const types: EnquiryType[] = ["brand", "club", "player", "other"];
  const countFor = async (type?: EnquiryType) => {
    let query = admin.from("enquiries").select("id", { count: "exact", head: true }).neq("status", "archived");
    query = applyEnquiryScope(query, context);
    if (type) query = query.eq("type", type);
    const { count, error } = await query;
    if (error) console.error("Failed to count enquiries:", error.message);
    return count ?? 0;
  };
  const [all, brand, club, player, other] = await Promise.all([
    countFor(),
    countFor(types[0]),
    countFor(types[1]),
    countFor(types[2]),
    countFor(types[3]),
  ]);
  return { all, brand, club, player, other };
}

export async function getEnquiriesInbox(
  context: AdminContext,
  filters: EnquiryInboxFilters,
): Promise<{ rows: Enquiry[]; total: number; page: number; pages: number }> {
  const admin = createAdminClient();
  const pageSize = 30;
  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  let query = admin
    .from("enquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  query = applyEnquiryScope(query, context);
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);
  else query = query.neq("status", "archived");
  if (filters.region) query = query.eq("region", filters.region);
  if (filters.country) query = query.eq("country", filters.country);
  const from = dateBoundary(filters.from);
  const to = dateBoundary(filters.to, true);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);
  const term = (filters.q ?? "").replace(/[,()%]/g, " ").trim().slice(0, 80);
  if (term) {
    query = query.or(
      `contact_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,whatsapp.ilike.%${term}%,wechat.ilike.%${term}%,zalo.ilike.%${term}%,organization.ilike.%${term}%,role_title.ilike.%${term}%,message.ilike.%${term}%,city.ilike.%${term}%,country.ilike.%${term}%`,
    );
  }
  const start = (page - 1) * pageSize;
  const { data, error, count } = await query.range(start, start + pageSize - 1);
  if (error) {
    console.error("Failed to load enquiries inbox:", error.message);
    return { rows: [], total: 0, page: 1, pages: 1 };
  }
  const total = count ?? 0;
  return {
    rows: (data ?? []) as Enquiry[],
    total,
    page,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getContactDirectory(
  context: AdminContext,
  filters: ContactFilters,
): Promise<{ rows: ContactDirectoryRow[]; total: number; page: number; pages: number }> {
  const admin = createAdminClient();
  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  let query = admin
    .from("admin_contacts")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId) {
      return { rows: [], total: 0, page: 1, pages: 1 };
    }
    const staffScope = await getStaffEffectiveScope(context.staff);
    let testerQuery = admin.from("testers").select("id");
    testerQuery = applyScope(testerQuery, context, staffScope.excludedCountries);
    const { data: testerRows, error: testerError } = await testerQuery;
    if (testerError) console.error("Failed to resolve staff tester scope:", testerError.message);
    const testerIds = ((testerRows ?? []) as { id: string }[]).map((row) => row.id);
    if (testerIds.length > 0) {
      query = query.or(`assigned_staff_id.eq.${staffId},id.in.(${testerIds.join(",")})`);
    } else {
      query = query.eq("assigned_staff_id", staffId);
    }
  }
  if (filters.source && filters.source !== "all") query = query.eq("source", filters.source);
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  } else if (filters.source !== "tester" && filters.status === undefined) {
    // no default status filter
  }
  if (filters.region) query = query.eq("region", filters.region);
  if (filters.country) query = query.eq("country", filters.country);
  const from = dateBoundary(filters.from);
  const to = dateBoundary(filters.to, true);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);
  if (filters.brand) query = query.contains("brand_ids", [filters.brand]);
  if (filters.event) query = query.eq("event_id", filters.event);
  if (filters.minParticipants) {
    const min = Number(filters.minParticipants);
    if (Number.isFinite(min)) query = query.gte("estimated_participants", min);
  }
  if (filters.maxParticipants) {
    const max = Number(filters.maxParticipants);
    if (Number.isFinite(max)) query = query.lte("estimated_participants", max);
  }
  if (filters.q) {
    const term = filters.q.replace(/[,()%]/g, " ").trim().slice(0, 80);
    if (term) {
      query = query.or(
        `contact_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,whatsapp.ilike.%${term}%,wechat.ilike.%${term}%,zalo.ilike.%${term}%,organization.ilike.%${term}%,role_title.ilike.%${term}%,city.ilike.%${term}%,country.ilike.%${term}%,event_title.ilike.%${term}%`,
      );
    }
  }
  const start = (page - 1) * DIRECTORY_PAGE_SIZE;
  const { data, error, count } = await query.range(start, start + DIRECTORY_PAGE_SIZE - 1);
  if (error) {
    console.error("Failed to load contacts:", error.message);
    return { rows: [], total: 0, page: 1, pages: 1 };
  }
  const total = count ?? 0;
  return {
    rows: (data ?? []) as ContactDirectoryRow[],
    total,
    page,
    pages: Math.max(1, Math.ceil(total / DIRECTORY_PAGE_SIZE)),
  };
}

export async function getAllContactDirectoryRows(
  context: AdminContext,
): Promise<ContactDirectoryRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("admin_contacts")
    .select("*")
    .order("created_at", { ascending: false });
  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId) return [];
    const staffScope = await getStaffEffectiveScope(context.staff);
    let testerQuery = admin.from("testers").select("id");
    testerQuery = applyScope(testerQuery, context, staffScope.excludedCountries);
    const { data: testerRows, error: testerError } = await testerQuery;
    if (testerError) console.error("Failed to resolve staff tester scope:", testerError.message);
    const testerIds = ((testerRows ?? []) as { id: string }[]).map((row) => row.id);
    query = testerIds.length > 0
      ? query.or(`assigned_staff_id.eq.${staffId},id.in.(${testerIds.join(",")})`)
      : query.eq("assigned_staff_id", staffId);
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load contact directory:", error.message);
    return [];
  }
  return (data ?? []) as ContactDirectoryRow[];
}

export async function getScopedEnquiry(
  context: AdminContext,
  id: string,
): Promise<Enquiry | null> {
  const admin = createAdminClient();
  let query = admin.from("enquiries").select("*").eq("id", id);
  query = applyEnquiryScope(query, context);
  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error("Failed to load enquiry:", error.message);
    return null;
  }
  return (data as Enquiry | null) ?? null;
}

export async function getScopedTester(
  context: AdminContext,
  id: string,
): Promise<Tester | null> {
  const admin = createAdminClient();
  let query = admin.from("testers").select("*").eq("id", id);
  const staffScope = context.role === "staff" ? await getStaffEffectiveScope(context.staff) : null;
  query = applyScope(query, context, staffScope?.excludedCountries ?? []);
  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error("Failed to load tester:", error.message);
    return null;
  }
  return (data as Tester | null) ?? null;
}

export async function getContactNotes(source: "enquiry" | "tester", id: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("contact_notes")
    .select("id, source, record_id, author_email, body, created_at")
    .eq("source", source)
    .eq("record_id", id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load notes:", error.message);
    return [];
  }
  const rows = (data ?? []) as {
    id: string;
    source: string;
    record_id: string;
    author_email: string | null;
    body: string;
    created_at: string;
  }[];
  const attachmentMap = await getNoteAttachmentsForNotes(
    "contact_note",
    rows.map((row) => row.id),
  );
  return rows.map((row) => ({
    ...row,
    attachments: attachmentMap.get(row.id) ?? [],
  })) as (typeof rows[number] & { attachments: NoteAttachmentRow[] })[];
}

export async function getStaffList(): Promise<StaffAccount[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_users")
    .select("id, user_id, email, regions, countries, active, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load staff:", error.message);
    return [];
  }
  return (data ?? []) as StaffAccount[];
}

export async function getStaffCountryOptions(): Promise<string[]> {
  const admin = createAdminClient();
  const [{ data: markets }, { data: contacts }] = await Promise.all([
    admin.from("market_countries").select("name").order("name"),
    admin.from("admin_contacts").select("country").not("country", "is", null),
  ]);
  const set = new Set<string>();
  for (const row of (markets ?? []) as { name: string }[]) set.add(row.name);
  for (const row of (contacts ?? []) as { country: string | null }[]) {
    if (row.country) set.add(row.country);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
