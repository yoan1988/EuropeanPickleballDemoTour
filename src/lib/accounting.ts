import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminContext } from "@/lib/auth";

export type ExpenseType = "direct_event" | "company_non_deductible";
export type ExpenseCategory =
  | "local_transport"
  | "venue_rental"
  | "booth_space"
  | "accommodation"
  | "paddle_shipping"
  | "event_equipment"
  | "food"
  | "other_event"
  | "company_marketing"
  | "company_website_software"
  | "company_admin"
  | "company_management"
  | "company_business_dev";
export type ExpenseStatus = "recorded" | "submitted" | "approved" | "rejected" | "reimbursed";

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  local_transport: "Local transportation",
  venue_rental: "Club or venue rental",
  booth_space: "Tournament booth / exhibition space fee",
  accommodation: "Accommodation",
  paddle_shipping: "Demo paddle shipping / transport",
  event_equipment: "Event-specific equipment rental",
  food: "Food / meals",
  other_event: "Other pre-approved event expense",
  company_marketing: "Company marketing",
  company_website_software: "Website & software",
  company_admin: "General administration",
  company_management: "Company management",
  company_business_dev: "General business development",
};

export const DIRECT_EVENT_CATEGORIES: ExpenseCategory[] = [
  "booth_space",
  "venue_rental",
  "local_transport",
  "accommodation",
  "paddle_shipping",
  "event_equipment",
  "food",
  "other_event",
];

export const COMPANY_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "company_marketing",
  "company_website_software",
  "company_admin",
  "company_management",
  "company_business_dev",
];

export const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  direct_event: "Deductible event cost",
  company_non_deductible: "Non-deductible company cost",
};

export function isDirectEventCategory(category: string): category is ExpenseCategory {
  return (DIRECT_EVENT_CATEGORIES as string[]).includes(category);
}

export function isCompanyCategory(category: string): category is ExpenseCategory {
  return (COMPANY_EXPENSE_CATEGORIES as string[]).includes(category);
}

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  recorded: "Recorded",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
  reimbursed: "Reimbursed",
};

export const EXPENSE_STATUS_STYLES: Record<ExpenseStatus, string> = {
  recorded: "bg-ice text-muted",
  submitted: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
  reimbursed: "bg-blue-100 text-blue-800",
};

export interface ExpenseEventSummary {
  id: string;
  title: string;
  country: string;
  city: string;
  region?: string | null;
  status?: string;
  financial_status?: string | null;
  budget_cents?: number | null;
  start_date: string;
  manager_staff_id: string | null;
}

export interface ExpenseAttachmentRow {
  id: string;
  expense_id: string;
  storage_path: string;
  filename: string;
  content_type: string | null;
  size_bytes: number | null;
  uploaded_by_email: string | null;
  created_at: string;
}

export interface ExpenseRow {
  id: string;
  event_id: string | null;
  country: string | null;
  expense_type: ExpenseType;
  category: ExpenseCategory;
  vendor: string | null;
  description: string;
  expense_date: string;
  amount_cents: number;
  currency: string;
  payment_method: string | null;
  status: ExpenseStatus;
  created_by_email: string | null;
  created_by_staff_id: string | null;
  approved_by_email: string | null;
  approved_at: string | null;
  reimbursed_at: string | null;
  justification: string | null;
  pre_approved: boolean;
  created_at: string;
  updated_at: string;
  events?: ExpenseEventSummary | ExpenseEventSummary[] | null;
  expense_attachments?: ExpenseAttachmentRow[];
}

export function expenseEvent(expense: ExpenseRow): ExpenseEventSummary | null {
  const value = expense.events;
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function expenseAttachments(expense: ExpenseRow): ExpenseAttachmentRow[] {
  return expense.expense_attachments ?? [];
}

export async function getManagedEvents(staffId: string): Promise<ExpenseEventSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select("id, title, country, city, region, status, financial_status, budget_cents, start_date, manager_staff_id")
    .eq("manager_staff_id", staffId)
    .order("start_date", { ascending: false });
  if (error) {
    console.error("Failed to load managed events:", error.message);
    return [];
  }
  return (data ?? []) as ExpenseEventSummary[];
}

export async function getAllEventsForExpenses(): Promise<ExpenseEventSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select("id, title, country, city, region, status, financial_status, budget_cents, start_date, manager_staff_id")
    .order("start_date", { ascending: false });
  if (error) {
    console.error("Failed to load events for expenses:", error.message);
    return [];
  }
  return (data ?? []) as ExpenseEventSummary[];
}

export async function getScopedExpenses(context: AdminContext): Promise<ExpenseRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("expenses")
    .select("*, events(id, title, country, city, region, status, financial_status, budget_cents, start_date, manager_staff_id), expense_attachments(*)")
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (context.role === "staff") {
    const staffId = context.staff?.id;
    if (!staffId) return [];
    const managed = await getManagedEvents(staffId);
    const managedIds = managed.map((event) => event.id);
    if (managedIds.length > 0) {
      query = query.or(`created_by_staff_id.eq.${staffId},event_id.in.(${managedIds.join(",")})`);
    } else {
      query = query.eq("created_by_staff_id", staffId);
    }
  }
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load expenses:", error.message);
    return [];
  }
  const rows = (data ?? []) as ExpenseRow[];
  if (context.role === "staff") {
    return rows.filter((row) => row.event_id !== null && row.expense_type === "direct_event");
  }
  return rows;
}

export async function getScopedExpense(
  context: AdminContext,
  id: string,
): Promise<ExpenseRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("expenses")
    .select("*, events(id, title, country, city, region, status, financial_status, budget_cents, start_date, manager_staff_id), expense_attachments(*)")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as ExpenseRow;
  if (context.role === "admin") return row;
  const staffId = context.staff?.id;
  if (!staffId || !row.event_id) return null;
  const event = expenseEvent(row);
  if (event?.manager_staff_id === staffId) return row;
  if (row.created_by_staff_id !== staffId) return null;
  if (!event || event.manager_staff_id !== staffId) return null;
  return row;
}

export async function getExpenseAttachmentForDownload(
  id: string,
): Promise<{ attachment: ExpenseAttachmentRow; expense: ExpenseRow } | null> {
  const admin = createAdminClient();
  const { data: attachment } = await admin
    .from("expense_attachments")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!attachment) return null;
  const row = attachment as ExpenseAttachmentRow;
  const { data: expense } = await admin
    .from("expenses")
    .select("*, events(id, title, country, city, region, status, financial_status, budget_cents, start_date, manager_staff_id)")
    .eq("id", row.expense_id)
    .maybeSingle();
  if (!expense) return null;
  return { attachment: row, expense: expense as ExpenseRow };
}
