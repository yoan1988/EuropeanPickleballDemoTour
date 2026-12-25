import AdminShell from "@/components/admin/AdminShell";
import { requireStaffContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function countRows(
  table: string,
  column: string,
  value: string | string[] | boolean,
): Promise<number> {
  const admin = createAdminClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = admin.from(table).select("id", { count: "exact", head: true });
  query = Array.isArray(value) ? query.in(column, value) : query.eq(column, value);
  const { count, error } = await query;
  if (error) {
    console.error(`Failed to count ${table}:`, error.message);
    return 0;
  }
  return count ?? 0;
}

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await requireStaffContext();
  const staff = context.staff;
  const scopeLabel =
    context.role === "staff" && staff
      ? `Regions: ${(staff.regions ?? []).join(", ") || "—"} · Countries: ${
          (staff.countries ?? []).length ? staff.countries.join(", ") : "all in region"
        }`
      : undefined;

  const badges: Record<string, number> = {};
  if (context.role === "admin") {
    const [pendingApprovals, newEnquiries, requestedInvoices, requestedSelections, pendingExpenses, unreadNotes] = await Promise.all([
      countRows("brand_submissions", "status", "pending"),
      countRows("enquiries", "status", "new"),
      countRows("brand_invoices", "status", "requested"),
      countRows("brand_event_requests", "status", "requested"),
      countRows("expenses", "status", ["recorded", "submitted"]),
      countRows("pipeline_note_threads", "admin_unread", true),
    ]);
    badges["/admin/approvals"] = pendingApprovals;
    badges["/admin/enquiries"] = newEnquiries;
    badges["/admin/invoices"] = requestedInvoices + requestedSelections;
    badges["/admin/accounting"] = pendingExpenses;
    badges["/admin/pipeline"] = unreadNotes;
  } else if (context.role === "staff" && staff) {
    const admin = createAdminClient();
    const [{ count }, { count: noteCount }] = await Promise.all([
      admin
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .eq("assigned_staff_id", staff.id)
        .eq("status", "new"),
      admin
        .from("pipeline_note_threads")
        .select("id", { count: "exact", head: true })
        .eq("to_staff_id", staff.id)
        .eq("staff_unread", true),
    ]);
    badges["/admin/enquiries"] = count ?? 0;
    badges["/admin/pipeline"] = noteCount ?? 0;
  }

  return (
    <AdminShell
      email={context.user.email ?? "Admin"}
      role={context.role}
      scopeLabel={scopeLabel}
      badges={badges}
    >
      {children}
    </AdminShell>
  );
}
