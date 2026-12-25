"use client";

import { useActionState } from "react";
import { CheckCircle2, Euro, Loader2, Save } from "lucide-react";
import { saveEventPricing, type PricingFormState } from "@/actions/admin-pricing";
import type { RegionPricing } from "@/lib/event-pricing";
import { formatEuros, PRICING_TRACK_LABELS, PRICING_TRACKS } from "@/lib/pricing";

const initialState: PricingFormState = {};

function FieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

function amountValue(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2);
}

export default function PricingForm({ rows }: { rows: RegionPricing[] }) {
  const [state, formAction, pending] = useActionState(saveEventPricing, initialState);
  return (
    <form action={formAction} className="space-y-6">
      {state.success && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {state.message ?? "Event pricing saved."}
        </div>
      )}
      {state.error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Event pricing by region</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Every event receives its price automatically from its region and category. Existing invoices keep their issued amount.
            </p>
          </div>
          <span className="rounded-full bg-ice px-3 py-1 text-xs font-700 uppercase tracking-[0.08em] text-brand">Admin only</span>
        </div>

        <div className="mt-4 rounded-xl bg-ice px-4 py-3 text-xs leading-relaxed text-navy">
          PPA Tour, APP Tour and International Open events use the <strong>{PRICING_TRACK_LABELS.tournament_demo}</strong> price.
          Club Demo events use the <strong>{PRICING_TRACK_LABELS.club_demo}</strong> price. All prices are in EUR.
        </div>

        <div className="mt-5 grid gap-3">
          {rows.map((row) => (
            <div key={row.regionCode} className="rounded-xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-lg font-800 uppercase text-navy">{row.regionName}</p>
                {row.updatedAt && (
                  <p className="text-[0.68rem] text-muted">Last updated {new Date(row.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                )}
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {PRICING_TRACKS.map((track) => {
                  const field = `price_${row.regionCode}_${track}`;
                  const cents = track === "tournament_demo" ? row.tournamentCents : row.clubCents;
                  return (
                    <div key={track}>
                      <label className="admin-label" htmlFor={field}>
                        {PRICING_TRACK_LABELS[track]} (EUR) *
                      </label>
                      <div className="relative">
                        <Euro size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                          id={field}
                          name={field}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          max="10000"
                          step="0.01"
                          required
                          defaultValue={amountValue(cents)}
                          className="admin-input pl-9"
                          aria-invalid={Boolean(state.fieldErrors?.[field])}
                        />
                      </div>
                      <FieldError errors={state.fieldErrors} name={field} />
                      <p className="mt-1 text-xs text-muted">
                        Current: {cents === null ? "Not set" : formatEuros(cents, row.currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted">
          New events created after saving use these prices. Changing a region or category on an existing event recalculates that event&apos;s price; invoices already requested stay unchanged.
        </p>

        <button type="submit" className="btn btn-primary mt-5" disabled={pending || rows.length === 0}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {pending ? "Saving…" : "Save event pricing"}
        </button>
      </section>
    </form>
  );
}
