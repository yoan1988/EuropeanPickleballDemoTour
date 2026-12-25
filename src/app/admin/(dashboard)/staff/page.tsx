import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getStaffList, getStaffCountryOptions } from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import StaffManager from "@/components/admin/StaffManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Staff", robots: { index: false, follow: false } };

export default async function AdminStaffPage() {
  await requireAdmin();
  const [staff, regions, countryOptions] = await Promise.all([
    getStaffList(),
    getRegions(),
    getStaffCountryOptions(),
  ]);
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Team access</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Staff</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Create restricted staff logins. Staff can edit Enquiries, Pipeline, Contacts and Testers only for their assigned regions and countries.
        </p>
      </div>
      <StaffManager staff={staff} regions={regions} countryOptions={countryOptions} />
    </div>
  );
}
