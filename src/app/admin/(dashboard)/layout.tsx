import AdminShell from "@/components/admin/AdminShell";
import { requireStaffContext } from "@/lib/auth";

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
  return (
    <AdminShell
      email={context.user.email ?? "Admin"}
      role={context.role}
      scopeLabel={scopeLabel}
    >
      {children}
    </AdminShell>
  );
}
