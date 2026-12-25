import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminContext } from "@/lib/auth";

export type ExpenseCategory = "travel" | "transport" | "food" | "hotel" | "equipment" | "other";
export type ExpenseStatus = "recorded" | "submitted" | "approved" | "rejected" | "reimbursed";

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  travel: "Travel",
  transport: "Transport",
  food: "Food",
  hotel: "Hotel",
  equipment: "Equipment / Booth",
  other: "Other",
};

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
  missing_receipt_reason: string | null;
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
    .select("id, title, country, city, start_date, manager_staff_id")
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
    .select("id, title, country, city, start_date, manager_staff_id")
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
    .select("*, events(id, title, country, city, start_date, manager_staff_id), expense_attachments(*)")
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
    return rows.filter((row) => row.event_id !== null);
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
    .select("*, events(id, title, country, city, start_date, manager_staff_id), expense_attachments(*)")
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
    .select("*, events(id, title, country, city, start_date, manager_staff_id)")
    .eq("id", row.expense_id)
    .maybeSingle();
  if (!expense) return null;
  return { attachment: row, expense: expense as ExpenseRow };
}
