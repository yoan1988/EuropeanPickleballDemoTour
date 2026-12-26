"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { Briefcase, CheckCircle2, Clock, Loader2, MapPin, Send, Upload } from "lucide-react";
import { submitJobApplication, type CareerFormState } from "@/actions/hiring";
import {
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_LABELS,
  type JobOffer,
} from "@/lib/hiring";

const initialState: CareerFormState = {};

function FieldError({ errors, name }: { errors?: Record<string, string>; name: string }) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

function formatDeadline(value: string | null): string {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split(/\r?\n/).map((line, index) =>
        line.trim() ? (
          <p key={index} className="text-sm leading-relaxed text-navy/80">{line}</p>
        ) : null,
      )}
    </>
  );
}

export default function CareerOffers({ offers }: { offers: JobOffer[] }) {
  const [state, formAction, pending] = useActionState(submitJobApplication, initialState);
  const [selectedId, setSelectedId] = useState(offers[0]?.id ?? "");
  const startedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);

  if (offers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center shadow-soft">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Briefcase size={22} />
        </span>
        <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No open positions right now</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          We are not hiring at the moment. Check back soon for new opportunities with the Pickleball Demo Tour.
        </p>
      </div>
    );
  }

  const selectedOffer = offers.find((offer) => offer.id === selectedId) ?? offers[0];

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        {offers.map((offer) => {
          const selected = offer.id === selectedOffer.id;
          return (
            <article key={offer.id} className={`rounded-2xl border bg-white p-5 shadow-soft sm:p-6 ${selected ? "border-brand" : "border-line"}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                    {EMPLOYMENT_TYPE_LABELS[offer.employment_type]} · {WORK_MODE_LABELS[offer.work_mode]}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy sm:text-3xl">{offer.title}</h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><MapPin size={14} /> {offer.location}</span>
                    {offer.expires_at && <span className="inline-flex items-center gap-1"><Clock size={14} /> Apply by {formatDeadline(offer.expires_at)}</span>}
                    {offer.compensation && <span>{offer.compensation}</span>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(offer.id);
                    window.setTimeout(() => document.getElementById("career-apply")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
                  }}
                  className={`btn btn-sm ${selected ? "btn-primary" : "btn-secondary"}`}
                >
                  {selected ? "Selected — apply below" : "Apply for this role"}
                </button>
              </div>
              {offer.short_description && <p className="mt-3 text-sm leading-relaxed text-muted">{offer.short_description}</p>}
              <div className="mt-4 space-y-2">
                <Lines text={offer.description} />
              </div>
              {offer.responsibilities && (
                <div className="mt-4 border-t border-line pt-4">
                  <h3 className="font-display text-sm font-800 uppercase tracking-[0.08em] text-navy">Responsibilities</h3>
                  <div className="mt-2 space-y-1">
                    <Lines text={offer.responsibilities} />
                  </div>
                </div>
              )}
              {offer.requirements && (
                <div className="mt-4 border-t border-line pt-4">
                  <h3 className="font-display text-sm font-800 uppercase tracking-[0.08em] text-navy">Requirements</h3>
                  <div className="mt-2 space-y-1">
                    <Lines text={offer.requirements} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <section id="career-apply" className="scroll-mt-28 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
        {state.success ? (
          <div className="flex flex-col items-center py-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
              <CheckCircle2 size={28} />
            </span>
            <h2 className="mt-4 font-display text-3xl font-800 uppercase text-navy">Application received</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{state.message}</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Send size={18} className="text-brand" />
              <h2 className="font-display text-2xl font-800 uppercase text-navy">Apply now</h2>
            </div>
            <p className="mt-1 text-sm text-muted">
              Applying for: <strong className="text-navy">{selectedOffer.title}</strong>
            </p>
            <form action={formAction} className="mt-5 space-y-5">
              <input type="hidden" name="form_started_at" ref={startedRef} />
              <div className="hidden" aria-hidden="true">
                <label htmlFor="career-website">Leave this field empty</label>
                <input id="career-website" type="text" name="website_hp" tabIndex={-1} autoComplete="off" />
              </div>
              {state.error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">{state.error}</div>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="career-offer">Position *</label>
                  <select
                    id="career-offer"
                    name="offer_id"
                    required
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                    className="field-input"
                  >
                    {offers.map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}
                  </select>
                  <FieldError errors={state.fieldErrors} name="offer_id" />
                </div>
                <div>
                  <label className="field-label" htmlFor="career-name">Full name *</label>
                  <input id="career-name" name="full_name" type="text" required autoComplete="name" className="field-input" />
                  <FieldError errors={state.fieldErrors} name="full_name" />
                </div>
                <div>
                  <label className="field-label" htmlFor="career-email">Email *</label>
                  <input id="career-email" name="email" type="email" required autoComplete="email" className="field-input" />
                  <FieldError errors={state.fieldErrors} name="email" />
                </div>
                <div>
                  <label className="field-label" htmlFor="career-phone">Phone (optional)</label>
                  <input id="career-phone" name="phone" type="tel" autoComplete="tel" className="field-input" />
                  <FieldError errors={state.fieldErrors} name="phone" />
                </div>
                <div>
                  <label className="field-label" htmlFor="career-location">Location (optional)</label>
                  <input id="career-location" name="location" type="text" autoComplete="address-level2" className="field-input" placeholder="City, country" />
                  <FieldError errors={state.fieldErrors} name="location" />
                </div>
                <div>
                  <label className="field-label" htmlFor="career-linkedin">LinkedIn URL (optional)</label>
                  <input id="career-linkedin" name="linkedin_url" type="url" className="field-input" placeholder="https://linkedin.com/in/..." />
                  <FieldError errors={state.fieldErrors} name="linkedin_url" />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="career-portfolio">Portfolio / website (optional)</label>
                  <input id="career-portfolio" name="portfolio_url" type="url" className="field-input" placeholder="https://..." />
                  <FieldError errors={state.fieldErrors} name="portfolio_url" />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="career-cover">Cover note</label>
                  <textarea id="career-cover" name="cover_note" rows={5} className="field-input" placeholder="Tell us why you would like to join the tour..." />
                  <FieldError errors={state.fieldErrors} name="cover_note" />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="career-cv">CV / résumé (optional — PDF, DOC or DOCX, max 10 MB)</label>
                  <input id="career-cv" name="cv" type="file" accept=".pdf,.doc,.docx" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700" />
                  <FieldError errors={state.fieldErrors} name="cv" />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-navy">
                    <input type="checkbox" name="consent" value="yes" required className="mt-1 h-4 w-4 accent-[#285fbf]" />
                    <span>I agree that my application details may be stored and reviewed by the Pickleball Demo Tour team for recruitment purposes. *</span>
                  </label>
                  <FieldError errors={state.fieldErrors} name="consent" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? <Loader2 size={18} className="animate-spin" /> : <Upload size={17} />}
                {pending ? "Submitting…" : "Submit application"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
