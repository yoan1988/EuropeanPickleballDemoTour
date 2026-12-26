"use client";

import { useActionState } from "react";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { updateBrandPassword } from "@/actions/brand-portal";
import type { BrandPasswordState } from "@/lib/types";

const initialState: BrandPasswordState = {};

export default function BrandPasswordForm() {
  const [state, formAction, pending] = useActionState(updateBrandPassword, initialState);
  return (
    <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-2">
      {state.success && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 sm:col-span-2">
          <CheckCircle2 size={16} /> {state.message ?? "Password updated."}
        </p>
      )}
      {state.error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
          {state.error}
        </p>
      )}
      <div>
        <label className="admin-label" htmlFor="brand-new-password">New password *</label>
        <input id="brand-new-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor="brand-confirm-password">Confirm password *</label>
        <input id="brand-confirm-password" name="password_confirm" type="password" required minLength={8} autoComplete="new-password" className="admin-input" />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-secondary btn-sm" disabled={pending}>
          {pending ? <Loader2 size={15} className="animate-spin" /> : <KeyRound size={15} />}
          {pending ? "Updating…" : "Update password"}
        </button>
      </div>
    </form>
  );
}
