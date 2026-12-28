"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import {
  submitBrandEnquiry,
  submitClubEnquiry,
  submitPlayerEnquiry,
} from "@/actions/enquiries";
import type { EnquiryFormState, EnquiryType } from "@/lib/types";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import RegionSelect from "@/components/RegionSelect";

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

type PublicEnquiryType = Exclude<EnquiryType, "other">;

export default function EnquiryForm({ type }: { type: PublicEnquiryType }) {
  const { locale, t } = useI18n();
  const [state, formAction, pending] = useActionState(
    actions[type],
    initialState,
  );
  const [participants, setParticipants] = useState(10);
  const startedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startedRef.current) {
      startedRef.current.value = String(Date.now());
    }
  }, []);

  if (state.status === "success") {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckCircle2 size={28} />
        </span>
        <h3 className="mt-5 font-display text-3xl font-800 uppercase text-navy">
          {t("contact.messageReceived")}
        </h3>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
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
      className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      <input type="hidden" name="_locale" value={locale} />
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`hp-${type}`}>{t("enquiry.honeypot")}</label>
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
            {t("enquiry.contactName")}
          </label>
          <input
            id={`${type}-name`}
            name="contact_name"
            type="text"
            required
            autoComplete="name"
            className="field-input"
            placeholder={t("enquiry.namePlaceholder")}
          />
          <FieldError errors={errors} name="contact_name" />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-organization`}>
            {isBrand
              ? t("enquiry.organizationBrand")
              : isClub
                ? t("enquiry.organizationClub")
                : t("enquiry.organizationPlayer")}
          </label>
          <input
            id={`${type}-organization`}
            name="organization"
            type="text"
            required={isBrand || isClub}
            className="field-input"
            placeholder={
              isBrand
                ? t("enquiry.orgBrandPlaceholder")
                : isClub
                  ? t("enquiry.orgClubPlaceholder")
                  : t("enquiry.orgPlayerPlaceholder")
            }
          />
          <FieldError errors={errors} name="organization" />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-email`}>
            {t("enquiry.email")}
          </label>
          <input
            id={`${type}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            className="field-input"
            placeholder={t("enquiry.emailPlaceholder")}
          />
          <FieldError errors={errors} name="email" />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-phone`}>
            {t("enquiry.phone")}
          </label>
          <input
            id={`${type}-phone`}
            name="phone"
            type="tel"
            maxLength={50}
            className="field-input"
            placeholder={t("enquiry.phonePlaceholder")}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-whatsapp`}>
            {t("enquiry.whatsapp")}
          </label>
          <input
            id={`${type}-whatsapp`}
            name="whatsapp"
            type="tel"
            maxLength={50}
            className="field-input"
            placeholder={t("enquiry.whatsappPlaceholder")}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-wechat`}>
            {t("enquiry.wechat")}
          </label>
          <input
            id={`${type}-wechat`}
            name="wechat"
            type="text"
            maxLength={100}
            className="field-input"
            placeholder={t("enquiry.wechatPlaceholder")}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`${type}-zalo`}>
            {t("enquiry.zalo")}
          </label>
          <input
            id={`${type}-zalo`}
            name="zalo"
            type="text"
            maxLength={100}
            className="field-input"
            placeholder={t("enquiry.zaloPlaceholder")}
          />
        </div>

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-website">
              {t("enquiry.websiteRequired")}
            </label>
            <input
              id="brand-website"
              name="website"
              type="url"
              required
              className="field-input"
              placeholder={t("enquiry.websitePlaceholder")}
            />
            <FieldError errors={errors} name="website" />
          </div>
        )}

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-country">
              {t("enquiry.countryRequired")}
            </label>
            <input
              id="brand-country"
              name="country"
              type="text"
              required
              className="field-input"
              placeholder={t("enquiry.countryPlaceholder")}
            />
            <FieldError errors={errors} name="country" />
          </div>
        )}

        {isBrand && (
          <RegionSelect id="brand-region" label={t("enquiry.regionOptional")} />
        )}

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-instagram">
              {t("enquiry.instagram")}
            </label>
            <input
              id="brand-instagram"
              name="instagram"
              type="text"
              className="field-input"
              placeholder={t("enquiry.instagramPlaceholder")}
            />
            <FieldError errors={errors} name="instagram" />
          </div>
        )}

        {isBrand && (
          <div>
            <label className="field-label" htmlFor="brand-tiktok">
              {t("enquiry.tiktok")}
            </label>
            <input
              id="brand-tiktok"
              name="tiktok"
              type="text"
              className="field-input"
              placeholder={t("enquiry.tiktokPlaceholder")}
            />
            <FieldError errors={errors} name="tiktok" />
          </div>
        )}

        {isClub && (
          <>
            <div>
              <label className="field-label" htmlFor="club-city">
                {t("enquiry.city")}
              </label>
              <input
                id="club-city"
                name="city"
                type="text"
                required
                className="field-input"
                placeholder={t("enquiry.cityPlaceholder")}
              />
              <FieldError errors={errors} name="city" />
            </div>
            <div>
              <label className="field-label" htmlFor="club-country">
                {t("enquiry.countryRequired")}
              </label>
              <input
                id="club-country"
                name="country"
                type="text"
                required
                className="field-input"
                placeholder={t("enquiry.countryPlaceholder")}
              />
              <FieldError errors={errors} name="country" />
            </div>
            <RegionSelect id="club-region" label={t("enquiry.regionOptional")} />
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="club-participants">
                {t("enquiry.participantsLabel")}
              </label>
              <div className="flex items-center gap-4">
                <input
                  id="club-participants"
                  name="estimated_participants"
                  type="range"
                  min={10}
                  max={100}
                  step={10}
                  value={participants}
                  onChange={(event) => setParticipants(Number(event.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#52b1e8]"
                  required
                />
                <span className="flex h-10 min-w-[4rem] shrink-0 items-center justify-center rounded-lg bg-brand px-3 font-display text-lg font-800 text-white">
                  {participants >= 100 ? t("enquiry.participants100Plus") : participants}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {t("enquiry.participantsHint")}
              </p>
              <FieldError errors={errors} name="estimated_participants" />
            </div>
            <div>
              <label className="field-label" htmlFor="club-website">
                {t("enquiry.websiteOptional")}
              </label>
              <input
                id="club-website"
                name="website"
                type="text"
                className="field-input"
                placeholder={t("enquiry.clubWebsitePlaceholder")}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="club-dates">
                {t("enquiry.preferredDates")}
              </label>
              <input
                id="club-dates"
                name="preferred_dates"
                type="text"
                className="field-input"
                placeholder={t("enquiry.preferredDatesPlaceholder")}
              />
            </div>
          </>
        )}

        {!isBrand && !isClub && (
          <div>
            <label className="field-label" htmlFor="player-country">
              {t("enquiry.countryOptional")}
            </label>
            <input
              id="player-country"
              name="country"
              type="text"
              className="field-input"
              placeholder={t("enquiry.countryPlaceholder")}
            />
          </div>
        )}
        {!isBrand && !isClub && (
          <RegionSelect id="player-region" label={t("enquiry.regionOptional")} />
        )}
      </div>

      {isBrand && (
        <p className="mt-5 rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 text-sm leading-relaxed text-navy">
          {t("enquiry.brandRegionNote")}
        </p>
      )}

      <div className="mt-5">
        <label className="field-label" htmlFor={`${type}-message`}>
          {t("enquiry.message")}
        </label>
        <textarea
          id={`${type}-message`}
          name="message"
          required
          className="field-input"
          placeholder={
            isBrand
              ? t("enquiry.messageBrandPlaceholder")
              : isClub
                ? t("enquiry.messageClubPlaceholder")
                : t("enquiry.messagePlayerPlaceholder")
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
          className="mt-1 h-4 w-4 shrink-0 accent-[#52b1e8]"
        />
        <span>
          {t("enquiry.consent")}{" "}
          <Link href={localePath(locale, "/privacy")} className="font-600 text-brand-ink underline underline-offset-2">
            {t("enquiry.privacy")}
          </Link>{" "}
          {t("enquiry.consentAnd")}{" "}
          <Link href={localePath(locale, "/cookies")} className="font-600 text-brand-ink underline underline-offset-2">
            {t("enquiry.cookies")}
          </Link>
          . *
        </span>
      </label>
      <FieldError errors={errors} name="consent" />
      <p className="mt-2 text-xs leading-relaxed text-muted">{t("forms.ageNotice")}</p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
          {isBrand
            ? t("enquiry.submitBrand")
            : isClub
              ? t("enquiry.submitClub")
              : t("enquiry.submitPlayer")}
        </button>
      </div>
    </form>
  );
}
