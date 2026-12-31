"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2, UserPlus } from "lucide-react";
import { createStaff, type StaffActionState } from "@/actions/admin-staff";
import type { RegionRow } from "@/lib/regions";
import type { MarketCountry } from "@/lib/event-pricing";

const initial: StaffActionState = {};

export default function StaffCreateForm({
  regions,
  countries,
}: {
  regions: RegionRow[];
  countries: MarketCountry[];
}) {
  const [state, action, pending] = useActionState(createStaff, initial);

  if (state.email && state.password) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <p className="font-700">Staff account created: {state.email}</p>
        <p className="mt-1">
          Temporary password: <code className="rounded bg-white px-2 py-0.5 font-mono font-700">{state.password}</code>
        </p>
        <p className="mt-1">
          {state.emailSent ? "Invitation email sent via Resend." : "Email not sent — share the temporary password securely."}
        </p>
        {state.staffId && (
          <Link href={`/admin/team?member=${state.staffId}`} className="btn btn-primary btn-sm mt-4">
            Continue to profile &amp; hubs
          </Link>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      {state.error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {state.error}
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label className="admin-label" htmlFor="team-new-email">Staff email *</label>
          <input id="team-new-email" name="email" type="email" required className="admin-input" autoComplete="off" placeholder="name@example.com" />
          <p className="mt-1 text-xs text-muted">A temporary password is generated and an invitation email is sent. Public profile photo and bio are added after creating the account.</p>
        </div>
        <div>
          <span className="admin-label">Regions *</span>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {regions.map((region) => (
              <label key={region.code} className="flex items-center gap-2 text-sm text-navy">
                <input type="checkbox" name="regions" value={region.code} className="h-4 w-4 accent-[#52b1e8]" />
                {region.name}
              </label>
            ))}
          </div>
        </div>
      </div>
      <details className="rounded-xl border border-line bg-ice/40 p-4">
        <summary className="cursor-pointer font-display text-sm font-700 uppercase tracking-[0.06em] text-navy">
          Country overrides (optional)
        </summary>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Leave unchecked to cover all countries in the selected regions. Check specific countries to restrict this staff member.
        </p>
        <div className="mt-4 max-h-72 space-y-4 overflow-y-auto pr-1">
          {regions.map((region) => {
            const regionCountries = countries.filter((country) => country.region_code === region.code);
            if (regionCountries.length === 0) return null;
            return (
              <div key={region.code}>
                <p className="font-display text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">{region.name}</p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {regionCountries.map((country) => (
                    <label key={country.code} className="flex items-center gap-2 text-sm text-navy">
                      <input type="checkbox" name="countries" value={country.name} className="h-4 w-4 accent-[#52b1e8]" />
                      {country.name}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </details>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
        {pending ? "Creating…" : "Create staff account"}
      </button>
    </form>
  );
}
