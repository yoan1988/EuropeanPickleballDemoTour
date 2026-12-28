import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaffContext } from "@/lib/auth";
import StaffGuideContent from "@/components/admin/StaffGuideContent";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Staff Guide — How it works",
  robots: { index: false, follow: false },
};

export default async function AdminHowItWorksPage() {
  const context = await requireStaffContext();
  if (context.role === "admin") redirect("/admin/staff?guide=open#staff-guide");
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Staff Guide</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">How it works</h1>
      </div>
      <StaffGuideContent />
    </div>
  );
}
