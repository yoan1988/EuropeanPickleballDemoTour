import { createAdminClient } from "@/lib/supabase/admin";
import { getEventSettlements } from "@/lib/settlements";

export type StaffPaymentRequestType = "reimbursement" | "commission";
export type StaffPaymentRequestStatus = "pending" | "paid" | "rejected";

export const PAYMENT_REQUEST_TYPE_LABELS: Record<StaffPaymentRequestType, string> = {
  reimbursement: "Expense reimbursement",
  commission: "Commission invoice",
};

export const PAYMENT_REQUEST_STATUS_LABELS: Record<StaffPaymentRequestStatus, string> = {
  pending: "Pending payment",
  paid: "Paid",
  rejected: "Rejected",
};

export const PAYMENT_REQUEST_STATUS_STYLES: Record<StaffPaymentRequestStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
};

export interface StaffPaymentRequestEvent {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  city: string | null;
  country: string | null;
  status: string | null;
}

export interface StaffPaymentRequestExpense {
  id: string;
  description: string;
  amount_cents: number;
  expense_date: string;
  status: string;
}

export interface StaffPaymentRequestRow {
  id: string;
  staff_id: string;
  event_id: string;
  request_type: StaffPaymentRequestType;
  amount_cents: number;
  currency: string;
  status: StaffPaymentRequestStatus;
  invoice_number: string | null;
  invoice_date: string | null;
  invoice_file_path: string | null;
  invoice_file_name: string | null;
  invoice_content_type: string | null;
  invoice_file_size: number | null;
  reimbursement_expense_ids: string[] | null;
  request_note: string | null;
  rejection_reason: string | null;
  admin_note: string | null;
  payment_reference: string | null;
  paid_date: string | null;
  paid_at: string | null;
  paid_by_email: string | null;
  created_at: string;
  updated_at: string;
  events?: StaffPaymentRequestEvent | StaffPaymentRequestEvent[] | null;
  staff_email?: string | null;
  expenses?: StaffPaymentRequestExpense[];
}

export function paymentRequestEvent(request: StaffPaymentRequestRow): StaffPaymentRequestEvent | null {
  const value = request.events;
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function getStaffPaymentRequests(filters?: {
  staffId?: string;
  eventIds?: string[];
}): Promise<StaffPaymentRequestRow[]> {
  if (filters?.eventIds && filters.eventIds.length === 0) return [];
  const admin = createAdminClient();
  let query = admin
    .from("staff_payment_requests")
    .select("*, events(id, title, start_date, end_date, city, country, status)")
    .order("created_at", { ascending: false });
  if (filters?.staffId) query = query.eq("staff_id", filters.staffId);
  if (filters?.eventIds) query = query.in("event_id", filters.eventIds);
  const [requestsRes, staffRes] = await Promise.all([
    query,
    admin.from("staff_users").select("id, email"),
  ]);
  if (requestsRes.error) {
    console.error("Failed to load staff payment requests:", requestsRes.error.message);
    return [];
  }
  if (staffRes.error) console.error("Failed to load staff emails:", staffRes.error.message);
  const staffEmails = new Map(
    ((staffRes.data ?? []) as { id: string; email: string }[]).map((row) => [row.id, row.email]),
  );
  const requests = ((requestsRes.data ?? []) as StaffPaymentRequestRow[]).map((row) => ({
    ...row,
    staff_email: staffEmails.get(row.staff_id) ?? null,
  }));
  const expenseIds = Array.from(
    new Set(requests.flatMap((row) => row.reimbursement_expense_ids ?? [])),
  );
  if (expenseIds.length === 0) return requests;
  const { data: expenseData, error: expenseError } = await admin
    .from("expenses")
    .select("id, description, amount_cents, expense_date, status")
    .in("id", expenseIds);
  if (expenseError) console.error("Failed to load payment request expenses:", expenseError.message);
  const expenseMap = new Map(
    ((expenseData ?? []) as StaffPaymentRequestExpense[]).map((row) => [row.id, row]),
  );
  return requests.map((row) => ({
    ...row,
    expenses: (row.reimbursement_expense_ids ?? [])
      .map((id) => expenseMap.get(id))
      .filter((item): item is StaffPaymentRequestExpense => Boolean(item)),
  }));
}

export async function getStaffPaymentRequest(id: string): Promise<StaffPaymentRequestRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_payment_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data as StaffPaymentRequestRow;
}

export async function syncEventSettlementPaid(eventId: string): Promise<void> {
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement || settlement.storedStatus === "paid" || !settlement.ready) return;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_payment_requests")
    .select("request_type, status, amount_cents")
    .eq("event_id", eventId);
  if (error) {
    console.error("Failed to load requests for settlement sync:", error.message);
    return;
  }
  const requests = (data ?? []) as {
    request_type: StaffPaymentRequestType;
    status: StaffPaymentRequestStatus;
    amount_cents: number;
  }[];
  if (requests.some((request) => request.status === "pending")) return;
  const commissionSettled =
    settlement.staffShareCents <= 0 ||
    requests.some(
      (request) =>
        request.request_type === "commission" &&
        request.status === "paid" &&
        request.amount_cents === settlement.staffShareCents,
    );
  const reimbursementSettled = settlement.staffReimbursementCents <= 0;
  if (!commissionSettled || !reimbursementSettled) return;
  const paidTotal = requests
    .filter((request) => request.status === "paid")
    .reduce((sum, request) => sum + request.amount_cents, 0);
  const now = new Date().toISOString();
  const { error: updateError } = await admin
    .from("events")
    .update({
      settlement_status: "paid",
      settlement_paid_at: now,
      staff_payout_amount_cents: paidTotal,
      company_share_cents: settlement.companyShareCents,
      updated_at: now,
    })
    .eq("id", eventId)
    .neq("settlement_status", "paid");
  if (updateError) console.error("Failed to finalize event settlement:", updateError.message);
}
