"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitTester } from "@/actions/testers";
import { formatEventDate } from "@/lib/format";
import type { Brand, TesterEventOption, TesterFormState } from "@/lib/types";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import RegionSelect from "@/components/RegionSelect";

const initialState: TesterFormState = { status: "idle" };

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

export default function TesterForm({
  brands,
  events = [],
  defaultBrandId,
}: {
  brands: Brand[];
  events?: TesterEventOption[];
  defaultBrandId?: string | null;
}) {
  const { locale, languages, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const [state, formAction, pending] = useActionState(
    submitTester,
    initialState,
  );
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>(
    defaultBrandId ? [defaultBrandId] : [],
  );
  const startedRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckCircle2 size={24} />
        </span>
        <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
          {t("tester.savedTitle")}
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          {state.message}
        </p>
      </div>
    );
  }

  const errors = state.fieldErrors;
  return (
    <form
      action={formAction}
      noValidate
      className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      <input type="hidden" name="_locale" value={locale} />
      <div className="hidden" aria-hidden="true">
        <label htmlFor="tester-website-hp">{t("tester.honeypot")}</label>
        <input
          id="tester-website-hp"
          name="website_hp"
          type="text"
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

      <div>
        <span className="field-label">{t("tester.brandsTested")}</span>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((brand) => (
            <label
              key={brand.id}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm font-500 text-navy transition-colors hover:bg-ice"
            >
              <input
                type="checkbox"
                name="brand_ids"
                value={brand.id}
                checked={selectedBrandIds.includes(brand.id)}
                onChange={(event) =>
                  setSelectedBrandIds((current) =>
                    event.target.checked
                      ? Array.from(new Set([...current, brand.id]))
                      : current.filter((id) => id !== brand.id),
                  )
                }
                className="h-4 w-4 accent-[#52b1e8]"
              />
              {brand.name}
            </label>
          ))}
        </div>
        <FieldError errors={errors} name="brand_ids" />
      </div>

      <div className="mt-5">
        <label className="field-label" htmlFor="tester-event">
          {t("tester.eventOptional")}
        </label>
        <select
          id="tester-event"
          name="event_id"
          defaultValue=""
          className="field-input"
        >
          <option value="">{t("tester.notSpecified")}</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title} - {formatEventDate(event.start_date, null, intlLocale)} -{" "}
              {event.city}, {event.country}
            </option>
          ))}
        </select>
        <FieldError errors={errors} name="event_id" />
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="tester-full-name">
            {t("tester.fullName")}
          </label>
          <input
            id="tester-full-name"
            name="full_name"
            type="text"
            required
            autoComplete="name"
            className="field-input"
            placeholder={t("tester.namePlaceholder")}
          />
          <FieldError errors={errors} name="full_name" />
        </div>
        <div>
          <label className="field-label" htmlFor="tester-email">
            {t("tester.email")}
          </label>
          <input
            id="tester-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="field-input"
            placeholder={t("tester.emailPlaceholder")}
          />
          <FieldError errors={errors} name="email" />
        </div>
        <div>
          <label className="field-label" htmlFor="tester-phone">
            {t("tester.phone")}
          </label>
          <input
            id="tester-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="field-input"
            placeholder={t("tester.phonePlaceholder")}
          />
          <FieldError errors={errors} name="phone" />
        </div>
        <div>
          <label className="field-label" htmlFor="tester-country">
            {t("tester.country")}
          </label>
          <input
            id="tester-country"
            name="country"
            type="text"
            required
            autoComplete="country-name"
            className="field-input"
            placeholder={t("tester.countryPlaceholder")}
          />
          <FieldError errors={errors} name="country" />
        </div>
        <RegionSelect id="tester-region" label={t("tester.region")} />
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="tester-city">
            {t("tester.city")}
          </label>
          <input
            id="tester-city"
            name="city"
            type="text"
            required
            autoComplete="address-level2"
            className="field-input"
            placeholder={t("tester.cityPlaceholder")}
          />
          <FieldError errors={errors} name="city" />
        </div>
      </div>

      {selectedBrandIds.length > 0 && (
        <p className="mt-5 text-sm font-600 leading-relaxed text-navy">
          {t("tester.selectedBrands")}{" "}
          {brands
            .filter((brand) => selectedBrandIds.includes(brand.id))
            .map((brand) => brand.name)
            .join(", ")}
        </p>
      )}

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted">
        <input
          type="checkbox"
          name="consent_marketing"
          value="yes"
          required
          className="mt-1 h-4 w-4 shrink-0 accent-[#52b1e8]"
        />
        <span>
          {t("tester.consent")}{" "}
          <Link href={localePath(locale, "/privacy")} className="font-600 text-brand-ink underline underline-offset-2">
            {t("tester.privacy")}
          </Link>{" "}
          {t("enquiry.consentAnd")}{" "}
          <Link href={localePath(locale, "/cookies")} className="font-600 text-brand-ink underline underline-offset-2">
            {t("cookies.title")}
          </Link>
          . *
        </span>
      </label>
      <FieldError errors={errors} name="consent_marketing" />
      <p className="mt-2 text-xs leading-relaxed text-muted">{t("forms.ageNotice")}</p>

      <button type="submit" className="btn btn-primary mt-6" disabled={pending}>
        {pending ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Send size={17} />
        )}
        {pending ? t("tester.saving") : t("tester.submit")}
      </button>
    </form>
  );
}
