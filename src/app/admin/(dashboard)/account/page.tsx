import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAdminSignature } from "@/lib/email-signatures";
import AdminSignatureForm from "@/components/admin/AdminSignatureForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - My account", robots: { index: false, follow: false } };

export default async function AdminAccountPage() {
  const user = await requireAdmin();
  const signature = await getAdminSignature(user.email ?? "");
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="My account"
        title="Email signature"
        description="This signature is appended to emails sent from your admin account. Staff signatures are managed in each person's profile under Team & Network."
      />
      <AdminSignatureForm signature={signature} accountEmail={user.email ?? ""} />
    </div>
  );
}
