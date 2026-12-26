"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import Image from "next/image";
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Send,
  Upload,
  X,
} from "lucide-react";
import { submitJobApplication, type CareerFormState } from "@/actions/hiring";
import {
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_LABELS,
  jobOfferLocationLabel,
  type JobOffer,
} from "@/lib/hiring";

const initialState: CareerFormState = {};
const CAREER_CARD_IMAGE = "/images/pickleball-paddle-testing-demo.webp";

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
  const [activeOfferId, setActiveOfferId] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [playsPickleball, setPlaysPickleball] = useState<"" | "yes" | "no">("");
  const [dupr, setDupr] = useState("");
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

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {offers.map((offer) => {
        const isActive = offer.id === activeOfferId;
        const deadline = offer.expires_at ? formatDeadline(offer.expires_at) : "";
        const imageSrc = offer.image_url || CAREER_CARD_IMAGE;
        const locationLabel = jobOfferLocationLabel(offer);

        if (!isActive) {
          return (
            <article key={offer.id} className="overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40">
              <button
                type="button"
                onClick={() => {
                  setActiveOfferId(offer.id);
                  setApplyOpen(false);
                }}
                className="flex w-full flex-col text-left"
                aria-label={`View details for ${offer.title}`}
              >
                <span className="relative block aspect-[16/10] w-full overflow-hidden bg-white">
                  <Image
                    src={imageSrc}
                    alt={offer.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </span>
                <span className="flex w-full items-center justify-between gap-3 p-5">
                  <span className="min-w-0">
                    <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                      {EMPLOYMENT_TYPE_LABELS[offer.employment_type]} · {WORK_MODE_LABELS[offer.work_mode]}
                    </span>
                    <span className="mt-1 block font-display text-2xl font-800 uppercase leading-tight text-navy">
                      {offer.title}
                    </span>
                    <span className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
                      <MapPin size={14} className="shrink-0 text-brand" />
                      {locationLabel}
                    </span>
                    {deadline && (
                      <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                        <CalendarDays size={14} />
                        Apply by {deadline}
                      </span>
                    )}
                    {offer.short_description && (
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">
                        {offer.short_description}
                      </span>
                    )}
                    {offer.compensation && (
                      <span className="mt-1 block text-xs font-600 text-brand">
                        {offer.compensation}
                      </span>
                    )}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                    <Plus size={17} />
                  </span>
                </span>
              </button>
            </article>
          );
        }

        return (
          <article
            key={offer.id}
            id="career-detail-panel"
            className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:col-span-2 lg:col-span-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-navy px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-white">
                    {EMPLOYMENT_TYPE_LABELS[offer.employment_type]}
                  </span>
                  <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-navy">
                    {WORK_MODE_LABELS[offer.work_mode]}
                  </span>
                  {deadline && (
                    <span className="flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.1em] text-navy">
                      <CalendarDays size={15} />
                      Apply by {deadline}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy sm:text-3xl">
                  {offer.title}
                </h3>
                {offer.short_description && (
                  <p className="mt-1 text-sm font-600 text-muted">{offer.short_description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveOfferId(null);
                  setApplyOpen(false);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
              >
                <X size={15} />
                Close
              </button>
            </div>

            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
                  <Image
                    src={imageSrc}
                    alt={offer.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-col lg:col-span-5">
                <div className="space-y-2">
                  <Lines text={offer.description} />
                </div>
                <div className="mt-4 space-y-2 text-sm text-muted">
                  <p className="flex items-center gap-2">
                    <MapPin size={15} className="shrink-0 text-brand" />
                    <span className="font-600 text-navy">{locationLabel}</span>
                  </p>
                  {offer.compensation && (
                    <p className="font-600 text-navy">{offer.compensation}</p>
                  )}
                </div>

                {offer.responsibilities && (
                  <div className="mt-4 border-t border-line pt-4">
                    <h4 className="font-display text-sm font-800 uppercase tracking-[0.08em] text-navy">Responsibilities</h4>
                    <div className="mt-2 space-y-1">
                      <Lines text={offer.responsibilities} />
                    </div>
                  </div>
                )}
                {offer.requirements && (
                  <div className="mt-4 border-t border-line pt-4">
                    <h4 className="font-display text-sm font-800 uppercase tracking-[0.08em] text-navy">Requirements</h4>
                    <div className="mt-2 space-y-1">
                      <Lines text={offer.requirements} />
                    </div>
                  </div>
                )}

                <div className="mt-5 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setApplyOpen(true);
                      window.setTimeout(() => document.getElementById("career-apply")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
                    }}
                    aria-expanded={applyOpen}
                    aria-controls="career-apply-panel"
                    className="btn btn-primary btn-sm"
                  >
                    <Send size={15} /> Apply for this role
                  </button>
                </div>
              </div>
            </div>

            {applyOpen && (
              <div id="career-apply" className="scroll-mt-28 border-t border-line p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-line bg-ice px-5 py-3">
                  <p className="font-display text-lg font-800 uppercase text-navy">
                    Apply — {offer.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => setApplyOpen(false)}
                    aria-expanded={applyOpen}
                    aria-controls="career-apply-panel"
                    className="inline-flex items-center gap-1.5 text-sm font-600 text-brand transition-colors hover:text-brand-dark"
                  >
                    Close
                    <Minus size={15} />
                  </button>
                </div>
                <div id="career-apply-panel" className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
                  {state.success ? (
                    <div className="flex flex-col items-center py-8 text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <CheckCircle2 size={28} />
                      </span>
                      <h2 className="mt-4 font-display text-3xl font-800 uppercase text-navy">Application received</h2>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{state.message}</p>
                    </div>
                  ) : (
                    <form action={formAction} className="space-y-5">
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
                            value={offer.id}
                            onChange={(event) => setActiveOfferId(event.target.value)}
                            className="field-input"
                          >
                            {offers.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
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
                          <label className="field-label" htmlFor="career-phone">WhatsApp number:</label>
                          <input id="career-phone" name="phone" type="tel" autoComplete="tel" className="field-input" placeholder="e.g. +33 6 12 34 56 78" />
                          <FieldError errors={state.fieldErrors} name="phone" />
                        </div>
                        <div>
                          <label className="field-label" htmlFor="career-country">Country *</label>
                          <input id="career-country" name="country" type="text" required autoComplete="country-name" className="field-input" placeholder="e.g. France" />
                          <FieldError errors={state.fieldErrors} name="country" />
                        </div>
                        <div>
                          <label className="field-label" htmlFor="career-city">City *</label>
                          <input id="career-city" name="city" type="text" required autoComplete="address-level2" className="field-input" placeholder="e.g. Paris" />
                          <FieldError errors={state.fieldErrors} name="city" />
                        </div>
                        <div>
                          <label className="field-label" htmlFor="career-instagram">Instagram account (optional)</label>
                          <input id="career-instagram" name="instagram_account" type="text" maxLength={100} className="field-input" placeholder="@username" />
                          <FieldError errors={state.fieldErrors} name="instagram_account" />
                        </div>
                        <div>
                          <label className="field-label" htmlFor="career-tiktok">TikTok account (optional)</label>
                          <input id="career-tiktok" name="tiktok_account" type="text" maxLength={100} className="field-input" placeholder="@username" />
                          <FieldError errors={state.fieldErrors} name="tiktok_account" />
                        </div>
                        <div className="sm:col-span-2">
                          <fieldset>
                            <legend className="field-label">Do you play pickleball? *</legend>
                            <div className="mt-2 flex flex-wrap gap-6">
                              <label className="flex cursor-pointer items-center gap-2 text-sm font-600 text-navy">
                                <input
                                  type="radio"
                                  name="plays_pickleball"
                                  value="yes"
                                  required
                                  checked={playsPickleball === "yes"}
                                  onChange={() => setPlaysPickleball("yes")}
                                  className="h-4 w-4 accent-[#285fbf]"
                                />
                                Yes
                              </label>
                              <label className="flex cursor-pointer items-center gap-2 text-sm font-600 text-navy">
                                <input
                                  type="radio"
                                  name="plays_pickleball"
                                  value="no"
                                  checked={playsPickleball === "no"}
                                  onChange={() => {
                                    setPlaysPickleball("no");
                                    setDupr("");
                                  }}
                                  className="h-4 w-4 accent-[#285fbf]"
                                />
                                No
                              </label>
                            </div>
                          </fieldset>
                          <FieldError errors={state.fieldErrors} name="plays_pickleball" />
                        </div>
                        <div>
                          <label className="field-label" htmlFor="career-dupr">What is your DUPR in doubles or singles? {playsPickleball === "yes" ? "*" : ""}</label>
                          <input
                            id="career-dupr"
                            name="dupr_rating"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="10"
                            step="0.01"
                            value={dupr}
                            onChange={(event) => setDupr(event.target.value)}
                            disabled={playsPickleball !== "yes"}
                            required={playsPickleball === "yes"}
                            className="field-input disabled:cursor-not-allowed disabled:bg-ice"
                            placeholder={playsPickleball === "no" ? "Not applicable" : playsPickleball === "yes" ? "e.g. 3.75" : "Select Yes or No first"}
                          />
                          <p className="mt-1 text-xs text-muted">
                            {playsPickleball === "no"
                              ? "Disabled because you do not play pickleball."
                              : "Enter a number from 0 to 10 (for example 3.75)."}
                          </p>
                          <FieldError errors={state.fieldErrors} name="dupr_rating" />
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
                  )}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
