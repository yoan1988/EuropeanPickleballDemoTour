"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Loader2, Search, Send, X } from "lucide-react";
import { submitTester } from "@/actions/testers";
import { formatEventDate } from "@/lib/format";
import { RATING_CRITERIA } from "@/lib/paddles";
import type { Brand, TesterFormState } from "@/lib/types";
import type { OngoingTesterEvent, TesterCatalogModel } from "@/lib/tester-catalog";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import RegionSelect from "@/components/RegionSelect";

const initialState: TesterFormState = { status: "idle" };

type RatingValues = Record<(typeof RATING_CRITERIA)[number]["key"], string>;
const EMPTY_RATING: RatingValues = {
  power: "",
  pop: "",
  control: "",
  spin: "",
  forgiveness: "",
};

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
  models,
  events = [],
  defaultBrandId,
}: {
  brands: Brand[];
  models: TesterCatalogModel[];
  events?: OngoingTesterEvent[];
  defaultBrandId?: string | null;
}) {
  const { locale, languages, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const [state, formAction, pending] = useActionState(submitTester, initialState);
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>(
    defaultBrandId ? [defaultBrandId] : [],
  );
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, RatingValues>>({});
  const [eventQuery, setEventQuery] = useState("");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventOpen, setEventOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const startedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startedRef.current) startedRef.current.value = String(Date.now());
  }, []);

  const modelsByBrand = useMemo(() => {
    const map = new Map<string, TesterCatalogModel[]>();
    for (const model of models) {
      const list = map.get(model.brand_id) ?? [];
      list.push(model);
      map.set(model.brand_id, list);
    }
    return map;
  }, [models]);

  const suggestions = useMemo(() => {
    const term = eventQuery.trim().toLowerCase();
    if (!term) return events;
    return events.filter((event) => {
      const haystack = [
        event.title,
        event.city,
        event.country,
        event.start_date,
        formatEventDate(event.start_date, event.end_date, intlLocale),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [eventQuery, events, intlLocale]);

  const selectEvent = (event: OngoingTesterEvent) => {
    setSelectedEventId(event.id);
    setEventQuery(
      `${event.title} — ${formatEventDate(event.start_date, event.end_date, intlLocale)} — ${event.city}, ${event.country}`,
    );
    setEventOpen(false);
    setLocalErrors((current) => {
      const next = { ...current };
      delete next.event_id;
      return next;
    });
  };

  const toggleBrand = (brandId: string, checked: boolean) => {
    if (checked) {
      setSelectedBrandIds((current) => Array.from(new Set([...current, brandId])));
    } else {
      setSelectedBrandIds((current) => current.filter((id) => id !== brandId));
      const brandModelIds = new Set((modelsByBrand.get(brandId) ?? []).map((model) => model.demo_paddle_id));
      setSelectedModelIds((current) => current.filter((id) => !brandModelIds.has(id)));
      setRatings((current) => {
        const next = { ...current };
        for (const id of brandModelIds) delete next[id];
        return next;
      });
    }
  };

  const toggleModel = (modelId: string, checked: boolean) => {
    setSelectedModelIds((current) =>
      checked
        ? Array.from(new Set([...current, modelId]))
        : current.filter((id) => id !== modelId),
    );
    if (!checked) {
      setRatings((current) => {
        const next = { ...current };
        delete next[modelId];
        return next;
      });
    }
    setLocalErrors((current) => {
      const next = { ...current };
      delete next.model_ids;
      return next;
    });
  };

  const errors = { ...state.fieldErrors, ...localErrors };
  const selectedModels = models.filter((model) =>
    selectedModelIds.includes(model.demo_paddle_id),
  );
  const updateRating = (modelId: string, criterion: keyof RatingValues, value: string) => {
    setRatings((current) => ({
      ...current,
      [modelId]: { ...(current[modelId] ?? EMPTY_RATING), [criterion]: value },
    }));
    setLocalErrors((current) => {
      const key = `rating_${modelId}`;
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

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

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const next: Record<string, string> = {};
        if (!selectedEventId) next.event_id = t("tester.eventRequired");
        if (selectedModelIds.length === 0) next.model_ids = t("tester.modelRequired");
        for (const modelId of selectedModelIds) {
          const values = ratings[modelId] ?? EMPTY_RATING;
          const filled = RATING_CRITERIA.filter((criterion) => values[criterion.key] !== "").length;
          if (filled > 0 && filled < RATING_CRITERIA.length) {
            next[`rating_${modelId}`] = t("tester.ratingIncomplete");
          }
        }
        setLocalErrors(next);
        if (Object.keys(next).length > 0) event.preventDefault();
      }}
      className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      <input type="hidden" name="_locale" value={locale} />
      <input type="hidden" name="event_id" value={selectedEventId ?? ""} />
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
        <label className="field-label" htmlFor="tester-event-search">
          {t("tester.eventLabel")}
        </label>
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="tester-event-search"
            type="text"
            role="combobox"
            aria-expanded={eventOpen}
            aria-controls="tester-event-suggestions"
            aria-autocomplete="list"
            autoComplete="off"
            value={eventQuery}
            onChange={(event) => {
              setEventQuery(event.target.value);
              setSelectedEventId(null);
              setEventOpen(true);
              setActiveSuggestion(0);
            }}
            onFocus={() => setEventOpen(true)}
            onBlur={() => window.setTimeout(() => setEventOpen(false), 120)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setEventOpen(true);
                setActiveSuggestion((index) => Math.min(index + 1, Math.max(suggestions.length - 1, 0)));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveSuggestion((index) => Math.max(index - 1, 0));
              } else if (event.key === "Enter" && eventOpen && suggestions[activeSuggestion]) {
                event.preventDefault();
                selectEvent(suggestions[activeSuggestion]);
              } else if (event.key === "Escape") {
                setEventOpen(false);
              }
            }}
            placeholder={t("tester.eventSearchPlaceholder")}
            className="field-input pl-9 pr-9"
          />
          {eventQuery && (
            <button
              type="button"
              onClick={() => {
                setEventQuery("");
                setSelectedEventId(null);
                setEventOpen(true);
              }}
              className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-ice"
              aria-label={t("common.close")}
            >
              <X size={14} />
            </button>
          )}
          {eventOpen && (
            <div
              id="tester-event-suggestions"
              role="listbox"
              className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-soft"
            >
              {suggestions.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-muted">
                  {t("tester.eventSearchNoResults")}
                </p>
              ) : (
                suggestions.map((event, index) => (
                  <button
                    key={event.id}
                    type="button"
                    role="option"
                    aria-selected={selectedEventId === event.id}
                    onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
                    onClick={() => selectEvent(event)}
                    className={`block w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      index === activeSuggestion ? "bg-brand/10" : "hover:bg-ice"
                    }`}
                  >
                    <span className="block text-sm font-700 text-navy">{event.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {formatEventDate(event.start_date, event.end_date, intlLocale)} · {event.city}, {event.country}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        <FieldError errors={errors} name="event_id" />
      </div>

      <div className="mt-5">
        <span className="field-label">{t("tester.brandsTested")}</span>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((brand) => {
            const checked = selectedBrandIds.includes(brand.id);
            const brandModels = modelsByBrand.get(brand.id) ?? [];
            return (
              <div
                key={brand.id}
                className={`rounded-xl border transition-colors ${
                  checked ? "border-brand/50 bg-brand/5" : "border-line bg-white"
                }`}
              >
                <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-sm font-600 text-navy">
                  <input
                    type="checkbox"
                    name="brand_ids"
                    value={brand.id}
                    checked={checked}
                    onChange={(event) => toggleBrand(brand.id, event.target.checked)}
                    className="h-4 w-4 shrink-0 accent-[#52b1e8]"
                  />
                  {brand.logo_url ? (
                    <Image
                      src={brand.logo_url}
                      alt={brand.name}
                      width={88}
                      height={36}
                      className="h-7 w-auto max-w-[88px] shrink-0 object-contain"
                    />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-ink text-xs font-800 uppercase text-white">
                      {brand.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="min-w-0 truncate">{brand.name}</span>
                </label>
                {checked && (
                  <div className="border-t border-line p-2.5">
                    {brandModels.length === 0 ? (
                      <p className="px-1 py-1 text-xs text-muted">{t("tester.noModelsAvailable")}</p>
                    ) : (
                      <div className="space-y-2">
                        {brandModels.map((model) => {
                          const modelChecked = selectedModelIds.includes(model.demo_paddle_id);
                          return (
                            <label
                              key={model.demo_paddle_id}
                              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 transition-colors ${
                                modelChecked ? "border-brand bg-white" : "border-line bg-white/70 hover:bg-white"
                              }`}
                            >
                              <input
                                type="checkbox"
                                name="model_ids"
                                value={model.demo_paddle_id}
                                checked={modelChecked}
                                onChange={(event) => toggleModel(model.demo_paddle_id, event.target.checked)}
                                className="h-4 w-4 shrink-0 accent-[#52b1e8]"
                              />
                              <Image
                                src={model.image_url || "/images/pickleball-event-placeholder.svg"}
                                alt={model.name}
                                width={56}
                                height={44}
                                className="h-10 w-14 shrink-0 rounded-md object-contain"
                              />
                              <span className="min-w-0 text-xs font-600 leading-snug text-navy">
                                {model.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <FieldError errors={errors} name="brand_ids" />
        <FieldError errors={errors} name="model_ids" />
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

      {selectedModelIds.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-700 text-navy">{t("tester.modelsTested")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedModels.map((model) => (
              <span
                key={model.demo_paddle_id}
                className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-2.5 py-1 text-xs font-600 text-navy"
              >
                <Image
                  src={model.image_url || "/images/pickleball-event-placeholder.svg"}
                  alt=""
                  width={32}
                  height={24}
                  className="h-5 w-8 rounded object-contain"
                />
                {model.name}
              </span>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-line bg-ice/40 p-4">
            <p className="font-display text-sm font-800 uppercase text-navy">
              {t("tester.ratingsTitle")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t("tester.ratingsHelp")}
            </p>
            <div className="mt-4 space-y-4">
              {selectedModels.map((model) => {
                const values = ratings[model.demo_paddle_id] ?? EMPTY_RATING;
                return (
                  <div key={model.demo_paddle_id} className="rounded-xl border border-line bg-white p-3.5">
                    <div className="flex items-center gap-2.5">
                      <Image
                        src={model.image_url || "/images/pickleball-event-placeholder.svg"}
                        alt=""
                        width={56}
                        height={44}
                        className="h-10 w-14 shrink-0 rounded-md object-contain"
                      />
                      <p className="text-sm font-700 text-navy">{model.name}</p>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      {RATING_CRITERIA.map((criterion) => (
                        <label key={criterion.key} className="block">
                          <span className="block text-xs font-700 text-navy">
                            {t(criterion.labelKey)}
                          </span>
                          <span className="mt-0.5 block min-h-[2.25rem] text-[0.65rem] leading-snug text-muted">
                            {t(criterion.descriptionKey)}
                          </span>
                          <select
                            name={`rating_${model.demo_paddle_id}_${criterion.key}`}
                            value={values[criterion.key]}
                            onChange={(event) =>
                              updateRating(model.demo_paddle_id, criterion.key, event.target.value)
                            }
                            className="field-input mt-1.5 h-10 w-full px-2 text-sm"
                            aria-label={`${t(criterion.labelKey)} — ${model.name}`}
                          >
                            <option value="">—</option>
                            {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
                              <option key={score} value={String(score)}>
                                {score}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                    <FieldError errors={errors} name={`rating_${model.demo_paddle_id}`} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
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
