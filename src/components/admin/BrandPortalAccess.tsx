"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { resetBrandPortalPassword } from "@/actions/admin-brands";
import type { BrandPasswordState } from "@/lib/types";

const initialState: BrandPasswordState = {};

export default function BrandPortalAccess({
  brandId,
  brandSlug,
  accountEmail,
  contactEmail,
}: {
  brandId: string;
  brandSlug: string | null;
  accountEmail: string | null;
  contactEmail: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    resetBrandPortalPassword,
    initialState,
  );

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <h2 className="font-display text-xl font-800 uppercase text-navy">
        Brand portal
      </h2>
      <p className="mt-1 text-sm text-muted">
        The private brand portal uses the brand contact email as login. Share
        the email and password manually with the brand. The password stays
        valid until you generate a new one here.
      </p>

      <div className="mt-4 space-y-2 text-sm">
        <p className="flex items-center gap-2 text-navy">
          <CheckCircle2
            size={16}
            className={accountEmail ? "text-emerald-600" : "text-muted"}
          />
          {accountEmail
            ? `Portal account active: ${accountEmail}`
            : "No portal account yet - save a contact email above."}
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link
            href="/brand-portal/login"
            target="_blank"
            className="text-sm font-600 text-brand hover:underline"
          >
            Open brand portal login
          </Link>
          {brandSlug && (
            <Link
              href={`/brands/${brandSlug}`}
              target="_blank"
              className="text-sm font-600 text-brand hover:underline"
            >
              View public brand page
            </Link>
          )}
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && state.password && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-600">New portal password generated</p>
          <div className="mt-2 space-y-1 text-navy">
            <p>
              <span className="font-600 text-muted">Email:</span> {state.email}
            </p>
            <p>
              <span className="font-600 text-muted">Password:</span>{" "}
              <code className="rounded bg-white px-2 py-1 font-mono text-xs font-700">
                {state.password}
              </code>
            </p>
          </div>
          <p className="mt-2 text-xs text-emerald-800">
            Share it manually with the brand. It remains valid until the next
            reset.
          </p>
        </div>
      )}

      <form action={formAction} className="mt-4">
        <input type="hidden" name="brand_id" value={brandId} />
        <button
          type="submit"
          className="btn btn-secondary btn-sm"
          disabled={pending || (!accountEmail && !contactEmail)}
        >
          {pending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <KeyRound size={16} />
          )}
          {pending
            ? "Generating…"
            : accountEmail
              ? "Generate new password"
              : "Create portal password"}
        </button>
      </form>
    </section>
  );
}
