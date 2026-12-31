import AdminShell from "@/components/admin/AdminShell";
import { requireStaffContext } from "@/lib/auth";
import { getAdminAlertCounts, getStaffAlertCounts } from "@/lib/alerts";

export const dynamic = "force-dynamic";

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
    const counts = await getAdminAlertCounts();
    badges["/admin/brands"] = counts.approvals;
    badges["/admin/enquiries"] = counts.newEnquiries;
    badges["/admin/emails"] = counts.inboxAwaitingOwner + counts.failedEmails;
    badges["/admin/pipeline"] = counts.overdueFollowups + counts.dueToday;
    badges["/admin/team-notes"] = counts.unreadNotes;
    badges["/admin/invoices"] = counts.documentsToSend + counts.unpaidInvoices + counts.pendingRefunds;
    badges["/admin/accounting"] = counts.expensesToReview + counts.staffPaymentRequests + counts.readySettlements;
    badges["/admin/events"] = counts.eventSetupMissing + counts.eventProposals;
    badges["/admin/hiring"] = counts.newJobApplications;
    badges["/admin/settings"] = counts.invoicingSetupMissing;
  } else {
    const counts = await getStaffAlertCounts(context);
    badges["/admin/enquiries"] = counts.newEnquiries;
    badges["/admin/emails"] = counts.inboxAwaitingReply;
    badges["/admin/pipeline"] = counts.overdueFollowups + counts.dueToday;
    badges["/admin/team-notes"] = counts.unreadNotes;
    badges["/admin/accounting"] = counts.expensesMissingReceipt;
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
