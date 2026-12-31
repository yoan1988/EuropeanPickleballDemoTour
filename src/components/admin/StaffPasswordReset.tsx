"use client";

import { useActionState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { resetStaffPassword, type StaffActionState } from "@/actions/admin-staff";

const initial: StaffActionState = {};

export default function StaffPasswordReset({ staffId }: { staffId: string }) {
  const [state, action, pending] = useActionState(resetStaffPassword, initial);
  return (
    <div>
      {state.email && state.password && (
        <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-700">Password reset: {state.email}</p>
          <p className="mt-1">
            Temporary password: <code className="rounded bg-white px-2 py-0.5 font-mono font-700">{state.password}</code>
          </p>
          <p className="mt-1 text-xs">
            {state.emailSent ? "Reset email sent via Resend." : "Email not sent — share the temporary password securely."}
          </p>
        </div>
      )}
      {state.error && <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <form action={action}>
        <input type="hidden" name="id" value={staffId} />
        <button type="submit" className="btn btn-secondary btn-sm" disabled={pending}>
          {pending ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
          {pending ? "Resetting…" : "Reset password"}
        </button>
      </form>
    </div>
  );
}
