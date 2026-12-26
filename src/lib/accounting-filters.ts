import { expenseEvent, type ExpenseRow } from "@/lib/accounting";

export interface ExpenseWorkspaceFilters {
  event: string;
  type: "" | "direct_event" | "company_non_deductible";
  category: string;
  status: string;
  region: string;
  country: string;
  month: string;
}

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parseExpenseFilters(params: SearchParamsRecord): ExpenseWorkspaceFilters {
  const type = first(params.type);
  const month = first(params.month);
  return {
    event: first(params.event).trim(),
    type: type === "direct_event" || type === "company_non_deductible" ? type : "",
    category: first(params.category).trim(),
    status: first(params.status).trim(),
    region: first(params.region).trim(),
    country: first(params.country).trim(),
    month: /^\d{4}-\d{2}$/.test(month) ? month : "",
  };
}

export function expenseFiltersFromURLSearchParams(params: URLSearchParams): ExpenseWorkspaceFilters {
  const record: SearchParamsRecord = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    record[key] = values.length > 1 ? values : values[0] ?? "";
  }
  return parseExpenseFilters(record);
}

export function expenseFiltersToQuery(filters: ExpenseWorkspaceFilters): string {
  const params = new URLSearchParams();
  if (filters.event) params.set("event", filters.event);
  if (filters.type) params.set("type", filters.type);
  if (filters.category) params.set("category", filters.category);
  if (filters.status) params.set("status", filters.status);
  if (filters.region) params.set("region", filters.region);
  if (filters.country) params.set("country", filters.country);
  if (filters.month) params.set("month", filters.month);
  return params.toString();
}

export function filterExpenses(rows: ExpenseRow[], filters: ExpenseWorkspaceFilters): ExpenseRow[] {
  return rows.filter((expense) => {
    const event = expenseEvent(expense);
    if (filters.event && expense.event_id !== filters.event) return false;
    if (filters.type && expense.expense_type !== filters.type) return false;
    if (filters.category && expense.category !== filters.category) return false;
    if (filters.status === "pending_review") {
      if (expense.status !== "recorded" && expense.status !== "submitted") return false;
    } else if (filters.status && expense.status !== filters.status) {
      return false;
    }
    if (filters.region && (event?.region ?? expense.region ?? "") !== filters.region) return false;
    if (filters.country) {
      const country = event?.country ?? expense.country ?? "";
      if (country.toLowerCase() !== filters.country.toLowerCase()) return false;
    }
    if (filters.month && !expense.expense_date.startsWith(filters.month)) return false;
    return true;
  });
}
