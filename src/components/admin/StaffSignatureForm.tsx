import { Save } from "lucide-react";
import { saveStaffSignature } from "@/actions/admin-team";
import type { EmailSignature } from "@/lib/email-signatures";
import type { StaffAccount } from "@/lib/auth";

export default function StaffSignatureForm({
  member,
  signature,
}: {
  member: StaffAccount;
  signature: EmailSignature | null;
}) {
  return (
    <section id="signature" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <h2 className="font-display text-xl font-800 uppercase text-navy">Email signature</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
        Appended to emails sent by this staff member from the shared mailbox. Keep it short and consistent with the tour brand.
      </p>
      <form action={saveStaffSignature} className="mt-5 grid gap-4 lg:grid-cols-12">
        <input type="hidden" name="staff_id" value={member.id} />
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-name">Signature name</label>
          <input id="sig-name" name="signature_display_name" defaultValue={signature?.displayName ?? ""} className="admin-input" placeholder="Auto from email if blank" />
        </div>
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-role">Role / title</label>
          <input id="sig-role" name="signature_role_title" defaultValue={signature?.roleTitle ?? ""} className="admin-input" placeholder="e.g. Country Manager" />
        </div>
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-email">Email shown</label>
          <input id="sig-email" name="signature_email" type="email" defaultValue={signature?.email ?? "hello@pickleballdemotour.com"} className="admin-input" />
        </div>
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-whatsapp">WhatsApp (optional)</label>
          <input id="sig-whatsapp" name="signature_whatsapp" defaultValue={signature?.whatsapp ?? ""} className="admin-input" />
        </div>
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-zalo">Zalo (optional)</label>
          <input id="sig-zalo" name="signature_zalo" defaultValue={signature?.zalo ?? ""} className="admin-input" />
        </div>
        <div className="lg:col-span-4">
          <label className="admin-label" htmlFor="sig-wechat">WeChat (optional)</label>
          <input id="sig-wechat" name="signature_wechat" defaultValue={signature?.wechat ?? ""} className="admin-input" />
        </div>
        <div className="flex flex-wrap items-center gap-4 lg:col-span-12">
          <label className="flex h-10 items-center gap-2 text-sm font-600 text-navy">
            <input type="checkbox" name="signature_enabled" defaultChecked={signature?.enabled !== false} className="h-4 w-4 accent-[#52b1e8]" />
            Signature enabled
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            <Save size={15} /> Save signature
          </button>
        </div>
      </form>
    </section>
  );
}
