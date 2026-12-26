import { createAdminClient } from "@/lib/supabase/admin";

export interface FinanceReportRow {
  region: string;
  netRevenueCents: number;
  directApprovedCents: number;
  directPendingCents: number;
  companyExpensesCents: number;
  staffPaidCents: number;
  netCompanyCents: number;
}

export interface FinanceReportMonthRow {
  month: string;
  netRevenueCents: number;
  directExpensesCents: number;
  companyExpensesCents: number;
  staffPaidCents: number;
  netCompanyCents: number;
}

export interface FinanceReport {
  totals: {
    grossPaidCents: number;
    refundedCents: number;
    netRevenueCents: number;
    directApprovedCents: number;
    directPendingCents: number;
    companyExpensesCents: number;
    pendingExpensesCents: number;
    staffPaidCents: number;
    staffPendingCents: number;
    staffCommissionPaidCents: number;
    staffReimbursementPaidCents: number;
    netCompanyCents: number;
    paidInvoiceCount: number;
  };
  regions: FinanceReportRow[];
  months: FinanceReportMonthRow[];
}

interface InvoiceReportRow {
  event_id: string | null;
  amount_cents: number;
  status: string;
  refunded_amount_cents: number | null;
  paid_at: string | null;
  issue_date: string | null;
  created_at: string;
  region?: string | null;
  events?: { region?: string | null } | { region?: string | null }[] | null;
}

interface ExpenseReportRow {
  event_id: string | null;
  region: string | null;
  expense_type: string;
  amount_cents: number;
  status: string;
  expense_date: string;
  events?: { region?: string | null } | { region?: string | null }[] | null;
}

interface PaymentReportRow {
  event_id: string;
  request_type: string;
  amount_cents: number;
  status: string;
  paid_at: string | null;
  paid_date: string | null;
  created_at: string;
  events?: { region?: string | null } | { region?: string | null }[] | null;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function monthOf(value: string | null | undefined): string {
  if (!value) return "unknown";
  return value.slice(0, 7);
}

export async function getFinanceReport(): Promise<FinanceReport> {
  const admin = createAdminClient();
  const [invoicesRes, expensesRes, paymentsRes] = await Promise.all([
    admin
      .from("brand_invoices")
      .select("event_id, amount_cents, status, refunded_amount_cents, paid_at, issue_date, created_at, events(region)")
      .in("status", ["paid", "partially_refunded", "refunded"]),
    admin
      .from("expenses")
      .select("event_id, region, expense_type, amount_cents, status, expense_date, events(region)")
      .in("status", ["recorded", "submitted", "approved", "reimbursed"]),
    admin
      .from("staff_payment_requests")
      .select("event_id, request_type, amount_cents, status, paid_at, paid_date, created_at, events(region)"),
  ]);
  if (invoicesRes.error) console.error("Finance report invoices error:", invoicesRes.error.message);
  if (expensesRes.error) console.error("Finance report expenses error:", expensesRes.error.message);
  if (paymentsRes.error) console.error("Finance report payments error:", paymentsRes.error.message);
  const invoices = (invoicesRes.data ?? []) as unknown as InvoiceReportRow[];
  const expenses = (expensesRes.data ?? []) as unknown as ExpenseReportRow[];
  const payments = (paymentsRes.data ?? []) as unknown as PaymentReportRow[];

  const regions = new Map<string, FinanceReportRow>();
  const months = new Map<string, FinanceReportMonthRow>();
  const regionRow = (code: string): FinanceReportRow => {
    const key = code || "Unassigned";
    if (!regions.has(key)) {
      regions.set(key, {
        region: key,
        netRevenueCents: 0,
        directApprovedCents: 0,
        directPendingCents: 0,
        companyExpensesCents: 0,
        staffPaidCents: 0,
        netCompanyCents: 0,
      });
    }
    return regions.get(key) as FinanceReportRow;
  };
  const monthRow = (month: string): FinanceReportMonthRow => {
    if (!months.has(month)) {
      months.set(month, {
        month,
        netRevenueCents: 0,
        directExpensesCents: 0,
        companyExpensesCents: 0,
        staffPaidCents: 0,
        netCompanyCents: 0,
      });
    }
    return months.get(month) as FinanceReportMonthRow;
  };

  let grossPaidCents = 0;
  let refundedCents = 0;
  let directApprovedCents = 0;
  let directPendingCents = 0;
  let companyExpensesCents = 0;
  let pendingExpensesCents = 0;
  let staffPaidCents = 0;
  let staffPendingCents = 0;
  let staffCommissionPaidCents = 0;
  let staffReimbursementPaidCents = 0;

  for (const invoice of invoices) {
    if (!["paid", "partially_refunded", "refunded"].includes(invoice.status)) continue;
    const gross = invoice.amount_cents;
    const refunded = Math.min(invoice.refunded_amount_cents ?? 0, gross);
    const net = gross - refunded;
    const code = one(invoice.events)?.region || invoice.region || "Unassigned";
    const month = monthOf(invoice.paid_at ?? invoice.issue_date ?? invoice.created_at);
    grossPaidCents += gross;
    refundedCents += refunded;
    regionRow(code).netRevenueCents += net;
    monthRow(month).netRevenueCents += net;
  }

  for (const expense of expenses) {
    const event = one(expense.events);
    const code = event?.region || expense.region || "Unassigned";
    const approved = expense.status === "approved" || expense.status === "reimbursed";
    const pending = expense.status === "recorded" || expense.status === "submitted";
    const month = monthOf(expense.expense_date);
    if (expense.expense_type === "company_non_deductible") {
      if (approved) {
        companyExpensesCents += expense.amount_cents;
        regionRow(code).companyExpensesCents += expense.amount_cents;
        monthRow(month).companyExpensesCents += expense.amount_cents;
      } else if (pending) {
        pendingExpensesCents += expense.amount_cents;
      }
    } else if (approved) {
      directApprovedCents += expense.amount_cents;
      regionRow(code).directApprovedCents += expense.amount_cents;
      monthRow(month).directExpensesCents += expense.amount_cents;
    } else if (pending) {
      directPendingCents += expense.amount_cents;
      regionRow(code).directPendingCents += expense.amount_cents;
    }
  }

  for (const payment of payments) {
    const code = one(payment.events)?.region || "Unassigned";
    if (payment.status === "paid") {
      staffPaidCents += payment.amount_cents;
      regionRow(code).staffPaidCents += payment.amount_cents;
      monthRow(monthOf(payment.paid_at ?? payment.paid_date ?? payment.created_at)).staffPaidCents += payment.amount_cents;
      if (payment.request_type === "commission") staffCommissionPaidCents += payment.amount_cents;
      else staffReimbursementPaidCents += payment.amount_cents;
    } else if (payment.status === "pending" || payment.status === "approved") {
      staffPendingCents += payment.amount_cents;
    }
  }

  const regionRows = Array.from(regions.values()).map((row) => ({
    ...row,
    netCompanyCents: row.netRevenueCents - row.directApprovedCents - row.staffPaidCents,
  }));
  const monthRows = Array.from(months.values()).map((row) => ({
    ...row,
    netCompanyCents: row.netRevenueCents - row.directExpensesCents - row.staffPaidCents,
  }));

  const netRevenueCents = grossPaidCents - refundedCents;
  return {
    totals: {
      grossPaidCents,
      refundedCents,
      netRevenueCents,
      directApprovedCents,
      directPendingCents,
      companyExpensesCents,
      pendingExpensesCents,
      staffPaidCents,
      staffPendingCents,
      staffCommissionPaidCents,
      staffReimbursementPaidCents,
      netCompanyCents: netRevenueCents - directApprovedCents - staffPaidCents - companyExpensesCents,
      paidInvoiceCount: invoices.filter((invoice) => ["paid", "partially_refunded", "refunded"].includes(invoice.status)).length,
    },
    regions: regionRows.sort((a, b) => b.netRevenueCents - a.netRevenueCents),
    months: monthRows.sort((a, b) => b.month.localeCompare(a.month)),
  };
}
