"use client";

import { useActionState } from "react";
import { Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import {
  createStaff,
  deleteStaff,
  resetStaffPassword,
  updateStaffScope,
  type StaffActionState,
} from "@/actions/admin-staff";
import type { StaffAccount } from "@/lib/auth";
import type { EmailSignature } from "@/lib/email-signatures";
import type { RegionRow } from "@/lib/regions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

const initial: StaffActionState = {};

export default function StaffManager({
  staff,
  regions,
  countryOptions,
  signatures = {},
}: {
  staff: StaffAccount[];
  regions: RegionRow[];
  countryOptions: string[];
  signatures?: Record<string, EmailSignature>;
}) {
  const [createState, createAction, creating] = useActionState(createStaff, initial);
  const [resetState, resetAction, resetting] = useActionState(resetStaffPassword, initial);

  return (
    <div className="space-y-6">
      {createState.email && createState.password && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
          <p className="font-700">Staff account created: {createState.email}</p>
          <p className="mt-1">Temporary password: <code className="rounded bg-white px-2 py-0.5 font-mono font-700">{createState.password}</code></p>
          <p className="mt-1">{createState.emailSent ? "Invitation email sent via Resend." : "Email not sent - share the temporary password securely."}</p>
        </div>
      )}
      {resetState.email && resetState.password && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
          <p className="font-700">Password reset: {resetState.email}</p>
          <p className="mt-1">New temporary password: <code className="rounded bg-white px-2 py-0.5 font-mono font-700">{resetState.password}</code></p>
          <p className="mt-1">{resetState.emailSent ? "Reset email sent via Resend." : "Email not sent - share the temporary password securely."}</p>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Create staff account</h2>
        <p className="mt-1 text-sm text-muted">Staff see enquiries and pipeline records assigned to them, emails assigned to them or linked to their contacts, and testers in their assigned regions/countries. New contacts can only be created inside their assigned scope.</p>
        {createState.error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{createState.error}</p>}
        <form action={createAction} className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-email">Email *</label>
            <input id="staff-email" name="email" type="email" required className="admin-input" autoComplete="off" />
          </div>
          <div className="lg:col-span-4">
            <span className="admin-label">Regions *</span>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {regions.map((region) => (
                <label key={region.code} className="flex items-center gap-2 text-sm text-navy">
                  <input type="checkbox" name="regions" value={region.code} className="h-4 w-4 accent-[#285fbf]" />
                  {region.name}
                </label>
              ))}
            </div>
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-countries">Countries (optional)</label>
            <input id="staff-countries" name="countries" list="staff-country-options" className="admin-input" placeholder="France, Belgium (blank = all countries in region)" />
            <datalist id="staff-country-options">
              {countryOptions.map((country) => <option key={country} value={country} />)}
            </datalist>
            <p className="mt-1 text-xs text-muted">Leave blank to allow every country inside the selected regions.</p>
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-name">Signature name</label>
            <input id="staff-signature-name" name="signature_display_name" className="admin-input" placeholder="Auto from email if blank" />
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-role">Signature role / title</label>
            <input id="staff-signature-role" name="signature_role_title" className="admin-input" placeholder="e.g. Tour Operations" />
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-email">Signature email shown</label>
            <input id="staff-signature-email" name="signature_email" type="email" className="admin-input" placeholder="hello@pickleballdemotour.com" />
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-whatsapp">WhatsApp (optional)</label>
            <input id="staff-signature-whatsapp" name="signature_whatsapp" className="admin-input" placeholder="+33 6 12 34 56 78" />
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-zalo">Zalo (optional)</label>
            <input id="staff-signature-zalo" name="signature_zalo" className="admin-input" />
          </div>
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="staff-signature-wechat">WeChat (optional)</label>
            <input id="staff-signature-wechat" name="signature_wechat" className="admin-input" />
          </div>
          <div className="lg:col-span-12">
            <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
              {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              {creating ? "Creating…" : "Create staff access"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Staff accounts ({staff.length})</h2>
        {staff.length === 0 && (
          <p className="rounded-2xl border border-line bg-white p-6 text-sm text-muted">No staff accounts yet.</p>
        )}
        {staff.map((member) => (
          <article key={member.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-xl font-800 uppercase text-navy">{member.email}</p>
                <p className="mt-1 text-xs text-muted">{member.active ? "Active" : "Deactivated"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={resetAction}>
                  <input type="hidden" name="id" value={member.id} />
                  <button type="submit" className="btn btn-secondary btn-sm" disabled={resetting}>
                    {resetting ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                    Reset password
                  </button>
                </form>
                <form action={deleteStaff}>
                  <input type="hidden" name="id" value={member.id} />
                  <ConfirmSubmitButton
                    message={`Delete staff account ${member.email}? This removes their login and cannot be undone.`}
                    ariaLabel={`Delete staff ${member.email}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} /> Delete
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
            <form action={updateStaffScope} className="mt-4 grid gap-4 lg:grid-cols-12">
              <input type="hidden" name="id" value={member.id} />
              <div className="lg:col-span-5">
                <span className="admin-label">Regions *</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {regions.map((region) => (
                    <label key={region.code} className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-600 text-navy">
                      <input type="checkbox" name="regions" value={region.code} defaultChecked={(member.regions ?? []).includes(region.code)} className="h-3.5 w-3.5 accent-[#285fbf]" />
                      {region.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-4">
                <label className="admin-label" htmlFor={`staff-countries-${member.id}`}>Countries (optional)</label>
                <input id={`staff-countries-${member.id}`} name="countries" list="staff-country-options" className="admin-input" defaultValue={(member.countries ?? []).join(", ")} />
              </div>
              <div className="lg:col-span-4">
                <label className="admin-label" htmlFor={`staff-sig-name-${member.id}`}>Signature name</label>
                <input
                  id={`staff-sig-name-${member.id}`}
                  name="signature_display_name"
                  defaultValue={signatures[member.id]?.displayName ?? ""}
                  className="admin-input"
                  placeholder="Auto from email if blank"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="admin-label" htmlFor={`staff-sig-role-${member.id}`}>Role / title</label>
                <input
                  id={`staff-sig-role-${member.id}`}
                  name="signature_role_title"
                  defaultValue={signatures[member.id]?.roleTitle ?? ""}
                  className="admin-input"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="admin-label" htmlFor={`staff-sig-whatsapp-${member.id}`}>WhatsApp (optional)</label>
                <input
                  id={`staff-sig-whatsapp-${member.id}`}
                  name="signature_whatsapp"
                  defaultValue={signatures[member.id]?.whatsapp ?? ""}
                  className="admin-input"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="admin-label" htmlFor={`staff-sig-zalo-${member.id}`}>Zalo (optional)</label>
                <input
                  id={`staff-sig-zalo-${member.id}`}
                  name="signature_zalo"
                  defaultValue={signatures[member.id]?.zalo ?? ""}
                  className="admin-input"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="admin-label" htmlFor={`staff-sig-wechat-${member.id}`}>WeChat (optional)</label>
                <input
                  id={`staff-sig-wechat-${member.id}`}
                  name="signature_wechat"
                  defaultValue={signatures[member.id]?.wechat ?? ""}
                  className="admin-input"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="admin-label" htmlFor={`staff-sig-email-${member.id}`}>Email shown</label>
                <input
                  id={`staff-sig-email-${member.id}`}
                  name="signature_email"
                  type="email"
                  defaultValue={signatures[member.id]?.email ?? "hello@pickleballdemotour.com"}
                  className="admin-input"
                />
              </div>
              <div className="flex flex-wrap items-end gap-3 lg:col-span-12">
                <label className="flex h-10 items-center gap-2 text-sm font-600 text-navy">
                  <input type="checkbox" name="signature_enabled" defaultChecked={signatures[member.id]?.enabled !== false} className="h-4 w-4 accent-[#285fbf]" />
                  Signature enabled
                </label>
                <label className="flex h-10 items-center gap-2 text-sm font-600 text-navy">
                  <input type="checkbox" name="active" defaultChecked={member.active} className="h-4 w-4 accent-[#285fbf]" />
                  Active
                </label>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Save size={15} /> Save scope &amp; signature
                </button>
              </div>
            </form>
          </article>
        ))}
      </section>
    </div>
  );
}
