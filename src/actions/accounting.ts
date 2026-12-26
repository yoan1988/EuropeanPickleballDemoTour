"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidDateString } from "@/lib/validation";
import { getRegions, isValidRegion } from "@/lib/regions";
import {
  expenseAttachments,
  getScopedExpense,
  isCompanyCategory,
  isDirectEventCategory,
} from "@/lib/accounting";
import { stageExpenseReceipts } from "@/lib/expense-receipts";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function filesFromForm(formData: FormData): File[] {
  return formData
    .getAll("receipts")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

function amountToCents(raw: string): number | null {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(Number(raw) * 100);
  return Number.isFinite(cents) && cents > 0 && cents <= 100_000_000 ? cents : null;
}

async function getEventDirectFinance(eventId: string, excludeExpenseId?: string) {
  const admin = createAdminClient();
  const [eventRes, invoicesRes, expensesRes, commissionRes] = await Promise.all([
    admin
      .from("events")
      .select("id, status, financial_status, settlement_status, budget_cents")
      .eq("id", eventId)
      .maybeSingle(),
    admin.from("brand_invoices").select("amount_cents, status").eq("event_id", eventId),
    admin
      .from("expenses")
      .select("id, amount_cents, status, expense_type")
      .eq("event_id", eventId)
      .eq("expense_type", "direct_event"),
    admin
      .from("staff_payment_requests")
      .select("id")
      .eq("event_id", eventId)
      .eq("request_type", "commission")
      .in("status", ["pending", "paid"])
      .limit(1),
  ]);
  const event = eventRes.data as {
    id: string;
    status: string;
    financial_status: string | null;
    settlement_status: string | null;
    budget_cents: number | null;
  } | null;
  const paidRevenueCents = ((invoicesRes.data ?? []) as { amount_cents: number; status: string }[])
    .filter((invoice) => invoice.status === "paid")
    .reduce((sum, invoice) => sum + invoice.amount_cents, 0);
  const approvedDirectCents = ((expensesRes.data ?? []) as {
    id: string;
    amount_cents: number;
    status: string;
  }[])
    .filter(
      (expense) =>
        expense.id !== excludeExpenseId &&
        (expense.status === "approved" || expense.status === "reimbursed"),
    )
    .reduce((sum, expense) => sum + expense.amount_cents, 0);
  const budgetCents = event?.budget_cents ?? 0;
  return {
    event,
    paidRevenueCents,
    approvedDirectCents,
    budgetCents,
    commissionLocked: Boolean(commissionRes.data && commissionRes.data.length > 0),
    remainingByRevenue: paidRevenueCents - approvedDirectCents,
    remainingByBudget: budgetCents - approvedDirectCents,
  };
}

function euros(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export interface ExpenseFormState {
  success?: boolean;
  error?: string;
  message?: string;
}

export async function createExpense(
  _prevState: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const context = await requireStaffContext();
  const admin = createAdminClient();
  const eventId = value(formData, "event_id");
  const expenseType = context.role === "admin" ? value(formData, "expense_type") || "direct_event" : "direct_event";
  const category = value(formData, "category");
  const vendor = value(formData, "vendor");
  const description = value(formData, "description");
  const expenseDate = value(formData, "expense_date");
  const amountCents = amountToCents(value(formData, "amount"));
  const paymentMethod = value(formData, "payment_method");
  const justification = value(formData, "justification");

  if (expenseType !== "direct_event" && expenseType !== "company_non_deductible") {
    return { error: "Select a valid expense type." };
  }
  if (expenseType === "company_non_deductible") {
    if (context.role !== "admin") return { error: "Only admin can add company expenses." };
    if (!isCompanyCategory(category)) return { error: "Select a valid company expense category." };
    if (eventId) return { error: "Company non-deductible expenses cannot be linked to an event." };
  } else {
    if (!isDirectEventCategory(category)) return { error: "Select a valid direct event expense category." };
    if (!eventId) return { error: "Select the event for this direct event expense." };
  }
  if (description.length < 2) return { error: "Description is required." };
  if (!isValidDateString(expenseDate)) return { error: "Enter a valid expense date." };
  if (amountCents === null) return { error: "Enter a valid amount greater than 0 (max 1,000,000)." };
  if (category === "accommodation" && justification.length < 5) {
    return { error: "Accommodation expenses require a justification." };
  }
  if (category === "other_event" && justification.length < 5) {
    return { error: "Add the admin pre-approval reference for this expense." };
  }

  let country: string | null = null;
  let region: string | null = null;
  if (eventId) {
    const { data: event } = await admin
      .from("events")
      .select("id, country, region, manager_staff_id, status, financial_status, settlement_status, budget_cents")
      .eq("id", eventId)
      .maybeSingle();
    if (!event) return { error: "Selected event was not found." };
    const row = event as {
      country: string | null;
      region: string | null;
      manager_staff_id: string | null;
      status: string;
      financial_status: string | null;
      settlement_status: string | null;
      budget_cents: number | null;
    };
    if (context.role === "staff" && row.manager_staff_id !== context.staff?.id) {
      return { error: "You can only add expenses to events you manage." };
    }
    if (row.status === "cancelled") return { error: "This event is cancelled. Direct expenses cannot be added." };
    if (row.settlement_status === "paid") return { error: "This event settlement is already paid. Direct expenses cannot be added." };
    if ((row.financial_status ?? "pending") !== "cleared") {
      return { error: "This event is not financially cleared yet. Direct expenses can only be added after admin clears the event budget and paid revenue." };
    }
    const finance = await getEventDirectFinance(eventId);
    if (finance.commissionLocked) {
      return { error: "Commission has already been requested for this event. Direct expenses are locked." };
    }
    if (amountCents > finance.remainingByRevenue) {
      return { error: `This expense exceeds the remaining paid event revenue (${euros(finance.remainingByRevenue)} available).` };
    }
    if (amountCents > finance.remainingByBudget) {
      return { error: `This expense exceeds the remaining approved event budget (${euros(finance.remainingByBudget)} available).` };
    }
    country = row.country;
    region = row.region;
  } else {
    country = value(formData, "country") || null;
    const requestedRegion = value(formData, "region");
    if (requestedRegion) {
      const regionList = await getRegions();
      if (!isValidRegion(requestedRegion, regionList)) {
        return { error: "Select a valid region for the company expense." };
      }
    }
    region = requestedRegion || null;
  }

  const files = filesFromForm(formData);
  if (files.length === 0) {
    return { error: "A receipt is required. Upload at least one receipt to save this expense." };
  }
  const staged = await stageExpenseReceipts(files);
  if (staged.error) return { error: staged.error };
  if (staged.receipts.length === 0) {
    return { error: "A valid receipt is required. Upload at least one receipt to save this expense." };
  }

  const now = new Date().toISOString();
  const status = context.role === "staff" ? "submitted" : "recorded";
  const { data: inserted, error } = await admin
    .from("expenses")
    .insert({
      event_id: expenseType === "direct_event" ? eventId : null,
      country: country ? country.slice(0, 120) : null,
      region,
      expense_type: expenseType,
      category,
      vendor: vendor ? vendor.slice(0, 200) : null,
      description: description.slice(0, 2000),
      expense_date: expenseDate,
      amount_cents: amountCents,
      currency: "EUR",
      payment_method: paymentMethod ? paymentMethod.slice(0, 80) : null,
      status,
      created_by_email: context.user.email ?? null,
      created_by_staff_id: context.role === "staff" ? context.staff?.id ?? null : null,
      justification: justification ? justification.slice(0, 1000) : null,
      pre_approved: false,
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create expense:", error?.message);
    return { error: "Could not save the expense. Please try again." };
  }
  const expenseId = (inserted as { id: string }).id;
  const { error: attachError } = await admin.from("expense_attachments").insert(
    staged.receipts.map((receipt) => ({
      expense_id: expenseId,
      storage_path: receipt.storagePath,
      filename: receipt.filename,
      content_type: receipt.contentType,
      size_bytes: receipt.size,
      uploaded_by_email: context.user.email ?? null,
    })),
  );
  if (attachError) {
    console.error("Failed to link expense receipts:", attachError.message);
    await admin.from("expenses").delete().eq("id", expenseId);
    try {
      const { deleteMediaUrls: _unused } = await import("@/lib/uploads");
      void _unused;
    } catch {}
    await admin.storage
      .from("expense-receipts")
      .remove(staged.receipts.map((receipt) => receipt.storagePath));
    return { error: "Could not attach the receipt. The expense was not saved. Please try again." };
  }
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  return { success: true, message: "Expense recorded." };
}

export async function addExpenseReceipts(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const expenseId = value(formData, "expense_id");
  const expense = await getScopedExpense(context, expenseId);
  if (!expense) redirect("/admin/accounting");
  if (
    context.role === "staff" &&
    (expense.status === "approved" ||
      expense.status === "reimbursed" ||
      expense.status === "rejected" ||
      expense.created_by_staff_id !== context.staff?.id)
  ) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  if (expense.event_id) {
    const finance = await getEventDirectFinance(expense.event_id, expense.id);
    if (finance.event?.settlement_status === "paid") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_settled`);
    }
  }
  const files = filesFromForm(formData);
  if (files.length === 0) redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_required`);
  const staged = await stageExpenseReceipts(files);
  if (staged.error) redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_upload`);
  const admin = createAdminClient();
  const { error } = await admin.from("expense_attachments").insert(
    staged.receipts.map((receipt) => ({
      expense_id: expenseId,
      storage_path: receipt.storagePath,
      filename: receipt.filename,
      content_type: receipt.contentType,
      size_bytes: receipt.size,
      uploaded_by_email: context.user.email ?? null,
    })),
  );
  if (error) {
    console.error("Failed to add receipts:", error.message);
    redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_upload`);
  }
  if (expense.status === "recorded" && context.role === "staff") {
    await admin.from("expenses").update({ status: "submitted", updated_at: new Date().toISOString() }).eq("id", expenseId);
  }
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect(`/admin/accounting/expenses/${expenseId}?receipt_added=1`);
}

export async function updateExpense(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const expenseId = value(formData, "expense_id");
  const expense = await getScopedExpense(context, expenseId);
  if (!expense) redirect("/admin/accounting");
  if (expense.status === "approved" || expense.status === "reimbursed") {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  if (context.role === "staff" && expense.created_by_staff_id !== context.staff?.id) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  if (expenseAttachments(expense).length === 0) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_required`);
  }
  const category = value(formData, "category");
  const description = value(formData, "description");
  const expenseDate = value(formData, "expense_date");
  const amountCents = amountToCents(value(formData, "amount"));
  const validCategory =
    expense.expense_type === "company_non_deductible"
      ? isCompanyCategory(category)
      : isDirectEventCategory(category);
  const justification = value(formData, "justification");
  if (
    !validCategory ||
    description.length < 2 ||
    !isValidDateString(expenseDate) ||
    amountCents === null ||
    (category === "accommodation" && justification.length < 5) ||
    (category === "other_event" && justification.length < 5)
  ) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=invalid`);
  }
  if (expense.event_id && expense.expense_type === "direct_event") {
    const finance = await getEventDirectFinance(expense.event_id, expense.id);
    if (!finance.event || finance.event.status === "cancelled") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_cancelled`);
    }
    if (finance.event.status === "completed" || finance.event.status === "upcoming" && finance.event.financial_status !== "cleared") {
      if (finance.event.financial_status !== "cleared") {
        redirect(`/admin/accounting/expenses/${expenseId}?error=event_not_cleared`);
      }
    }
    if (finance.commissionLocked) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=commission_locked`);
    }
    if (finance.event.settlement_status === "paid") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_settled`);
    }
    if (amountCents > finance.remainingByRevenue) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=revenue_cap`);
    }
    if (amountCents > finance.remainingByBudget) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=budget_cap`);
    }
  }
  const admin = createAdminClient();
  let region = expense.region ?? null;
  if (context.role === "admin" && !expense.event_id) {
    const requestedRegion = value(formData, "region");
    if (requestedRegion) {
      const regionList = await getRegions();
      if (!isValidRegion(requestedRegion, regionList)) {
        redirect(`/admin/accounting/expenses/${expenseId}?error=invalid`);
      }
    }
    region = requestedRegion || null;
  }
  const { error } = await admin
    .from("expenses")
    .update({
      category,
      vendor: value(formData, "vendor").slice(0, 200) || null,
      description: description.slice(0, 2000),
      expense_date: expenseDate,
      amount_cents: amountCents,
      payment_method: value(formData, "payment_method").slice(0, 80) || null,
      justification: justification ? justification.slice(0, 1000) : null,
      country: context.role === "admin" && !expense.event_id ? value(formData, "country").slice(0, 120) || null : expense.country,
      region,
      updated_at: new Date().toISOString(),
    })
    .eq("id", expenseId);
  if (error) {
    console.error("Failed to update expense:", error.message);
    redirect(`/admin/accounting/expenses/${expenseId}?error=save`);
  }
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect(`/admin/accounting/expenses/${expenseId}?saved=1`);
}

export async function approveExpense(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const expenseId = value(formData, "expense_id");
  const admin = createAdminClient();
  const { data: expense } = await admin
    .from("expenses")
    .select("id, status, category, justification, pre_approved, amount_cents, event_id, expense_type, expense_attachments(id)")
    .eq("id", expenseId)
    .maybeSingle();
  if (!expense) redirect("/admin/accounting");
  const row = expense as {
    status: string;
    category: string;
    justification: string | null;
    pre_approved: boolean;
    amount_cents: number;
    event_id: string | null;
    expense_type: string;
    expense_attachments?: { id: string }[];
  };
  if (!row.expense_attachments || row.expense_attachments.length === 0) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_required`);
  }
  if (row.status !== "recorded" && row.status !== "submitted") {
    redirect(`/admin/accounting/expenses/${expenseId}?error=invalid`);
  }
  if (row.category === "accommodation" && (row.justification ?? "").trim().length < 5) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=justification_required`);
  }
  const preApprovedInput = formData.get("pre_approved") === "yes";
  if (row.category === "other_event" && !row.pre_approved && !preApprovedInput) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=preapproval_required`);
  }
  if (row.expense_type === "direct_event") {
    if (!row.event_id) redirect(`/admin/accounting/expenses/${expenseId}?error=event_cancelled`);
    const finance = await getEventDirectFinance(row.event_id, expenseId);
    if (!finance.event || finance.event.status === "cancelled") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_cancelled`);
    }
    if (finance.event.settlement_status === "paid") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_settled`);
    }
    if ((finance.event.financial_status ?? "pending") !== "cleared") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_not_cleared`);
    }
    if (finance.commissionLocked) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=commission_locked`);
    }
    if (finance.approvedDirectCents + row.amount_cents > finance.paidRevenueCents) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=revenue_cap`);
    }
    if (finance.approvedDirectCents + row.amount_cents > finance.budgetCents) {
      redirect(`/admin/accounting/expenses/${expenseId}?error=budget_cap`);
    }
  }
  const { error } = await admin
    .from("expenses")
    .update({
      status: "approved",
      pre_approved: row.category === "other_event" ? true : row.pre_approved,
      approved_by_email: user.email ?? null,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", expenseId);
  if (error) console.error("Failed to approve expense:", error.message);
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect(`/admin/accounting/expenses/${expenseId}?updated=1`);
}

export async function rejectExpense(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const expenseId = value(formData, "expense_id");
  const rejectionReason = value(formData, "rejection_reason");
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("expenses")
    .select("id, status, event_id")
    .eq("id", expenseId)
    .maybeSingle();
  const row = existing as { id: string; status: string; event_id: string | null } | null;
  if (!row) redirect("/admin/accounting");
  if (row.status !== "recorded" && row.status !== "submitted") {
    redirect(`/admin/accounting/expenses/${expenseId}?error=invalid`);
  }
  if (row.event_id) {
    const finance = await getEventDirectFinance(row.event_id, row.id);
    if (finance.event?.settlement_status === "paid") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_settled`);
    }
  }
  const { error } = await admin
    .from("expenses")
    .update({
      status: "rejected",
      rejection_reason: rejectionReason ? rejectionReason.slice(0, 1000) : null,
      approved_by_email: user.email ?? null,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", expenseId)
    .in("status", ["recorded", "submitted"]);
  if (error) console.error("Failed to reject expense:", error.message);
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect(`/admin/accounting/expenses/${expenseId}?updated=1`);
}

export async function deleteExpense(formData: FormData): Promise<void> {
  const context = await requireStaffContext();
  const expenseId = value(formData, "expense_id");
  const expense = await getScopedExpense(context, expenseId);
  if (!expense) redirect("/admin/accounting");
  if (expense.status === "approved" || expense.status === "reimbursed") {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  if (context.role === "staff" && expense.created_by_staff_id !== context.staff?.id) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  if (expense.event_id) {
    const finance = await getEventDirectFinance(expense.event_id, expense.id);
    if (finance.event?.settlement_status === "paid") {
      redirect(`/admin/accounting/expenses/${expenseId}?error=event_settled`);
    }
  }
  const admin = createAdminClient();
  const attachments = expenseAttachments(expense);
  const { error } = await admin.from("expenses").delete().eq("id", expenseId);
  if (error) {
    console.error("Failed to delete expense:", error.message);
    redirect(`/admin/accounting/expenses/${expenseId}?error=save`);
  }
  if (attachments.length > 0) {
    await admin.storage
      .from("expense-receipts")
      .remove(attachments.map((attachment) => attachment.storage_path))
      .catch(() => undefined);
  }
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  redirect("/admin/accounting?deleted=1");
}
