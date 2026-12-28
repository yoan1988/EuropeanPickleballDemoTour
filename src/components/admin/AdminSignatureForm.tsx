"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { saveAdminSignature, type SignatureFormState } from "@/actions/admin-signatures";
import type { EmailSignature } from "@/lib/email-signatures";

const initial: SignatureFormState = {};

function whatsappHref(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

function zaloHref(value: string): string {
  const id = value.replace(/[\s+()\-.]/g, "");
  return id ? `https://zalo.me/${id}` : "";
}

export default function AdminSignatureForm({
  signature,
  accountEmail,
}: {
  signature: EmailSignature;
  accountEmail: string;
}) {
  const [state, action, pending] = useActionState(saveAdminSignature, initial);
  return (
    <form action={action} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      {state.success && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          {state.message}
        </div>
      )}
      {state.error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">{state.error}</div>
      )}
      <div>
        <h2 className="font-display text-xl font-800 uppercase text-navy">Admin email signature</h2>
        <p className="mt-1 text-sm text-muted">
          Automatically assigned to <strong className="text-navy">{accountEmail}</strong> and appended to emails you send from the Mailbox. Automated system notifications keep the standard tour footer.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="admin-label" htmlFor="sig-admin-name">Display name *</label>
          <input id="sig-admin-name" name="display_name" required maxLength={120} defaultValue={signature.displayName} className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="sig-admin-role">Role / title</label>
          <input id="sig-admin-role" name="role_title" maxLength={120} defaultValue={signature.roleTitle} className="admin-input" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="sig-admin-email">Email shown</label>
          <input id="sig-admin-email" name="email" type="email" defaultValue={signature.email} className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="sig-admin-whatsapp">WhatsApp (optional)</label>
          <input id="sig-admin-whatsapp" name="whatsapp" maxLength={80} defaultValue={signature.whatsapp} className="admin-input" placeholder="+33 6 12 34 56 78" />
          <p className="mt-1 text-xs text-muted">Shown as a clickable wa.me link.</p>
        </div>
        <div>
          <label className="admin-label" htmlFor="sig-admin-zalo">Zalo (optional)</label>
          <input id="sig-admin-zalo" name="zalo" maxLength={80} defaultValue={signature.zalo} className="admin-input" placeholder="Phone number or Zalo ID" />
          <p className="mt-1 text-xs text-muted">Shown as a clickable zalo.me link.</p>
        </div>
        <div>
          <label className="admin-label" htmlFor="sig-admin-wechat">WeChat (optional)</label>
          <input id="sig-admin-wechat" name="wechat" maxLength={80} defaultValue={signature.wechat} className="admin-input" placeholder="WeChat ID" />
        </div>
        <label className="flex items-center gap-2 self-end text-sm font-600 text-navy">
          <input type="checkbox" name="enabled" defaultChecked={signature.enabled} className="h-4 w-4 accent-[#52b1e8]" />
          Include this signature in sent emails
        </label>
      </div>
      <div className="rounded-xl bg-ice p-4 text-sm">
        <p className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Preview</p>
        <p className="mt-2 text-navy">Kind regards,</p>
        <p className="mt-1 font-700 text-navy">{signature.displayName || "Your name"}</p>
        <p className="text-muted">{signature.roleTitle || "Role / title"}</p>
        <p className="text-muted">{signature.email || "hello@pickleballdemotour.com"}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {signature.whatsapp && (
            <a href={whatsappHref(signature.whatsapp) || "#"} className="font-600 text-brand-ink hover:underline">WhatsApp: {signature.whatsapp}</a>
          )}
          {signature.zalo && (
            <a href={zaloHref(signature.zalo) || "#"} className="font-600 text-brand-ink hover:underline">Zalo: {signature.zalo}</a>
          )}
          {signature.wechat && <span className="font-600 text-navy">WeChat: {signature.wechat}</span>}
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {pending ? "Saving…" : "Save admin signature"}
      </button>
    </form>
  );
}
