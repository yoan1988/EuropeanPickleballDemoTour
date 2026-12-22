"use client";

import { useEffect, useRef } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import {
  submitBrandEnquiry,
  submitClubEnquiry,
  submitPlayerEnquiry,
} from "@/actions/enquiries";
import type { EnquiryFormState, EnquiryType } from "@/lib/types";

const initialState: EnquiryFormState = { status: "idle" };

const actions = {
  brand: submitBrandEnquiry,
  club: submitClubEnquiry,
  player: submitPlayerEnquiry,
} as const;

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

export default function EnquiryForm({ type }: { type: EnquiryType }) {
  const [state, formAction, pending] = useActionState(
    actions[type],
    initialState,
  );
  const startedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startedRef.current) {
      startedRef.current.value = String(Date.now());
    }
  }, []);

  if (state.status === "success") {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-emerald-200 bg-emerald-50/70 px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckCircle2 size={28} />
        </span>
        <h3 className="mt-5 font-display text-3xl font-800 uppercase text-navy">
          Message received
        </h3>
        <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-muted">
          {state.message}
        </p>
      </div>
    );
  }

  const errors = state.fieldErrors;
  const isBrand = type === "brand";
  const isClub = type === "club";

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-8"
    >
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`hp-${type}`}>Company website</label>
        <input
          id={`hp-${type}`}
          type="text"
          name="website_hp"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <input ref={startedRef} type="hidden" name="form_started_at" />

      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.message}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${type}-name`}>
            Contact name *
          </label>
          <input
            id={`${type}-name`}
            name="contact_name"
            type="text"
            required
            autoComplete="name"
            className="field-input"
            placeholder="Your full name"
          />
          <FieldError errors={errors} name="contact_name" />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-organization`}>
            {isBrand
              ? "Brand name *"
              : isClub
                ? "Club or organization name *"
                : "Club / organization (optional)"}
          </label>
          <input
            id={`${type}-organization`}
            name="organization"
            type="text"
            required={isBrand || isClub}
            className="field-input"
            placeholder={
              isBrand ? "Your paddle brand" : isClub ? "Your club or event" : "Optional"
            }
          />
          <FieldError errors={errors} name="organization" />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-email`}>
            Email address *
          </label>
          <input
            id={`${type}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            className="field-input"
            placeholder="you@example.com"
          />
          <FieldError errors={errors} name="email" />
        </div>

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-website">
              Website *
            </label>
            <input
              id="brand-website"
              name="website"
              type="url"
              required
              className="field-input"
              placeholder="https://yourbrand.com"
            />
            <FieldError errors={errors} name="website" />
          </div>
        )}

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-country">
              Country *
            </label>
            <input
              id="brand-country"
              name="country"
              type="text"
              required
              className="field-input"
              placeholder="Country"
            />
            <FieldError errors={errors} name="country" />
          </div>
        )}

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-instagram">
              Instagram profile *
            </label>
            <input
              id="brand-instagram"
              name="instagram"
              type="text"
              required
              className="field-input"
              placeholder="@yourbrand or profile URL"
            />
            <FieldError errors={errors} name="instagram" />
          </div>
        )}

        {isClub && (
          <>
            <div>
              <label className="field-label" htmlFor="club-city">
                City *
              </label>
              <input
                id="club-city"
                name="city"
                type="text"
                required
                className="field-input"
                placeholder="City"
              />
              <FieldError errors={errors} name="city" />
            </div>
            <div>
              <label className="field-label" htmlFor="club-country">
                Country *
              </label>
              <input
                id="club-country"
                name="country"
                type="text"
                required
                className="field-input"
                placeholder="Country"
              />
              <FieldError errors={errors} name="country" />
            </div>
            <div>
              <label className="field-label" htmlFor="club-website">
                Website or Instagram (optional)
              </label>
              <input
                id="club-website"
                name="website"
                type="text"
                className="field-input"
                placeholder="https://… or @yourclub"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="club-dates">
                Preferred dates (optional)
              </label>
              <input
                id="club-dates"
                name="preferred_dates"
                type="text"
                className="field-input"
                placeholder="e.g. May 2027 or event dates"
              />
            </div>
          </>
        )}

        {!isBrand && !isClub && (
          <div>
            <label className="field-label" htmlFor="player-country">
              Country (optional)
            </label>
            <input
              id="player-country"
              name="country"
              type="text"
              className="field-input"
              placeholder="Country"
            />
          </div>
        )}
      </div>

      <div className="mt-5">
        <label className="field-label" htmlFor={`${type}-message`}>
          Message *
        </label>
        <textarea
          id={`${type}-message`}
          name="message"
          required
          className="field-input"
          placeholder={
            isBrand
              ? "Tell us about your paddles and what you'd like to showcase."
              : isClub
                ? "Tell us about your club, tournament or venue."
                : "How can we help?"
          }
        />
        <FieldError errors={errors} name="message" />
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted">
        <input
          type="checkbox"
          name="consent"
          value="yes"
          required
          className="mt-1 h-4 w-4 shrink-0 accent-[#0b55e8]"
        />
        <span>
          I agree that my details will be used to respond to my enquiry, in
          accordance with the{" "}
          <Link href="/privacy" className="font-600 text-brand underline underline-offset-2">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/cookies" className="font-600 text-brand underline underline-offset-2">
            Cookie Policy
          </Link>
          . *
        </span>
      </label>
      <FieldError errors={errors} name="consent" />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
          {isBrand
            ? "Get in touch"
            : isClub
              ? "Send enquiry"
              : "Send message"}
        </button>
        <p className="text-xs text-muted">
          We only use your details to reply to this enquiry.
        </p>
      </div>
    </form>
  );
}
