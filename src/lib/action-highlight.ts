import type { EmailMessage } from "@/lib/types";
import type { ExpenseRow } from "@/lib/accounting";

export const ACTION_CLASS = "needs-action";

export function isEnquiryActionNeeded(
  enquiry: { status: string; next_action_date?: string | null },
  today = new Date().toISOString().slice(0, 10),
): boolean {
  if (enquiry.status === "done" || enquiry.status === "archived") return false;
  if (enquiry.status === "new") return true;
  return Boolean(enquiry.next_action_date) && enquiry.next_action_date! <= today;
}

export function isEmailActionNeeded(
  message: Pick<EmailMessage, "direction" | "status" | "assigned_staff_id" | "handled_at">,
  role: "admin" | "staff",
  staffId?: string | null,
): boolean {
  if (message.direction === "inbound") {
    if (message.handled_at) return false;
    return role === "admin" ? !message.assigned_staff_id : message.assigned_staff_id === staffId;
  }
  return role === "admin" && message.status === "failed";
}

export function isExpenseActionNeeded(
  expense: Pick<ExpenseRow, "status" | "expense_attachments">,
  role: "admin" | "staff",
): boolean {
  if (expense.status !== "recorded" && expense.status !== "submitted") return false;
  if (role === "admin") return true;
  return (expense.expense_attachments?.length ?? 0) === 0;
}
