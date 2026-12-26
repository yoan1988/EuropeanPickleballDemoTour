import { createAdminClient } from "@/lib/supabase/admin";
import {
  isDirectEventCategory,
  type ExpenseCategory,
  type ExpenseStatus,
  type ExpenseType,
} from "@/lib/accounting";
import type { EventRow } from "@/lib/types";

export type SettlementStatus = "pending" | "ready" | "paid";

export interface ReimbursableExpenseSummary {
  id: string;
  description: string;
  amount_cents: number;
  expense_date: string;
  created_by_email: string | null;
}

export interface EventSettlementSummary {
  event: EventRow;
  managerStaffId: string | null;
  managerEmail: string | null;
  budgetCents: number;
  financialStatus: "pending" | "cleared" | "blocked";
  clearanceReady: boolean;
  clearanceReasons: string[];
  paidRevenueCents: number;
  openInvoiceCents: number;
  openInvoiceCount: number;
  approvedDeductibleCents: number;
  approvedStaffPaidCents: number;
  approvedCompanyPaidCents: number;
  pendingDirectCents: number;
  pendingDirectCount: number;
  netPoolCents: number;
  staffShareCents: number;
  companyShareCents: number;
  staffReimbursementCents: number;
  reimbursedStaffCents: number;
  reimbursableExpenses: ReimbursableExpenseSummary[];
  staffTotalPayoutCents: number;
  computedStatus: SettlementStatus;
  storedStatus: SettlementStatus;
  paidAt: string | null;
  ready: boolean;
  readinessReasons: string[];
}

interface SettlementExpense {
  id: string;
  event_id: string | null;
  expense_type: ExpenseType;
  category: ExpenseCategory;
  amount_cents: number;
  status: ExpenseStatus;
  created_by_staff_id: string | null;
  description: string | null;
  expense_date: string | null;
  created_by_email: string | null;
}

export async function getEventSettlements(options?: {
  managerStaffId?: string;
  eventIds?: string[];
}): Promise<EventSettlementSummary[]> {
  const admin = createAdminClient();
  let eventsQuery = admin
    .from("events")
    .select("*")
    .order("start_date", { ascending: false });
  if (options?.managerStaffId) {
    eventsQuery = eventsQuery.eq("manager_staff_id", options.managerStaffId);
  }
  if (options?.eventIds) {
    if (options.eventIds.length === 0) return [];
    eventsQuery = eventsQuery.in("id", options.eventIds);
  }
  const [eventsRes, staffRes, invoicesRes, expensesRes, requestsRes] = await Promise.all([
    eventsQuery,
    admin.from("staff_users").select("id, email, active"),
    admin.from("brand_invoices").select("event_id, brand_id, amount_cents, status").not("event_id", "is", null),
    admin
      .from("expenses")
      .select("id, event_id, expense_type, category, amount_cents, status, created_by_staff_id, description, expense_date, created_by_email"),
    admin.from("brand_event_requests").select("event_id, brand_id, status"),
  ]);
  for (const [label, result] of [
    ["events", eventsRes],
    ["staff", staffRes],
    ["invoices", invoicesRes],
    ["expenses", expensesRes],
    ["requests", requestsRes],
  ] as const) {
    if (result.error) console.error(`Failed to load settlement ${label}:`, result.error.message);
  }
  const events = (eventsRes.data ?? []) as EventRow[];
  const staffRows = (staffRes.data ?? []) as { id: string; email: string; active: boolean }[];
  const staffEmails = new Map(staffRows.map((row) => [row.id, row.email]));
  const staffActive = new Map(staffRows.map((row) => [row.id, row.active]));
  const invoices = (invoicesRes.data ?? []) as {
    event_id: string;
    brand_id: string;
    amount_cents: number;
    status: string;
  }[];
  const expenses = (expensesRes.data ?? []) as SettlementExpense[];
  const requests = (requestsRes.data ?? []) as {
    event_id: string;
    brand_id: string;
    status: string;
  }[];

  return events.map((event) => {
    const eventInvoices = invoices.filter((invoice) => invoice.event_id === event.id);
    const paidRevenueCents = eventInvoices
      .filter((invoice) => event.status !== "cancelled" && invoice.status === "paid")
      .reduce((sum, invoice) => sum + invoice.amount_cents, 0);
    const openInvoices = eventInvoices.filter(
      (invoice) => invoice.status === "requested" || invoice.status === "sent",
    );
    const openInvoiceCents = openInvoices.reduce((sum, invoice) => sum + invoice.amount_cents, 0);
    const invoicedPairs = new Set(
      eventInvoices.map((invoice) => `${invoice.brand_id}:${invoice.event_id}`),
    );
    const unbilledSelections = requests.filter(
      (request) =>
        request.event_id === event.id &&
        request.status === "requested" &&
        !invoicedPairs.has(`${request.brand_id}:${request.event_id}`),
    );
    const directExpenses = expenses.filter(
      (expense) =>
        expense.event_id === event.id &&
        expense.expense_type === "direct_event" &&
        isDirectEventCategory(expense.category),
    );
    const approvedDirect = directExpenses.filter(
      (expense) => expense.status === "approved" || expense.status === "reimbursed",
    );
    const pendingDirect = directExpenses.filter(
      (expense) => expense.status === "recorded" || expense.status === "submitted",
    );
    const approvedDeductibleCents = approvedDirect.reduce((sum, expense) => sum + expense.amount_cents, 0);
    const approvedStaffPaidCents = approvedDirect
      .filter((expense) => Boolean(expense.created_by_staff_id))
      .reduce((sum, expense) => sum + expense.amount_cents, 0);
    const outstandingStaffExpenses = approvedDirect.filter(
      (expense) => Boolean(expense.created_by_staff_id) && expense.status === "approved",
    );
    const staffReimbursementCents = outstandingStaffExpenses.reduce(
      (sum, expense) => sum + expense.amount_cents,
      0,
    );
    const reimbursedStaffCents = approvedStaffPaidCents - staffReimbursementCents;
    const reimbursableExpenses: ReimbursableExpenseSummary[] = outstandingStaffExpenses.map((expense) => ({
      id: expense.id,
      description: expense.description ?? "Approved event expense",
      amount_cents: expense.amount_cents,
      expense_date: expense.expense_date ?? "",
      created_by_email: expense.created_by_email,
    }));
    const approvedCompanyPaidCents = approvedDeductibleCents - approvedStaffPaidCents;
    const pendingDirectCents = pendingDirect.reduce((sum, expense) => sum + expense.amount_cents, 0);
    const netPoolCents = paidRevenueCents - approvedDeductibleCents;
    const staffShareCents = netPoolCents > 0 ? Math.floor(netPoolCents / 2) : 0;
    const companyShareCents = netPoolCents - staffShareCents;
    const staffTotalPayoutCents = staffShareCents + approvedStaffPaidCents;
    const storedStatus = (event.settlement_status ?? "pending") as SettlementStatus;
    const budgetCents = event.budget_cents ?? 0;
    const financialStatus = (event.financial_status ?? "pending") as "pending" | "cleared" | "blocked";
    const readinessReasons: string[] = [];
    if (event.status === "cancelled") {
      readinessReasons.push("Event is cancelled.");
    } else if (event.status !== "completed") {
      readinessReasons.push("Event is not marked completed yet.");
    }
    if (financialStatus !== "cleared") readinessReasons.push("Event is not financially cleared.");
    if (!event.manager_staff_id) readinessReasons.push("No staff manager assigned to this event.");
    else if (staffActive.get(event.manager_staff_id) === false) {
      readinessReasons.push("The assigned staff manager is inactive.");
    }
    if (openInvoices.length > 0) {
      readinessReasons.push(`${openInvoices.length} brand invoice(s) still awaiting payment.`);
    }
    if (unbilledSelections.length > 0) {
      readinessReasons.push(`${unbilledSelections.length} selected brand(s) have not requested an invoice yet.`);
    }
    if (pendingDirect.length > 0) {
      readinessReasons.push(`${pendingDirect.length} direct expense(s) still awaiting review.`);
    }
    if (netPoolCents < 0) {
      readinessReasons.push("Approved direct expenses exceed paid event revenue.");
    }
    const ready = readinessReasons.length === 0;
    const computedStatus: SettlementStatus =
      storedStatus === "paid" ? "paid" : ready ? "ready" : "pending";
    const managerStaffId = event.manager_staff_id ?? null;
    const clearanceReasons: string[] = [];
    if (event.status !== "upcoming") clearanceReasons.push("Only upcoming events can be financially cleared.");
    if (!managerStaffId) clearanceReasons.push("Assign a staff event manager first.");
    else if (staffActive.get(managerStaffId) === false) {
      clearanceReasons.push("The assigned staff manager is inactive.");
    }
    if (openInvoices.length > 0) clearanceReasons.push(`${openInvoices.length} brand invoice(s) are still unpaid.`);
    if (unbilledSelections.length > 0) {
      clearanceReasons.push(`${unbilledSelections.length} selected brand(s) have not requested an invoice yet.`);
    }
    if (paidRevenueCents < budgetCents) clearanceReasons.push("Paid brand fees do not cover the approved event budget.");
    if (netPoolCents < 0) clearanceReasons.push("Approved direct expenses exceed paid event revenue.");
    const clearanceReady =
      financialStatus !== "cleared" && event.status === "upcoming" && clearanceReasons.length === 0;
    return {
      event,
      managerStaffId,
      managerEmail: managerStaffId ? staffEmails.get(managerStaffId) ?? null : null,
      budgetCents,
      financialStatus,
      clearanceReady,
      clearanceReasons,
      paidRevenueCents,
      openInvoiceCents,
      openInvoiceCount: openInvoices.length,
      approvedDeductibleCents,
      approvedStaffPaidCents,
      approvedCompanyPaidCents,
      pendingDirectCents,
      pendingDirectCount: pendingDirect.length,
      netPoolCents,
      staffShareCents,
      companyShareCents,
      staffReimbursementCents,
      reimbursedStaffCents,
      reimbursableExpenses,
      staffTotalPayoutCents,
      computedStatus,
      storedStatus,
      paidAt: event.settlement_paid_at ?? null,
      ready,
      readinessReasons,
    };
  });
}
