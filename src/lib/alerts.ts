import { createAdminClient } from "@/lib/supabase/admin";
import { getInvoiceSettings, missingInvoiceSettings } from "@/lib/invoice-settings";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import { expenseAttachments, getScopedExpenses } from "@/lib/accounting";
import type { AdminContext } from "@/lib/auth";
import type { EventRow, ShippingLocation } from "@/lib/types";

export interface AdminAlertCounts {
  approvals: number;
  newEnquiries: number;
  overdueFollowups: number;
  dueToday: number;
  unreadNotes: number;
  inboxAwaitingOwner: number;
  failedEmails: number;
  documentsToSend: number;
  unpaidInvoices: number;
  pendingRefunds: number;
  readySettlements: number;
  expensesToReview: number;
  staffPaymentRequests: number;
  eventProposals: number;
  eventSetupMissing: number;
  invoicingSetupMissing: number;
  newJobApplications: number;
}

export interface StaffAlertCounts {
  newEnquiries: number;
  overdueFollowups: number;
  dueToday: number;
  unreadNotes: number;
  inboxAwaitingReply: number;
  expensesMissingReceipt: number;
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function eventNeedsSetup(
  event: Pick<EventRow, "price_cents" | "region" | "country">,
  locations: ShippingLocation[],
): boolean {
  const hasPrice = typeof event.price_cents === "number" && event.price_cents > 0;
  return !hasPrice || !resolveShippingLocation(locations, event.region, event.country);
}

export async function getAdminAlertCounts(): Promise<AdminAlertCounts> {
  const admin = createAdminClient();
  const today = todayString();
  const [approvalsRes, newEnquiriesRes, overdueRes, dueTodayRes, notesRes, inboxRes, failedRes, documentsRes, expensesRes, paymentRequestsRes, proposalsRes, unpaidInvoicesRes, pendingRefundsRes, readySettlementsRes, eventSetupMissing, invoiceSettings, jobApplicationsRes] = await Promise.all([
    admin.from("brand_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new").is("assigned_staff_id", null),
    admin.from("enquiries").select("id", { count: "exact", head: true }).neq("status", "done").neq("status", "archived").not("next_action_date", "is", null).lt("next_action_date", today),
    admin.from("enquiries").select("id", { count: "exact", head: true }).neq("status", "done").neq("status", "archived").eq("next_action_date", today),
    admin.from("pipeline_note_threads").select("id", { count: "exact", head: true }).eq("admin_unread", true),
    admin.from("email_messages").select("id", { count: "exact", head: true }).eq("direction", "inbound").is("assigned_staff_id", null).is("handled_at", null),
    admin.from("email_messages").select("id", { count: "exact", head: true }).eq("direction", "outbound").eq("status", "failed"),
    admin.from("brand_invoices").select("id", { count: "exact", head: true }).eq("status", "requested"),
    admin.from("expenses").select("id", { count: "exact", head: true }).in("status", ["recorded", "submitted"]),
    admin.from("staff_payment_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("event_proposals").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("brand_invoices").select("id", { count: "exact", head: true }).eq("status", "sent"),
    admin.from("brand_refunds").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("events").select("id", { count: "exact", head: true }).eq("status", "completed").eq("financial_status", "cleared").neq("settlement_status", "paid"),
    (async () => {
      const [eventsResult, locations] = await Promise.all([
        admin.from("events").select("region, country, price_cents").eq("status", "upcoming"),
        getShippingLocations(true),
      ]);
      if (eventsResult.error) console.error("Failed to load events for setup alert:", eventsResult.error.message);
      return ((eventsResult.data ?? []) as Pick<EventRow, "price_cents" | "region" | "country">[])
        .filter((event) => eventNeedsSetup(event, locations)).length;
    })(),
    getInvoiceSettings(),
    admin.from("job_applications").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  for (const [label, result] of [
    ["approvals", approvalsRes],
    ["new enquiries", newEnquiriesRes],
    ["overdue follow-ups", overdueRes],
    ["due today", dueTodayRes],
    ["unread notes", notesRes],
    ["inbox awaiting owner", inboxRes],
    ["failed emails", failedRes],
    ["documents to send", documentsRes],
    ["expenses to review", expensesRes],
    ["staff payment requests", paymentRequestsRes],
    ["event proposals", proposalsRes],
    ["unpaid invoices", unpaidInvoicesRes],
    ["pending refunds", pendingRefundsRes],
    ["ready settlements", readySettlementsRes],
    ["new job applications", jobApplicationsRes],
  ] as const) {
    if (result.error) console.error(`Failed to count ${label}:`, result.error.message);
  }
  return {
    approvals: approvalsRes.count ?? 0,
    newEnquiries: newEnquiriesRes.count ?? 0,
    overdueFollowups: overdueRes.count ?? 0,
    dueToday: dueTodayRes.count ?? 0,
    unreadNotes: notesRes.count ?? 0,
    inboxAwaitingOwner: inboxRes.count ?? 0,
    failedEmails: failedRes.count ?? 0,
    documentsToSend: documentsRes.count ?? 0,
    unpaidInvoices: unpaidInvoicesRes.count ?? 0,
    pendingRefunds: pendingRefundsRes.count ?? 0,
    readySettlements: readySettlementsRes.count ?? 0,
    expensesToReview: expensesRes.count ?? 0,
    staffPaymentRequests: paymentRequestsRes.count ?? 0,
    eventProposals: proposalsRes.count ?? 0,
    eventSetupMissing,
    invoicingSetupMissing: missingInvoiceSettings(invoiceSettings).length > 0 ? 1 : 0,
    newJobApplications: jobApplicationsRes.count ?? 0,
  };
}

export async function getStaffAlertCounts(context: AdminContext): Promise<StaffAlertCounts> {
  const staff = context.staff;
  if (!staff) {
    return {
      newEnquiries: 0,
      overdueFollowups: 0,
      dueToday: 0,
      unreadNotes: 0,
      inboxAwaitingReply: 0,
      expensesMissingReceipt: 0,
    };
  }
  const admin = createAdminClient();
  const today = todayString();
  const [newRes, overdueRes, dueTodayRes, notesRes, inboxRes, expenses] = await Promise.all([
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", staff.id).eq("status", "new"),
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", staff.id).neq("status", "done").neq("status", "archived").not("next_action_date", "is", null).lt("next_action_date", today),
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", staff.id).neq("status", "done").neq("status", "archived").eq("next_action_date", today),
    admin
      .from("pipeline_note_threads")
      .select("id", { count: "exact", head: true })
      .eq("staff_unread", true)
      .or(`to_staff_id.eq.${staff.id},created_by_staff_id.eq.${staff.id}`),
    admin.from("email_messages").select("id", { count: "exact", head: true }).eq("direction", "inbound").eq("assigned_staff_id", staff.id).is("handled_at", null),
    getScopedExpenses(context),
  ]);
  for (const [label, result] of [
    ["staff new enquiries", newRes],
    ["staff overdue follow-ups", overdueRes],
    ["staff due today", dueTodayRes],
    ["staff unread notes", notesRes],
    ["staff inbox awaiting reply", inboxRes],
  ] as const) {
    if (result.error) console.error(`Failed to count ${label}:`, result.error.message);
  }
  const expensesMissingReceipt = expenses.filter(
    (expense) =>
      (expense.status === "recorded" || expense.status === "submitted") &&
      expenseAttachments(expense).length === 0,
  ).length;
  return {
    newEnquiries: newRes.count ?? 0,
    overdueFollowups: overdueRes.count ?? 0,
    dueToday: dueTodayRes.count ?? 0,
    unreadNotes: notesRes.count ?? 0,
    inboxAwaitingReply: inboxRes.count ?? 0,
    expensesMissingReceipt,
  };
}
