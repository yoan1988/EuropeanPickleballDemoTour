"use client";

import { useActionState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { signInAction, type LoginState } from "@/actions/auth";

const initialState: LoginState = {};

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(
    signInAction,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
        <LockKeyhole size={24} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-800 uppercase text-navy">
        Admin sign in
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Access the European Pickleball Demo Tour management dashboard.
      </p>

      {state.error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      <div className="mt-6 space-y-4">
        <div>
          <label className="field-label" htmlFor="admin-email">
            Email address
          </label>
          <input
            id="admin-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="field-input"
            placeholder="admin@example.com"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="admin-password">
            Password
          </label>
          <input
            id="admin-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="field-input"
            placeholder="Your password"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary mt-6 w-full"
      >
        {pending && <Loader2 size={18} className="animate-spin" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
