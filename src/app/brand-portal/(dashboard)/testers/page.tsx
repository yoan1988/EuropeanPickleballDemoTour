import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClipboardList, Download, FileText } from "lucide-react";
import { requireBrand } from "@/lib/brand-auth";
import { toggleTesterPurchase } from "@/actions/brand-testers";
import {
  getBrandTesterDashboard,
  type PurchaseFilter,
} from "@/lib/tester-analytics";
import { formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import BrandToolkit from "@/components/brand/BrandToolkit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Testers",
  robots: { index: false, follow: false },
};

function queryString(params: Record<string, string>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

function percent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

export default async function BrandPortalTestersPage({
  searchParams,
}: {
  searchParams: Promise<{
    event?: string;
    month?: string;
    model?: string;
    purchase?: string;
  }>;
}) {
  const [{ brand }, params] = await Promise.all([requireBrand(), searchParams]);
  const prelaunch = brand.portal_stage !== "live";
  const eventId = (params.event ?? "").trim() || undefined;
  const month = params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : undefined;
  const modelKey = (params.model ?? "").trim() || undefined;
  const purchase: PurchaseFilter =
    params.purchase === "yes" || params.purchase === "no" ? params.purchase : "all";
  const dashboard = await getBrandTesterDashboard(brand.id, {
    eventId,
    month,
    modelKey,
    purchase,
  });
  const { metrics, modelBreakdown, players, filterOptions } = dashboard;
  const filters = { event: eventId ?? "", month: month ?? "", model: modelKey ?? "", purchase: purchase === "all" ? "" : purchase };
  const exportQuery = queryString(filters);
  const hasFilters = Boolean(eventId || month || modelKey || purchase !== "all");

  if (prelaunch && players.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          {brand.logo_url ? (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-line bg-white p-2">
              <Image
                src={brand.logo_url}
                alt={brand.name}
                width={64}
                height={64}
                className="h-full w-full object-contain"
              />
            </span>
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy font-display text-2xl font-800 text-white">
              {brand.name.slice(0, 1)}
            </span>
          )}
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
              Brand performance
            </p>
            <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Testers</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Players who tested your paddles, paddle test counts and purchase declarations for {brand.name}.
            </p>
          </div>
        </div>
        <BrandToolkit page="testers" />
        <section className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
            <ClipboardList size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            Tester results start after launch
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
            During pre-launch there are no player tests yet, so the zeros you may have seen elsewhere do not mean anything is wrong.
            Once your portal is live and players test your paddles at tour events, your tester counts, purchase tracking and exports will appear here.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {brand.logo_url ? (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-line bg-white p-2">
              <Image
                src={brand.logo_url}
                alt={brand.name}
                width={64}
                height={64}
                className="h-full w-full object-contain"
              />
            </span>
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy font-display text-2xl font-800 text-white">
              {brand.name.slice(0, 1)}
            </span>
          )}
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
              Brand performance
            </p>
            <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Testers</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Players who tested your paddles, paddle test counts and purchase declarations for {brand.name}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/brand-portal/testers/export${exportQuery}`} className="btn btn-secondary btn-sm">
            <Download size={15} />
            CSV
          </Link>
          <Link href={`/brand-portal/testers/report${queryString({ ...filters, group: "all" })}`} className="btn btn-secondary btn-sm">
            <FileText size={15} />
            PDF — All
          </Link>
        </div>
      </div>

      <BrandToolkit page="testers" />

      <form method="get" className="rounded-2xl border border-line bg-white p-4 shadow-soft">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="admin-label" htmlFor="testers-filter-event">Event</label>
            <select id="testers-filter-event" name="event" defaultValue={eventId ?? ""} className="admin-input h-10">
              <option value="">All events</option>
              {filterOptions.events.map((event) => (
                <option key={event.id} value={event.id}>{event.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="testers-filter-month">Month</label>
            <select id="testers-filter-month" name="month" defaultValue={month ?? ""} className="admin-input h-10">
              <option value="">All months</option>
              {filterOptions.months.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="testers-filter-model">Model</label>
            <select id="testers-filter-model" name="model" defaultValue={modelKey ?? ""} className="admin-input h-10">
              <option value="">All models</option>
              {filterOptions.models.map((model) => (
                <option key={model.key} value={model.key}>{model.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="testers-filter-purchase">Purchase (list)</label>
            <select id="testers-filter-purchase" name="purchase" defaultValue={purchase === "all" ? "" : purchase} className="admin-input h-10">
              <option value="">All</option>
              <option value="yes">Purchased</option>
              <option value="no">Not purchased</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply filters</button>
            {hasFilters && <Link href="/brand-portal/testers" className="btn btn-secondary btn-sm">Reset</Link>}
          </div>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.eventTotalTesters !== null && (
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
              Event testers (all brands)
            </p>
            <p className="mt-2 font-display text-4xl font-800 text-navy">{metrics.eventTotalTesters}</p>
            <p className="mt-1 text-xs text-muted">Aggregate count only. No other brands&apos; player data.</p>
          </div>
        )}
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Testers who tested your paddles</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{metrics.uniqueTesters}</p>
          <p className="mt-1 text-xs text-muted">Unique players (same email counted once).</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Paddle tests</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{metrics.totalTests}</p>
          <p className="mt-1 text-xs text-muted">One test = one player testing one paddle model.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Buyers</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{metrics.buyers}</p>
          <p className="mt-1 text-xs text-muted">
            {metrics.buyers > 0
              ? `${percent(metrics.conversionRate)} conversion (buyers / unique testers).`
              : "Conversion appears after your first logged buyer."}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft xl:col-span-2">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">
            Brand Investment per Player Reached
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
              <p className="text-xs text-muted">Total investment (paid event invoices, net)</p>
              <p className="font-display text-2xl font-800 text-navy">
                {metrics.hasInvestment ? formatEuros(metrics.investmentCents) : "No event invoice paid yet"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Unique testers</p>
              <p className="font-display text-2xl font-800 text-navy">{metrics.uniqueTesters}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Investment per tester</p>
              <p className="font-display text-2xl font-800 text-navy">
                {metrics.investmentPerTesterCents !== null ? formatEuros(metrics.investmentPerTesterCents) : "—"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">Tests by model</h2>
            <p className="mt-1 text-sm text-muted">Number of paddle tests per model for the selected scope.</p>
          </div>
        </div>
        {modelBreakdown.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
            No paddle tests for these filters yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {modelBreakdown.map((model) => (
              <div key={model.key} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
                <Image
                  src={model.imageUrl || "/images/pickleball-event-placeholder.svg"}
                  alt={model.name}
                  width={80}
                  height={64}
                  className="h-14 w-20 shrink-0 rounded-lg bg-ice object-contain"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-700 text-navy">{model.name}</p>
                  <p className="mt-0.5 text-xs text-muted">{model.tests} test{model.tests === 1 ? "" : "s"}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">Players</h2>
            <p className="mt-1 text-sm text-muted">
              Only players who tested at least one of your paddles. Click “Made a purchase” to count a buyer.
            </p>
          </div>
          <span className="text-xs text-muted">{players.length} player{players.length === 1 ? "" : "s"}</span>
        </div>
        {players.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            No players for these filters yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Event / date</th>
                  <th className="py-2 pr-3">Models tested</th>
                  <th className="py-2 pr-3">Tests</th>
                  <th className="py-2">Purchase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {players.map((player) => (
                  <tr key={player.testerId}>
                    <td className="py-3 pr-3 align-top">
                      <p className="font-600 text-navy">{player.fullName}</p>
                      <p className="text-xs text-muted">{player.locale ?? "en"} · consent {player.consentMarketing ? "yes" : "no"}</p>
                    </td>
                    <td className="py-3 pr-3 align-top text-xs text-muted">
                      <p className="break-all text-navy">{player.email}</p>
                      {player.phone && <p>{player.phone}</p>}
                      <p>{[player.city, player.region, player.country].filter(Boolean).join(", ")}</p>
                    </td>
                    <td className="py-3 pr-3 align-top text-xs text-muted">
                      {player.event ? (
                        <>
                          <p className="font-600 text-navy">{player.event.title}</p>
                          <p>{formatEventDate(player.event.start_date, player.event.end_date)}</p>
                          <p>{player.event.city}, {player.event.country}</p>
                        </>
                      ) : (
                        <p>No event</p>
                      )}
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {player.models.map((model) => (
                          <span key={model.key} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-1 text-xs font-600 text-navy">
                            <Image
                              src={model.imageUrl || "/images/pickleball-event-placeholder.svg"}
                              alt=""
                              width={32}
                              height={24}
                              className="h-5 w-8 rounded object-contain"
                            />
                            {model.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 pr-3 align-top font-600 text-navy">{player.testCount}</td>
                    <td className="py-3 align-top">
                      <form action={toggleTesterPurchase}>
                        <input type="hidden" name="tester_id" value={player.testerId} />
                        <button
                          type="submit"
                          aria-pressed={player.purchased}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-700 transition-colors ${
                            player.purchased
                              ? "border-brand bg-brand text-white"
                              : "border-line bg-white text-navy hover:border-brand/40"
                          }`}
                        >
                          {player.purchased ? "Purchased ✓" : "Made a purchase"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex items-start gap-3">
          <ClipboardList size={18} className="mt-0.5 shrink-0 text-brand-ink" />
          <div>
            <h2 className="font-display text-lg font-800 uppercase text-navy">PDF reports</h2>
            <p className="mt-1 text-xs text-muted">Aggregated statistics, same design as invoices.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ["event", "By event"],
                  ["country", "By country"],
                  ["month", "By month"],
                  ["all", "All"],
                ] as const
              ).map(([group, label]) => (
                <Link
                  key={group}
                  href={`/brand-portal/testers/report${queryString({ ...filters, group })}`}
                  className="btn btn-secondary btn-sm"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
