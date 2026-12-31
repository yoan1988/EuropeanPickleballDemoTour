import type { Metadata } from "next";
import { requireStaffContext } from "@/lib/auth";
import StaffGuideContent from "@/components/admin/StaffGuideContent";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Staff guide", robots: { index: false, follow: false } };

export default async function AdminHowItWorksPage() {
  await requireStaffContext();
  return (
    <div className="space-y-6">
      <AdminPageHeader eyebrow="Help" title="How it works" description="Responsibilities, event operations, expense rules and payout workflow explained." />
      <StaffGuideContent />
    </div>
  );
}
