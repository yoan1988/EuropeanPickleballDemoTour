"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { isValidDateString } from "@/lib/validation";
import { getEventSettlements } from "@/lib/settlements";
import {
  getStaffPaymentRequest,
  syncEventSettlementPaid,
  type StaffPaymentRequestRow,
} from "@/lib/staff-payments";
import {
  deleteStoredStaffPaymentInvoice,
  stageStaffPaymentInvoice,
} from "@/lib/staff-payment-invoices";
import {
  getInvoiceSettings,
  missingCommissionRecipientSettings,
} from "@/lib/invoice-settings";
import {
  sendAdminStaffPaymentRequest,
  sendStaffPaymentRequestStatus,
} from "@/lib/email";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function amountToCents(raw: string): number | null {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(Number(raw) * 100);
  return Number.isFinite(cents) && cents > 0 && cents <= 100_000_000 ? cents : null;
}

function anchor(role: "admin" | "staff"): string {
  return role === "admin" ? "staff-payment-requests" : "payments";
}

function accountingError(role: "admin" | "staff", code: string): never {
  redirect(`/admin/accounting?tab=payments&payment_error=${encodeURIComponent(code)}#${anchor(role)}`);
}

function revalidatePayments() {
  revalidatePath("/admin/accounting");
  revalidatePath("/admin");
  revalidatePath("/admin", "layout");
}

async function notifyAdmin(request: {
  staffEmail: string;
  eventTitle: string;
  requestType: "reimbursement" | "commission";
  amountCents: number;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  requestNote?: string | null;
}) {
  try {
    const settings = await getSettings();
    const recipient = settings.notificationEmail || settings.contactEmail;
    if (!recipient) return;
    const result = await sendAdminStaffPaymentRequest({
      recipient,
      staffEmail: request.staffEmail,
      eventTitle: request.eventTitle,
      requestType: request.requestType,
      amountCents: request.amountCents,
      invoiceNumber: request.invoiceNumber,
      invoiceDate: request.invoiceDate,
      requestNote: request.requestNote,
    });
    if (!result.sent && result.error) {
      console.info("Staff payment request admin email not sent:", result.error);
    }
  } catch (error) {
    console.error("Staff payment request admin email error:", error);
  }
}

async function notifyStaffStatus(
  request: StaffPaymentRequestRow,
  eventTitle: string,
  status: "paid" | "rejected",
) {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("staff_users")
      .select("email")
      .eq("id", request.staff_id)
      .maybeSingle();
    const email = (data as { email?: string } | null)?.email;
    if (!email) return;
    const result = await sendStaffPaymentRequestStatus({
      to: email,
      staffEmail: email,
      eventTitle,
      requestType: request.request_type,
      amountCents: request.amount_cents,
      status,
      paymentReference: request.payment_reference,
      paidDate: request.paid_date,
      rejectionReason: request.rejection_reason,
    });
    if (!result.sent && result.error) {
      console.info("Staff payment status email not sent:", result.error);
    }
  } catch (error) {
    console.error("Staff payment status email error:", error);
  }
}

export async function createStaffPaymentRequest(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff?.id) {
    accountingError("staff", "staff_only");
  }
  const staffId = context.staff?.id ?? "";
  const requestType = value(formData, "request_type");
  const eventId = value(formData, "event_id");
  const requestNote = value(formData, "request_note");

  if (requestType !== "reimbursement" && requestType !== "commission") {
    accountingError("staff", "invalid");
  }
  if (!eventId) accountingError("staff", "event");
  if (requestNote.length > 1000) accountingError("staff", "note");
  if (requestType !== "reimbursement" && requestType !== "commission") {
    accountingError("staff", "invalid");
  }

  const admin = createAdminClient();
  const { data: eventData, error: eventError } = await admin
    .from("events")
    .select("id, title, status, manager_staff_id, financial_status, settlement_status")
    .eq("id", eventId)
    .maybeSingle();
  const event = eventData as {
    id: string;
    title: string;
    status: string;
    manager_staff_id: string | null;
    financial_status: string | null;
    settlement_status: string | null;
  } | null;
  if (eventError || !event) accountingError("staff", "event");
  if (event?.manager_staff_id !== staffId) accountingError("staff", "not_manager");

  const now = new Date().toISOString();

  if (requestType === "reimbursement") {
    if (event?.status !== "completed") accountingError("staff", "not_completed");
    if (event?.settlement_status === "paid") accountingError("staff", "event_paid");
    const { data: pendingRows } = await admin
      .from("staff_payment_requests")
      .select("id")
      .eq("event_id", eventId)
      .eq("request_type", "reimbursement")
      .eq("status", "pending")
      .limit(1);
    if (pendingRows && pendingRows.length > 0) accountingError("staff", "existing_pending");

    const { data: expenseData, error: expenseError } = await admin
      .from("expenses")
      .select("id, amount_cents")
      .eq("event_id", eventId)
      .eq("expense_type", "direct_event")
      .eq("created_by_staff_id", staffId)
      .eq("status", "approved")
      .order("expense_date", { ascending: true });
    if (expenseError) {
      console.error("Failed to load reimbursable expenses:", expenseError.message);
      accountingError("staff", "save");
    }
    const expenses = (expenseData ?? []) as { id: string; amount_cents: number }[];
    if (expenses.length === 0) accountingError("staff", "no_expenses");
    const amountCents = expenses.reduce((sum, expense) => sum + expense.amount_cents, 0);
    if (amountCents <= 0) accountingError("staff", "no_expenses");

    const { error } = await admin.from("staff_payment_requests").insert({
      staff_id: staffId,
      event_id: eventId,
      request_type: "reimbursement",
      amount_cents: amountCents,
      currency: "EUR",
      status: "pending",
      reimbursement_expense_ids: expenses.map((expense) => expense.id),
      request_note: requestNote ? requestNote.slice(0, 1000) : null,
      created_at: now,
      updated_at: now,
    });
    if (error) {
      console.error("Failed to create reimbursement request:", error.message);
      accountingError("staff", error.code === "23505" ? "existing_pending" : "save");
    }
    await notifyAdmin({
      staffEmail: context.user.email ?? context.staff.email,
      eventTitle: event.title,
      requestType: "reimbursement",
      amountCents,
      requestNote,
    });
    revalidatePayments();
    redirect("/admin/accounting?tab=payments&payment_requested=reimbursement#payments");
  }

  if (event?.status !== "completed") accountingError("staff", "not_completed");
  const [settlement] = await getEventSettlements({ eventIds: [eventId] });
  if (!settlement) accountingError("staff", "event");
  if (settlement.storedStatus === "paid") accountingError("staff", "event_paid");
  if (!settlement.ready) accountingError("staff", "not_ready");
  const commissionCents = settlement.staffShareCents;
  if (commissionCents <= 0) accountingError("staff", "no_commission");

  const { data: activeRows } = await admin
    .from("staff_payment_requests")
    .select("id, status")
    .eq("event_id", eventId)
    .eq("request_type", "commission")
    .in("status", ["pending", "paid"])
    .limit(1);
  if (activeRows && activeRows.length > 0) accountingError("staff", "existing_commission");

  const missingRecipient = missingCommissionRecipientSettings(await getInvoiceSettings());
  if (missingRecipient.length > 0) accountingError("staff", "no_invoice_settings");

  const invoiceNumber = value(formData, "invoice_number");
  const invoiceDate = value(formData, "invoice_date");
  const amountCents = amountToCents(value(formData, "amount"));
  if (invoiceNumber.length < 2 || invoiceNumber.length > 120) {
    accountingError("staff", "invoice_number");
  }
  if (!isValidDateString(invoiceDate)) accountingError("staff", "invoice_date");
  if (amountCents === null || amountCents !== commissionCents) {
    accountingError("staff", "invoice_amount");
  }

  const file = formData.get("invoice_file");
  const uploaded = await stageStaffPaymentInvoice(file instanceof File ? file : null);
  if (uploaded.error || !uploaded.invoice) {
    accountingError("staff", uploaded.error ? "invoice_file" : "invoice_file");
  }
  const invoice = uploaded.invoice;
  if (!invoice) accountingError("staff", "invoice_file");

  const { error } = await admin.from("staff_payment_requests").insert({
    staff_id: staffId,
    event_id: eventId,
    request_type: "commission",
    amount_cents: commissionCents,
    currency: "EUR",
    status: "pending",
    invoice_number: invoiceNumber.slice(0, 120),
    invoice_date: invoiceDate,
    invoice_file_path: invoice.storagePath,
    invoice_file_name: invoice.filename,
    invoice_content_type: invoice.contentType,
    invoice_file_size: invoice.size,
    reimbursement_expense_ids: [],
    request_note: requestNote ? requestNote.slice(0, 1000) : null,
    created_at: now,
    updated_at: now,
  });
  if (error) {
    console.error("Failed to create commission request:", error.message);
    await deleteStoredStaffPaymentInvoice(invoice.storagePath);
    accountingError("staff", error.code === "23505" ? "existing_commission" : "save");
  }
  if (event.settlement_status !== "ready") {
    await admin
      .from("events")
      .update({ settlement_status: "ready", updated_at: now })
      .eq("id", eventId)
      .eq("settlement_status", "pending");
  }
  await notifyAdmin({
    staffEmail: context.user.email ?? context.staff.email,
    eventTitle: event.title,
    requestType: "commission",
    amountCents: commissionCents,
    invoiceNumber,
    invoiceDate,
    requestNote,
  });
  revalidatePayments();
  redirect("/admin/accounting?tab=payments&payment_requested=commission#payments");
}

export async function markStaffPaymentRequestPaid(formData: FormData): Promise<void> {
  const adminUser = await requireAdmin();
  const requestId = value(formData, "request_id");
  const paymentReference = value(formData, "payment_reference");
  const paidDate = value(formData, "paid_date");
  const adminNote = value(formData, "admin_note");
  if (!requestId) redirect("/admin/accounting?tab=payments&payment_error=request#staff-payment-requests");
  if (paymentReference.length < 2 || paymentReference.length > 200) {
    redirect("/admin/accounting?tab=payments&payment_error=reference#staff-payment-requests");
  }
  if (!isValidDateString(paidDate)) {
    redirect("/admin/accounting?tab=payments&payment_error=paid_date#staff-payment-requests");
  }
  if (adminNote.length > 1000) {
    redirect("/admin/accounting?tab=payments&payment_error=note#staff-payment-requests");
  }

  const request = await getStaffPaymentRequest(requestId);
  if (!request) redirect("/admin/accounting?tab=payments&payment_error=request#staff-payment-requests");
  if (request.status !== "pending") {
    redirect("/admin/accounting?tab=payments&payment_error=invalid#staff-payment-requests");
  }

  const admin = createAdminClient();
  const { data: eventData } = await admin
    .from("events")
    .select("id, title, status, settlement_status")
    .eq("id", request.event_id)
    .maybeSingle();
  const event = eventData as {
    id: string;
    title: string;
    status: string;
    settlement_status: string | null;
  } | null;
  if (!event) redirect("/admin/accounting?tab=payments&payment_error=event#staff-payment-requests");
  if (event?.status === "cancelled") {
    redirect("/admin/accounting?tab=payments&payment_error=event_cancelled#staff-payment-requests");
  }

  const now = new Date().toISOString();
  const paymentUpdate = {
    status: "paid" as const,
    payment_reference: paymentReference.slice(0, 200),
    paid_date: paidDate,
    paid_at: now,
    paid_by_email: adminUser.email ?? null,
    admin_note: adminNote ? adminNote.slice(0, 1000) : null,
    updated_at: now,
  };

  if (request.request_type === "commission") {
    const [settlement] = await getEventSettlements({ eventIds: [request.event_id] });
    if (!settlement || !settlement.ready) {
      redirect("/admin/accounting?tab=payments&payment_error=not_ready#staff-payment-requests");
    }
    if (settlement.storedStatus === "paid") {
      redirect("/admin/accounting?tab=payments&payment_error=event_paid#staff-payment-requests");
    }
    if (settlement.staffShareCents !== request.amount_cents) {
      redirect("/admin/accounting?tab=payments&payment_error=commission_changed#staff-payment-requests");
    }
    const { data: updated, error } = await admin
      .from("staff_payment_requests")
      .update(paymentUpdate)
      .eq("id", request.id)
      .eq("status", "pending")
      .select("id");
    if (error || !updated || updated.length === 0) {
      console.error("Failed to mark commission request paid:", error?.message);
      redirect("/admin/accounting?tab=payments&payment_error=save#staff-payment-requests");
    }
    await admin
      .from("events")
      .update({ settlement_status: "ready", updated_at: now })
      .eq("id", request.event_id)
      .eq("settlement_status", "pending");
    await syncEventSettlementPaid(request.event_id);
    await notifyStaffStatus({ ...request, ...paymentUpdate }, event?.title ?? "Event", "paid");
    revalidatePayments();
    redirect("/admin/accounting?tab=payments&payment_paid=1#staff-payment-requests");
  }

  const expenseIds = Array.from(new Set(request.reimbursement_expense_ids ?? []));
  if (expenseIds.length === 0) {
    redirect("/admin/accounting?tab=payments&payment_error=mismatch#staff-payment-requests");
  }
  const { data: expenseData, error: expenseLoadError } = await admin
    .from("expenses")
    .select("id, event_id, status, amount_cents, expense_type, created_by_staff_id")
    .in("id", expenseIds);
  if (expenseLoadError) {
    console.error("Failed to validate reimbursement expenses:", expenseLoadError.message);
    redirect("/admin/accounting?tab=payments&payment_error=save#staff-payment-requests");
  }
  const expenses = (expenseData ?? []) as {
    id: string;
    event_id: string | null;
    status: string;
    amount_cents: number;
    expense_type: string;
    created_by_staff_id: string | null;
  }[];
  const validExpenses =
    expenses.length === expenseIds.length &&
    expenses.every(
      (expense) =>
        expense.event_id === request.event_id &&
        expense.status === "approved" &&
        expense.expense_type === "direct_event" &&
        expense.created_by_staff_id === request.staff_id,
    ) &&
    expenses.reduce((sum, expense) => sum + expense.amount_cents, 0) === request.amount_cents;
  if (!validExpenses) {
    redirect("/admin/accounting?tab=payments&payment_error=mismatch#staff-payment-requests");
  }

  const { data: paidRows, error: paidError } = await admin
    .from("staff_payment_requests")
    .update(paymentUpdate)
    .eq("id", request.id)
    .eq("status", "pending")
    .select("id");
  if (paidError || !paidRows || paidRows.length === 0) {
    console.error("Failed to mark reimbursement request paid:", paidError?.message);
    redirect("/admin/accounting?tab=payments&payment_error=save#staff-payment-requests");
  }
  const { data: reimbursedRows, error: reimbursedError } = await admin
    .from("expenses")
    .update({ status: "reimbursed", reimbursed_at: now, updated_at: now })
    .in("id", expenseIds)
    .eq("status", "approved")
    .select("id");
  if (reimbursedError || !reimbursedRows || reimbursedRows.length !== expenseIds.length) {
    console.error("Failed to mark expenses reimbursed:", reimbursedError?.message);
    await admin
      .from("staff_payment_requests")
      .update({
        status: "pending",
        payment_reference: null,
        paid_date: null,
        paid_at: null,
        paid_by_email: null,
        admin_note: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", request.id);
    redirect("/admin/accounting?tab=payments&payment_error=mismatch#staff-payment-requests");
  }
  const [settlement] = await getEventSettlements({ eventIds: [request.event_id] });
  if (settlement?.ready && settlement.storedStatus === "pending") {
    await admin
      .from("events")
      .update({ settlement_status: "ready", updated_at: now })
      .eq("id", request.event_id)
      .eq("settlement_status", "pending");
  }
  await syncEventSettlementPaid(request.event_id);
  await notifyStaffStatus({ ...request, ...paymentUpdate }, event?.title ?? "Event", "paid");
  revalidatePayments();
  for (const expenseId of expenseIds) revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect("/admin/accounting?tab=payments&payment_paid=1#staff-payment-requests");
}

export async function rejectStaffPaymentRequest(formData: FormData): Promise<void> {
  await requireAdmin();
  const requestId = value(formData, "request_id");
  const rejectionReason = value(formData, "rejection_reason");
  const adminNote = value(formData, "admin_note");
  if (!requestId) redirect("/admin/accounting?tab=payments&payment_error=request#staff-payment-requests");
  if (rejectionReason.length < 2 || rejectionReason.length > 1000) {
    redirect("/admin/accounting?tab=payments&payment_error=rejection#staff-payment-requests");
  }
  if (adminNote.length > 1000) {
    redirect("/admin/accounting?tab=payments&payment_error=note#staff-payment-requests");
  }
  const request = await getStaffPaymentRequest(requestId);
  if (!request) redirect("/admin/accounting?tab=payments&payment_error=request#staff-payment-requests");
  if (request.status !== "pending") {
    redirect("/admin/accounting?tab=payments&payment_error=invalid#staff-payment-requests");
  }
  const admin = createAdminClient();
  const { data: updated, error } = await admin
    .from("staff_payment_requests")
    .update({
      status: "rejected",
      rejection_reason: rejectionReason.slice(0, 1000),
      admin_note: adminNote ? adminNote.slice(0, 1000) : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", request.id)
    .eq("status", "pending")
    .select("id");
  if (error || !updated || updated.length === 0) {
    console.error("Failed to reject payment request:", error?.message);
    redirect("/admin/accounting?tab=payments&payment_error=save#staff-payment-requests");
  }
  const { data: eventData } = await admin
    .from("events")
    .select("title")
    .eq("id", request.event_id)
    .maybeSingle();
  const eventTitle = (eventData as { title?: string } | null)?.title ?? "Event";
  await notifyStaffStatus(
    { ...request, status: "rejected", rejection_reason: rejectionReason },
    eventTitle,
    "rejected",
  );
  revalidatePayments();
  redirect("/admin/accounting?tab=payments&payment_rejected=1#staff-payment-requests");
}
