"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2, Store } from "lucide-react";
import { brandSignInAction, type BrandLoginState } from "@/actions/brand-auth";

const initialState: BrandLoginState = {};

export default function BrandLoginForm() {
  const [state, formAction, pending] = useActionState(
    brandSignInAction,
    initialState,
  );
  return (
    <form
      action={formAction}
      className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-soft sm:p-8"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
        <Store size={24} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-800 uppercase text-navy">
        Brand portal
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Manage your brand page, paddles and offers. Changes are reviewed by the
        tour team before they appear publicly.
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
          <label className="field-label" htmlFor="brand-login-email">
            Email address
          </label>
          <input
            id="brand-login-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="field-input"
            placeholder="brand@example.com"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="brand-login-password">
            Password
          </label>
          <input
            id="brand-login-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="field-input"
            placeholder="Your password"
          />
        </div>
      </div>

      <button type="submit" className="btn btn-primary mt-6 w-full" disabled={pending}>
        {pending && <Loader2 size={18} className="animate-spin" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <Link
        href="/"
        className="mt-5 inline-flex text-sm font-600 text-muted transition-colors hover:text-brand"
      >
        Back to the tour website
      </Link>
    </form>
  );
}
