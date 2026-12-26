"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidDateString } from "@/lib/validation";
import { getScopedExpense } from "@/lib/accounting";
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
  const category = value(formData, "category");
  const vendor = value(formData, "vendor");
  const description = value(formData, "description");
  const expenseDate = value(formData, "expense_date");
  const amountCents = amountToCents(value(formData, "amount"));
  const paymentMethod = value(formData, "payment_method");
  const missingReason = value(formData, "missing_receipt_reason");

  if (!["travel", "transport", "food", "hotel", "equipment", "other"].includes(category)) {
    return { error: "Select a valid expense category." };
  }
  if (description.length < 2) return { error: "Description is required." };
  if (!isValidDateString(expenseDate)) return { error: "Enter a valid expense date." };
  if (amountCents === null) return { error: "Enter a valid amount greater than 0 (max 1,000,000)." };

  let country: string | null = null;
  if (eventId) {
    const { data: event } = await admin
      .from("events")
      .select("id, country, manager_staff_id")
      .eq("id", eventId)
      .maybeSingle();
    if (!event) return { error: "Selected event was not found." };
    const row = event as { country: string | null; manager_staff_id: string | null };
    if (context.role === "staff" && row.manager_staff_id !== context.staff?.id) {
      return { error: "You can only add expenses to events you manage." };
    }
    country = row.country;
  } else {
    if (context.role === "staff") return { error: "Select one of your managed events." };
    country = value(formData, "country") || null;
  }

  const files = filesFromForm(formData);
  if (files.length === 0 && !missingReason) {
    return { error: "Upload at least one receipt or add a reason why the receipt is missing." };
  }
  const staged = await stageExpenseReceipts(files);
  if (staged.error) return { error: staged.error };

  const now = new Date().toISOString();
  const status = context.role === "staff" ? "submitted" : "recorded";
  const { data: inserted, error } = await admin
    .from("expenses")
    .insert({
      event_id: eventId || null,
      country: country ? country.slice(0, 120) : null,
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
      missing_receipt_reason: missingReason ? missingReason.slice(0, 500) : null,
      created_at: now,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    console.error("Failed to create expense:", error?.message);
    return { error: "Could not save the expense. Please try again." };
  }
  if (staged.receipts.length > 0) {
    const { error: attachError } = await admin.from("expense_attachments").insert(
      staged.receipts.map((receipt) => ({
        expense_id: (inserted as { id: string }).id,
        storage_path: receipt.storagePath,
        filename: receipt.filename,
        content_type: receipt.contentType,
        size_bytes: receipt.size,
        uploaded_by_email: context.user.email ?? null,
      })),
    );
    if (attachError) console.error("Failed to link expense receipts:", attachError.message);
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
    (expense.status === "approved" || expense.status === "reimbursed" || expense.status === "rejected")
  ) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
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
  if (
    context.role === "staff" &&
    (expense.status === "approved" || expense.status === "reimbursed" || expense.status === "rejected")
  ) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  const category = value(formData, "category");
  const description = value(formData, "description");
  const expenseDate = value(formData, "expense_date");
  const amountCents = amountToCents(value(formData, "amount"));
  if (
    !["travel", "transport", "food", "hotel", "equipment", "other"].includes(category) ||
    description.length < 2 ||
    !isValidDateString(expenseDate) ||
    amountCents === null
  ) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=invalid`);
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("expenses")
    .update({
      category,
      vendor: value(formData, "vendor").slice(0, 200) || null,
      description: description.slice(0, 2000),
      expense_date: expenseDate,
      amount_cents: amountCents,
      payment_method: value(formData, "payment_method").slice(0, 80) || null,
      missing_receipt_reason: value(formData, "missing_receipt_reason").slice(0, 500) || null,
      country: context.role === "admin" && !expense.event_id ? value(formData, "country").slice(0, 120) || null : expense.country,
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
    .select("id, status, expense_attachments(id)")
    .eq("id", expenseId)
    .maybeSingle();
  if (!expense) redirect("/admin/accounting");
  const row = expense as { status: string; expense_attachments?: { id: string }[] };
  if (!row.expense_attachments || row.expense_attachments.length === 0) {
    redirect(`/admin/accounting/expenses/${expenseId}?error=receipt_required`);
  }
  const { error } = await admin
    .from("expenses")
    .update({
      status: "approved",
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
  const admin = createAdminClient();
  const { error } = await admin
    .from("expenses")
    .update({
      status: "rejected",
      approved_by_email: user.email ?? null,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", expenseId);
  if (error) console.error("Failed to reject expense:", error.message);
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/accounting/expenses/${expenseId}`);
  redirect(`/admin/accounting/expenses/${expenseId}?updated=1`);
}

export async function markExpenseReimbursed(formData: FormData): Promise<void> {
  await requireAdmin();
  const expenseId = value(formData, "expense_id");
  const admin = createAdminClient();
  const { error } = await admin
    .from("expenses")
    .update({
      status: "reimbursed",
      reimbursed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", expenseId);
  if (error) console.error("Failed to mark expense reimbursed:", error.message);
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
  if (context.role === "staff" && expense.status !== "recorded" && expense.status !== "submitted" && expense.status !== "rejected") {
    redirect(`/admin/accounting/expenses/${expenseId}?error=locked`);
  }
  const admin = createAdminClient();
  await admin.from("expenses").delete().eq("id", expenseId);
  revalidatePath("/admin/accounting");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  redirect("/admin/accounting?deleted=1");
}
