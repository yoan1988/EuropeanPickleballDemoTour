"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  KeyRound,
  Loader2,
  Rocket,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  openBrandPortal,
  resetBrandPortalPassword,
  setBrandPortalStage,
} from "@/actions/admin-brands";
import type { BrandPasswordState, BrandPortalStage } from "@/lib/types";
import type { BrandReadiness } from "@/lib/brand-onboarding";

const initialState: BrandPasswordState = {};

const STAGE_COPY: Record<BrandPortalStage, { label: string; className: string; description: string }> = {
  draft: {
    label: "Draft",
    className: "bg-ice text-muted",
    description: "Prepare the brand page first. The brand has no portal access yet.",
  },
  prelaunch: {
    label: "Pre-launch",
    className: "bg-amber-100 text-amber-800",
    description: "Portal is open for preparation. Schedule selection and billing are preview-only until launched.",
  },
  live: {
    label: "Live",
    className: "bg-emerald-100 text-emerald-700",
    description: "Portal is fully active: event selection, billing and tester reporting are enabled.",
  },
};

function ChecklistItem({
  done,
  label,
  detail,
}: {
  done: boolean;
  label: string;
  detail: string;
}) {
  return (
    <li className="flex items-start gap-2.5 rounded-xl border border-line bg-white px-3.5 py-2.5">
      {done ? (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
      ) : (
        <Circle size={18} className="mt-0.5 shrink-0 text-amber-500" />
      )}
      <span>
        <span className="block text-sm font-600 text-navy">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{detail}</span>
      </span>
    </li>
  );
}

function CredentialsPanel({
  state,
  context,
}: {
  state: BrandPasswordState;
  context: "open" | "reset";
}) {
  if (!state.success || !state.password) return null;
  return (
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
      <p className="font-600">
        {context === "open" ? "Portal opened — credentials ready" : "New portal password generated"}
      </p>
      {state.message && <p className="mt-1 text-xs leading-relaxed">{state.message}</p>}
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
        Share these credentials securely with the brand. The password remains valid until the next reset.
      </p>
    </div>
  );
}

export default function BrandPortalAccess({
  brandId,
  stage,
  readiness,
  accountEmail,
  contactEmail,
}: {
  brandId: string;
  stage: BrandPortalStage;
  readiness: BrandReadiness;
  accountEmail: string | null;
  contactEmail: string | null;
}) {
  const [resetState, resetAction, resetPending] = useActionState(
    resetBrandPortalPassword,
    initialState,
  );
  const [openState, openAction, openPending] = useActionState(
    openBrandPortal,
    initialState,
  );
  const stageMeta = STAGE_COPY[stage];
  const canSwitchLive = Boolean(accountEmail) && readiness.canOpenPortal;

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-800 uppercase text-navy">
            Brand portal onboarding
          </h2>
          <p className="mt-1 text-sm text-muted">
            Validate the brand page, open portal access in pre-launch, then switch to live when ready.
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] ${stageMeta.className}`}
        >
          {stageMeta.label}
        </span>
      </div>
      <p className="mt-3 rounded-xl border border-line bg-ice px-3.5 py-2.5 text-xs leading-relaxed text-navy">
        {stageMeta.description}
      </p>

      <div className="mt-4">
        <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
          Readiness checklist
        </p>
        <ul className="mt-2 space-y-2">
          <ChecklistItem
            done={readiness.hasContactEmail}
            label="Brand contact email"
            detail={
              contactEmail
                ? `Portal login: ${contactEmail}`
                : "Add a valid contact email in the brand information section above."
            }
          />
          <ChecklistItem
            done={readiness.hasLogo}
            label="Brand logo"
            detail="Upload a logo in the brand logo section above."
          />
          <ChecklistItem
            done={readiness.hasDescription}
            label="Public description"
            detail="Add a short description (at least 10 characters) for the brand page."
          />
          <ChecklistItem
            done={readiness.billingComplete}
            label="Invoicing details (needed before billing)"
            detail="Legal name, billing address, city and country. Can be completed later in the brand page."
          />
        </ul>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <p className="flex items-center gap-2 text-navy">
          <ShieldCheck size={16} className={accountEmail ? "text-emerald-600" : "text-muted"} />
          {accountEmail
            ? `Portal account active: ${accountEmail}`
            : "No portal account yet — open the portal when the checklist is ready."}
        </p>
        <Link
          href="/brand-portal/login"
          target="_blank"
          className="inline-flex text-sm font-600 text-brand-ink hover:underline"
        >
          Open brand portal login
        </Link>
      </div>

      {openState.error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          <TriangleAlert size={17} className="mt-0.5 shrink-0" />
          <span>{openState.error}</span>
        </div>
      )}
      <CredentialsPanel state={openState} context="open" />

      {stage === "draft" ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm font-600 text-navy">Next step: open portal access</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Sends a branded invitation email with login and temporary password. Portal starts in pre-launch mode.
          </p>
          <form action={openAction} className="mt-3">
            <input type="hidden" name="brand_id" value={brandId} />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={openPending || !readiness.canOpenPortal}
            >
              {openPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Rocket size={16} />
              )}
              {openPending ? "Opening portal…" : "Open brand portal (pre-launch)"}
            </button>
          </form>
          {!readiness.canOpenPortal && (
            <p className="mt-2 text-xs leading-relaxed text-amber-800">
              Complete the required checklist items above to enable portal access.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-5 border-t border-line pt-4">
            <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
              Portal stage
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Public visibility is controlled separately by “Show this brand on the public website”.
              Switching stage only controls whether the brand portal is in preparation or fully active.
            </p>
            {stage === "prelaunch" ? (
              <div className="mt-3">
                <form action={setBrandPortalStage}>
                  <input type="hidden" name="brand_id" value={brandId} />
                  <input type="hidden" name="stage" value="live" />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!canSwitchLive}
                  >
                    <Rocket size={16} />
                    Switch portal to live
                  </button>
                </form>
                {!canSwitchLive && (
                  <p className="mt-2 text-xs leading-relaxed text-amber-800">
                    Portal account and all readiness checklist items are required before switching to live.
                  </p>
                )}
              </div>
            ) : (
              <form action={setBrandPortalStage} className="mt-3">
                <input type="hidden" name="brand_id" value={brandId} />
                <input type="hidden" name="stage" value="prelaunch" />
                <button type="submit" className="btn btn-secondary btn-sm">
                  Move portal back to pre-launch
                </button>
              </form>
            )}
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
              Portal password
            </p>
            {resetState.error && (
              <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
                {resetState.error}
              </div>
            )}
            <CredentialsPanel state={resetState} context="reset" />
            <form action={resetAction} className="mt-3">
              <input type="hidden" name="brand_id" value={brandId} />
              <button
                type="submit"
                className="btn btn-secondary btn-sm"
                disabled={resetPending || (!accountEmail && !contactEmail)}
              >
                {resetPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <KeyRound size={16} />
                )}
                {resetPending
                  ? "Generating…"
                  : accountEmail
                    ? "Generate new password"
                    : "Create portal password"}
              </button>
            </form>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              The password stays valid until you generate a new one here. The login email is the brand contact email.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
