import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveContentTranslation, saveUiTranslation } from "@/actions/admin-translations";
import type { LanguageRow } from "@/lib/i18n-shared";
import type { Metadata } from "next";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTabs from "@/components/admin/AdminTabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Translations",
  robots: { index: false, follow: false },
};
const PAGE_SIZE = 30;

export default async function AdminTranslationsPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string; q?: string; tab?: string; page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const admin = createAdminClient();
  const { data: languageData } = await admin
    .from("languages")
    .select("code, name, native_name, locale, aliases, countries, is_default, is_active, sort_order")
    .order("sort_order", { ascending: true });
  const languages = (languageData ?? []) as LanguageRow[];
  const locale = languages.some((item) => item.code === params.locale)
    ? (params.locale as string)
    : (languages.find((item) => item.is_default)?.code ?? "en");
  const query = (params.q ?? "").trim();
  const tab = params.tab === "content" ? "content" : "ui";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  let uiRows: { key: string; value: string }[] = [];
  let contentRows: { entity_type: string; entity_id: string; field: string; value: string }[] = [];
  let total = 0;
  let english: Record<string, string> = {};
  const entityOptions: { value: string; label: string }[] = [];

  if (tab === "content") {
    const [eventsData, brandsData, productsData, offersData, testersData] = await Promise.all([
      admin.from("events").select("id, title").order("title").limit(200),
      admin.from("brands").select("id, name").order("name").limit(200),
      admin.from("brand_products").select("id, name").order("name").limit(200),
      admin.from("brand_offers").select("id, title").order("title").limit(200),
      admin.from("testers").select("id, full_name").order("full_name").limit(200),
    ]);
    const profilesResult = await admin
      .from("staff_public_profiles")
      .select("staff_id, public_name")
      .order("public_name")
      .limit(200);
    for (const row of (profilesResult.data ?? []) as { staff_id: string; public_name: string }[]) {
      entityOptions.push({ value: row.staff_id, label: `staff profile — ${row.public_name}` });
    }
    for (const row of (eventsData.data ?? []) as { id: string; title: string }[]) entityOptions.push({ value: row.id, label: `event — ${row.title}` });
    for (const row of (brandsData.data ?? []) as { id: string; name: string }[]) entityOptions.push({ value: row.id, label: `brand — ${row.name}` });
    for (const row of (productsData.data ?? []) as { id: string; name: string }[]) entityOptions.push({ value: row.id, label: `product — ${row.name}` });
    for (const row of (offersData.data ?? []) as { id: string; title: string }[]) entityOptions.push({ value: row.id, label: `offer — ${row.title}` });
    for (const row of (testersData.data ?? []) as { id: string; full_name: string }[]) entityOptions.push({ value: row.id, label: `tester — ${row.full_name}` });
    for (const key of ["heroTitle","heroSubtitle","footerDescription","footerCopyright"]) {
      entityOptions.push({ value: key, label: `setting — ${key}` });
    }
  }

  if (tab === "ui") {
    let request = admin
      .from("ui_translations")
      .select("key, value", { count: "exact" })
      .eq("locale", locale)
      .order("key", { ascending: true })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    const safeQuery = query.replace(/[,()%]/g, " ").trim().slice(0, 80);
    if (safeQuery) request = request.or(`key.ilike.%${safeQuery}%,value.ilike.%${safeQuery}%`);
    const { data, count } = await request;
    uiRows = (data ?? []) as { key: string; value: string }[];
    total = count ?? 0;
    const { data: enData } = await admin
      .from("ui_translations")
      .select("key, value")
      .eq("locale", "en");
    english = Object.fromEntries(
      ((enData ?? []) as { key: string; value: string }[]).map((row) => [row.key, row.value]),
    );
  } else {
    let request = admin
      .from("content_translations")
      .select("entity_type, entity_id, field, value", { count: "exact" })
      .eq("locale", locale)
      .order("entity_type", { ascending: true })
      .order("entity_id", { ascending: true })
      .order("field", { ascending: true })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    const safeQuery = query.replace(/[,()%]/g, " ").trim().slice(0, 80);
    if (safeQuery) {
      request = request.or(
        `entity_type.ilike.%${safeQuery}%,entity_id.ilike.%${safeQuery}%,field.ilike.%${safeQuery}%,value.ilike.%${safeQuery}%`,
      );
    }
    const { data, count } = await request;
    contentRows = (data ?? []) as typeof contentRows;
    total = count ?? 0;
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (nextLocale: string, nextTab = tab, nextPage = 1) =>
    `/admin/translations?locale=${nextLocale}&tab=${nextTab}${query ? `&q=${encodeURIComponent(query)}` : ""}${nextPage > 1 ? `&page=${nextPage}` : ""}`;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Localisation"
        title="Translations"
        description="Every public label and content translation is stored in the database and can be edited here."
      />
      <AdminTabs
        ariaLabel="Settings sections"
        tabs={[
          { href: "/admin/settings?tab=general", label: "Site & contact" },
          { href: "/admin/settings?tab=pricing", label: "Event pricing" },
          { href: "/admin/settings?tab=invoicing", label: "Invoicing" },
          { href: "/admin/translations", label: "Translations", active: true },
        ]}
      />
      <div className="flex flex-wrap gap-2">
        <Link href={href(locale, "ui")} className={tab === "ui" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}>
          UI strings
        </Link>
        <Link href={href(locale, "content")} className={tab === "content" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}>
          Content
        </Link>
      </div>

      <form method="get" action="/admin/translations" className="mt-5 flex flex-wrap items-end gap-2 lg:hidden">
        <input type="hidden" name="tab" value={tab} />
        {query && <input type="hidden" name="q" value={query} />}
        <div className="min-w-0 flex-1">
          <label className="admin-label" htmlFor="translations-language">Language</label>
          <select id="translations-language" name="locale" defaultValue={locale} className="field-input w-full min-w-0">
            {languages.map((language) => (
              <option key={language.code} value={language.code}>{language.native_name} ({language.code})</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-secondary btn-sm">Apply</button>
      </form>
      <div className="mt-5 hidden flex-wrap gap-1.5 lg:flex">
        {languages.map((language) => (
          <Link
            key={language.code}
            href={href(language.code)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-600 ${
              language.code === locale ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-brand/40"
            }`}
          >
            {language.native_name} <span className="opacity-60">({language.code})</span>
          </Link>
        ))}
      </div>

      <form className="mt-5 flex flex-wrap items-center gap-2" action="/admin/translations" method="get">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={query} placeholder="Search keys or translations" className="field-input h-10 min-w-0 w-full sm:max-w-sm" />
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        <span className="text-xs text-muted">{total} entries</span>
      </form>

      {tab === "ui" ? (
        <div className="mt-5 space-y-2">
          {uiRows.map((row) => (
            <details key={row.key} className="group rounded-xl border border-line bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block break-all font-mono text-xs font-600 text-navy">{row.key}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{row.value}</span>
                </span>
                <ChevronDown size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <form action={saveUiTranslation} className="grid gap-3 border-t border-line p-4 lg:grid-cols-12">
                <input type="hidden" name="key" value={row.key} />
                <input type="hidden" name="locale" value={locale} />
                <div className="lg:col-span-3">
                  <p className="break-all font-mono text-xs font-600 text-navy">{row.key}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{english[row.key]}</p>
                </div>
                <textarea name="value" defaultValue={row.value} rows={2} aria-label={`Translation for ${row.key}`} className="field-input min-w-0 w-full lg:col-span-8" />
                <button type="submit" className="btn btn-primary btn-sm self-start lg:col-span-1">Save</button>
              </form>
            </details>
          ))}
          {uiRows.length === 0 && <p className="rounded-xl border border-line bg-white p-6 text-sm text-muted">No UI translations found.</p>}
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          <p className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 text-xs leading-relaxed text-navy">
            Website texts moved from General Settings are managed here: entity type <strong>setting</strong> and entity ID <strong>heroTitle</strong>, <strong>heroSubtitle</strong>, <strong>footerDescription</strong> or <strong>footerCopyright</strong> with field <strong>value</strong>.
          </p>
          <form action={saveContentTranslation} className="grid gap-2 rounded-xl border border-dashed border-line bg-ice/50 p-4 lg:grid-cols-12">
            <input type="hidden" name="locale" value={locale} />
            <select name="entity_type" defaultValue="" aria-label="Entity type" className="field-input min-w-0 w-full lg:col-span-2" required>
              <option value="">Entity type...</option>
              {["event","brand","product","offer","tester","setting","staff_public_profile"].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <input name="entity_id" list="content-entity-options" placeholder="Select entity or type ID/key" aria-label="Entity ID" className="field-input min-w-0 w-full lg:col-span-3" required />
            <datalist id="content-entity-options">
              {entityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </datalist>
            <input name="field" list="content-field-options" placeholder="Field (title, description, ...)" aria-label="Translation field" className="field-input min-w-0 w-full lg:col-span-2" required />
            <datalist id="content-field-options">
              {["title","description","venue","name","summary","content","address","value","bio"].map((field) => <option key={field} value={field} />)}
            </datalist>
            <textarea name="value" placeholder="Translated value" rows={2} className="field-input min-w-0 w-full lg:col-span-4" required />
            <button type="submit" className="btn btn-secondary btn-sm self-start lg:col-span-1">Add</button>
          </form>
          {contentRows.map((row) => (
            <details key={`${row.entity_type}-${row.entity_id}-${row.field}`} className="group rounded-xl border border-line bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-xs font-600 text-navy">{row.entity_type} / {row.field}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{row.value}</span>
                </span>
                <ChevronDown size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <form action={saveContentTranslation} className="grid gap-3 border-t border-line p-4 lg:grid-cols-12">
                <input type="hidden" name="entity_type" value={row.entity_type} />
                <input type="hidden" name="entity_id" value={row.entity_id} />
                <input type="hidden" name="field" value={row.field} />
                <input type="hidden" name="locale" value={locale} />
                <div className="lg:col-span-3">
                  <p className="font-mono text-xs font-600 text-navy">{row.entity_type} / {row.field}</p>
                  <p className="mt-1 break-all font-mono text-[0.68rem] text-muted">{row.entity_id}</p>
                </div>
                <textarea name="value" defaultValue={row.value} rows={3} aria-label={`Translation for ${row.entity_type} ${row.field}`} className="field-input min-w-0 w-full lg:col-span-8" />
                <button type="submit" className="btn btn-primary btn-sm self-start lg:col-span-1">Save</button>
              </form>
            </details>
          ))}
          {contentRows.length === 0 && <p className="rounded-xl border border-line bg-white p-6 text-sm text-muted">No content translations found.</p>}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={href(locale, tab, number)}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${
                number === page ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"
              }`}
            >
              {number}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
