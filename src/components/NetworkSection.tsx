"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, Globe2, MapPin, Search } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import { WORLD_MAP_PATHS, WORLD_MAP_VIEWBOX } from "@/lib/world-map-paths";
import type { PublicNetworkCountry, PublicNetworkData, PublicNetworkManager } from "@/lib/types";

const MAP_VISIBLE_MIN = 1;

function flagEmoji(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function formatUpdated(value: string | null, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  for (const candidate of [locale, "en"]) {
    try {
      return new Intl.DateTimeFormat(candidate, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
    } catch {
      // Try English fallback.
    }
  }
  return null;
}

function ManagerCard({ manager, countryName, countryCode }: { manager: PublicNetworkManager; countryName: string; countryCode: string }) {
  const { t } = useI18n();
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      <div className="relative h-72 w-full bg-ice sm:h-96">
        <Image
          src={manager.photo_url}
          alt={t("network.profilePhotoAlt", {
            name: manager.full_name,
            country: countryName,
          })}
          fill
          sizes="(max-width: 1024px) 100vw, 40vw"
          className="object-cover object-center"
        />
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-600 text-navy shadow-soft">
          {flagEmoji(countryCode)} {countryName}
        </span>
      </div>
      <div className="p-5 sm:p-6">
        <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">
          {countryName} · {t("network.role")}
        </p>
        <h3 className="mt-1 font-display text-3xl font-800 uppercase leading-tight text-navy">
          {manager.full_name}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-navy">{manager.bio}</p>
      </div>
    </article>
  );
}

function CountryRecruitCard({ country }: { country: PublicNetworkCountry }) {
  const { t, locale } = useI18n();
  const recruiting = country.status === "recruiting";
  return (
    <article className="rounded-2xl border border-line bg-white p-6 shadow-soft">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand-ink">
        <MapPin size={22} />
      </span>
      <p className="mt-4 font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">
        {flagEmoji(country.country_code)} {country.country_name}
      </p>
      <h3 className="mt-1 font-display text-2xl font-800 uppercase leading-tight text-navy">
        {recruiting ? t("network.recruitingCountryTitle") : t("network.comingSoonTitle")}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {recruiting
          ? t("network.recruitingCountryText", { country: country.country_name })
          : t("network.comingSoonText", { country: country.country_name })}
      </p>
      <Link href={`${localePath(locale, "/career")}#open-roles`} className="btn btn-primary btn-sm mt-5">
        {t("network.recruitCta")}
        <ArrowRight size={15} />
      </Link>
    </article>
  );
}

export default function NetworkSection({ data }: { data: PublicNetworkData }) {
  const { t, locale } = useI18n();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const mapVisible = data.activeCount >= MAP_VISIBLE_MIN;
  const selectedCountry =
    selectedCode
      ? data.countries.find((country) => country.country_code === selectedCode) ?? null
      : null;
  const selectCountry = (code: string) => {
    setSelectedCode(code);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => {
        profileRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };
  const selectedManager =
    selectedCountry?.status === "active"
      ? data.managers.find((manager) => manager.id === selectedCountry.manager_id) ??
        data.managers.find((manager) => manager.country_code === selectedCountry.country_code) ??
        null
      : null;
  const countriesByCode = new Map(data.countries.map((country) => [country.country_code, country]));
  const soonCountries = data.countries.filter((country) => country.status !== "active");
  const normalizedQuery = query.trim().toLowerCase();
  const filteredCountries = normalizedQuery
    ? data.countries.filter(
        (country) =>
          country.country_name.toLowerCase().includes(normalizedQuery) ||
          country.country_code.toLowerCase().includes(normalizedQuery),
      )
    : data.countries;
  const formattedUpdated = formatUpdated(data.lastUpdated, locale);
  const managersLiveText =
    data.activeCount === 1
      ? t("network.managerLive", { count: data.activeCount })
      : t("network.managersLive", { count: data.activeCount });
  const countriesSoonText =
    data.soonCount === 1
      ? t("network.countrySoon", { count: data.soonCount })
      : t("network.countriesSoon", { count: data.soonCount });
  const countriesCoveredText =
    data.countriesCovered === 1
      ? t("network.countryCovered", { count: data.countriesCovered })
      : t("network.countriesCovered", { count: data.countriesCovered });

  return (
    <section id="network" className="section scroll-mt-24 bg-white">
      <div className="container-page">
        <div className="max-w-3xl">
          <span className="eyebrow">{t("network.eyebrow")}</span>
          <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
            {t("network.title")}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-muted">{t("network.intro")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-600 text-navy">
            <span>{managersLiveText}</span>
            <span aria-hidden="true" className="text-muted">·</span>
            <span>{countriesCoveredText}</span>
            {data.soonCount > 0 && (
              <>
                <span aria-hidden="true" className="text-muted">·</span>
                <span>{countriesSoonText}</span>
              </>
            )}
            <span aria-hidden="true" className="text-muted">·</span>
            <span className="text-muted">
              {formattedUpdated
                ? t("network.updatedPrefix", { date: formattedUpdated })
                : t("network.updatedRegularly")}
            </span>
          </div>
        </div>

        {!mapVisible ? (
          <div className="mt-8 grid gap-6 rounded-2xl border border-brand/20 bg-brand/5 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
                {t("network.recruitingEyebrow")}
              </p>
              <h3 className="mt-2 font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
                {t("network.recruitingTitle")}
              </h3>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                {t("network.recruitingText")}
              </p>
              <Link href={`${localePath(locale, "/career")}#open-roles`} className="btn btn-primary mt-6">
                {t("network.recruitingCta")}
                <ArrowRight size={17} />
              </Link>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <p className="flex items-center gap-2 font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
                  <Globe2 size={16} /> {t("network.recruitingListHeading")}
                </p>
                {soonCountries.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {soonCountries.map((country) => (
                      <Link
                        key={country.country_code}
                        href={`${localePath(locale, "/career")}#open-roles`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ice px-3 py-1.5 text-xs font-600 text-navy transition-colors hover:border-brand hover:text-brand-ink"
                      >
                        {flagEmoji(country.country_code)} {country.country_name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {t("network.recruitingListEmpty")}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
          <div className="mt-8 space-y-2 lg:hidden">
            <label className="field-label" htmlFor="mobile-network-country">
              {t("network.selectCountryLabel")}
            </label>
            <select
              id="mobile-network-country"
              value={selectedCountry?.country_code ?? ""}
              onChange={(event) => {
                if (event.target.value) selectCountry(event.target.value);
              }}
              className="field-input"
            >
              <option value="">{t("network.selectCountryPlaceholder")}</option>
              <optgroup label={t("network.legendActive")}>
                {data.countries
                  .filter((country) => country.status === "active")
                  .map((country) => (
                    <option key={country.country_code} value={country.country_code}>
                      {flagEmoji(country.country_code)} {country.country_name}
                    </option>
                  ))}
              </optgroup>
              {data.countries.some((country) => country.status !== "active") && (
                <optgroup label={t("network.legendSoon")}>
                  {data.countries
                    .filter((country) => country.status !== "active")
                    .map((country) => (
                      <option key={country.country_code} value={country.country_code}>
                        {flagEmoji(country.country_code)} {country.country_name} —{" "}
                        {country.status === "recruiting"
                          ? t("network.recruitingShort")
                          : t("network.comingSoonShort")}
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
            <p className="text-xs leading-relaxed text-muted">{t("network.selectHint")}</p>
          </div>

          <div className="mt-4 grid gap-6 lg:mt-8 lg:grid-cols-12">
            <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
              <div className="rounded-2xl border border-line bg-white p-3 sm:p-4">
                <svg
                  viewBox={WORLD_MAP_VIEWBOX}
                  role="img"
                  aria-label={t("network.mapAria")}
                  className="h-auto w-full"
                >
                  <defs>
                    <pattern
                      id="network-coming-soon-pattern"
                      width="7"
                      height="7"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="7" height="7" fill="#d9e0e9" />
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#9aa8b8" strokeWidth="2" />
                    </pattern>
                  </defs>
                  {Object.entries(WORLD_MAP_PATHS).map(([code, path]) => {
                    const country = countriesByCode.get(code);
                    if (!country) {
                      return (
                        <path
                          key={code}
                          d={path}
                          fillRule="evenodd"
                          className="fill-white stroke-[#d8dfe8] [stroke-width:0.5]"
                        />
                      );
                    }
                    const selected = selectedCountry?.country_code === code;
                    const active = country.status === "active";
                    return (
                      <path
                        key={code}
                        d={path}
                        fillRule="evenodd"
                        role="presentation"
                        onClick={() => selectCountry(code)}
                        className={`cursor-pointer stroke-white transition-colors [stroke-width:0.7] ${
                          active
                            ? selected
                              ? "fill-[#0d2650]"
                              : "fill-[#52b1e8] hover:fill-[#2f8fca]"
                            : selected
                              ? "fill-[#f7d34b] stroke-[#0d2650] [stroke-width:1.2]"
                              : "fill-[url(#network-coming-soon-pattern)] hover:fill-[#b8c2d0]"
                        }`}
                      >
                        <title>
                          {country.country_name} —{" "}
                          {active
                            ? t("network.legendActive")
                            : country.status === "recruiting"
                              ? t("network.recruitingShort")
                              : t("network.legendSoon")}
                        </title>
                      </path>
                    );
                  })}
                </svg>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-[#52b1e8]" />
                    {t("network.legendActive")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded-sm border border-[#9aa8b8]"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(45deg, #d9e0e9 0 2px, #9aa8b8 2px 3px)",
                      }}
                    />
                    {t("network.legendSoon")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-[#d8dfe8] bg-white" />
                    {t("network.legendNeutral")}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-white">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((value) => !value)}
                  aria-expanded={filtersOpen}
                  aria-controls="network-country-filter-panel"
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="flex min-w-0 items-center gap-2 font-display text-xs font-700 uppercase tracking-[0.12em] text-brand-ink">
                    <Search size={15} className="shrink-0" />
                    {t("network.filtersToggle")}
                    <span className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] tracking-normal text-navy">
                      {data.countries.length}
                    </span>
                  </span>
                  <ChevronDown
                    size={17}
                    className={`shrink-0 text-muted transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {filtersOpen && (
                  <div id="network-country-filter-panel" className="space-y-4 border-t border-line p-4">
                    <label className="relative block">
                      <span className="sr-only">{t("network.searchPlaceholder")}</span>
                      <Search
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      />
                      <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={t("network.searchPlaceholder")}
                        className="field-input h-10 pl-9"
                      />
                    </label>
                    <p className="text-xs leading-relaxed text-muted">{t("network.selectHint")}</p>
                    <div>
                      <h3 className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">
                        {t("network.countriesTitle")}
                      </h3>
                      {filteredCountries.length === 0 ? (
                        <p className="mt-3 rounded-xl border border-dashed border-line px-4 py-3 text-sm text-muted">
                          {t("network.noResults")}
                        </p>
                      ) : (
                        <div
                          role="group"
                          aria-label={t("network.listAria")}
                          className="mt-3 flex max-h-60 flex-wrap gap-2 overflow-y-auto pr-1"
                        >
                          {filteredCountries.map((country) => {
                            const selected = selectedCountry?.country_code === country.country_code;
                            const active = country.status === "active";
                            return (
                              <button
                                key={country.country_code}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => selectCountry(country.country_code)}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-600 transition-colors ${
                                  selected
                                    ? "border-navy bg-navy text-white"
                                    : active
                                      ? "border-brand/35 bg-brand/5 text-navy hover:border-brand"
                                      : "border-line bg-white text-muted hover:border-brand/40 hover:text-navy"
                                }`}
                              >
                                <span aria-hidden="true">{flagEmoji(country.country_code)}</span>
                                {country.country_name}
                                {!active && (
                                  <span className="rounded-full bg-ice px-1.5 py-0.5 text-[0.6rem] font-700 uppercase tracking-[0.04em] text-navy">
                                    {country.status === "recruiting"
                                      ? t("network.recruitingShort")
                                      : t("network.comingSoonShort")}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className={`${selectedCountry ? "order-1 block" : "hidden lg:block"} lg:order-2 lg:col-span-5`}>
              <div ref={profileRef} className="scroll-mt-24 lg:sticky lg:top-24">
                {selectedCountry?.status === "active" && selectedManager ? (
                  <ManagerCard manager={selectedManager} countryName={selectedCountry.country_name} countryCode={selectedCountry.country_code} />
                ) : selectedCountry ? (
                  <CountryRecruitCard country={selectedCountry} />
                ) : (
                  <article className="rounded-2xl border border-dashed border-line bg-white p-6 text-center shadow-soft">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
                      <MapPin size={22} />
                    </span>
                    <h3 className="mt-4 font-display text-2xl font-800 uppercase leading-tight text-navy">
                      {t("network.selectPromptTitle")}
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                      {t("network.selectHint")}
                    </p>
                  </article>
                )}
              </div>
            </div>
          </div>
          </>
        )}
      </div>
    </section>
  );
}
