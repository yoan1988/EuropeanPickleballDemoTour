import { createAdminClient } from "@/lib/supabase/admin";

export type PurchaseFilter = "all" | "yes" | "no";

export interface TesterAnalyticsFilters {
  eventId?: string;
  month?: string;
  modelKey?: string;
  purchase?: PurchaseFilter;
}

export interface TesterTestRecord {
  id: string;
  tester_id: string;
  brand_id: string;
  product_id: string | null;
  demo_paddle_id: string | null;
  model_name: string;
  created_at: string;
}

export interface TesterRecord {
  id: string;
  full_name: string;
  email: string;
  email_normalized: string | null;
  phone: string | null;
  country: string;
  region: string | null;
  city: string;
  event_id: string | null;
  locale: string | null;
  consent_marketing: boolean;
  consent_at: string | null;
  created_at: string;
}

export interface TesterEventRecord {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  city: string;
  country: string;
  venue: string | null;
  status: string;
}

export interface TesterModelBreakdown {
  key: string;
  name: string;
  imageUrl: string | null;
  tests: number;
}

export interface BrandTesterPlayer {
  testerId: string;
  fullName: string;
  email: string;
  phone: string | null;
  country: string;
  region: string | null;
  city: string;
  locale: string | null;
  consentMarketing: boolean;
  consentAt: string | null;
  createdAt: string;
  event: TesterEventRecord | null;
  models: { key: string; name: string; imageUrl: string | null }[];
  testCount: number;
  purchased: boolean;
}

export interface BrandTesterMetrics {
  uniqueTesters: number;
  totalTests: number;
  buyers: number;
  conversionRate: number;
  investmentCents: number;
  hasInvestment: boolean;
  investmentPerTesterCents: number | null;
  eventTotalTesters: number | null;
}

export interface BrandTesterDashboard {
  metrics: BrandTesterMetrics;
  modelBreakdown: TesterModelBreakdown[];
  players: BrandTesterPlayer[];
  filterOptions: {
    events: { id: string; title: string }[];
    months: string[];
    models: { key: string; name: string }[];
  };
}

export interface TesterCsvRow {
  date: string;
  eventTitle: string;
  eventDate: string;
  venue: string;
  country: string;
  city: string;
  fullName: string;
  email: string;
  phone: string;
  region: string;
  locale: string;
  brandName: string;
  modelName: string;
  testCountForPlayer: number;
  purchased: boolean;
  consentMarketing: boolean;
  consentAt: string;
  submittedAt: string;
}

export interface TesterReportGroup {
  label: string;
  uniqueTesters: number;
  totalTests: number;
  buyers: number;
  conversionRate: number;
  investmentCents: number;
  hasInvestment: boolean;
  investmentPerTesterCents: number | null;
}

export interface TesterReport {
  metrics: BrandTesterMetrics;
  modelBreakdown: TesterModelBreakdown[];
  groups: TesterReportGroup[];
}

interface ProductRecord {
  id: string;
  brand_id: string;
  demo_paddle_id: string | null;
  name: string;
  image_url: string | null;
  image_urls: string[] | null;
}

interface InvoiceRecord {
  id: string;
  event_id: string | null;
  amount_cents: number;
  status: string;
  refunded_amount_cents: number | null;
  issue_date: string | null;
  paid_at: string | null;
}

export function normalizeTesterEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function testerModelKey(test: Pick<TesterTestRecord, "product_id" | "demo_paddle_id" | "model_name">): string {
  return test.product_id || test.demo_paddle_id || `name:${test.model_name}`;
}

export function testerScopeMonth(tester: TesterRecord, event: TesterEventRecord | null): string {
  return (event?.start_date || tester.created_at).slice(0, 7);
}

async function selectIn<T>(
  table: string,
  select: string,
  column: string,
  values: string[],
): Promise<T[]> {
  if (values.length === 0) return [];
  const admin = createAdminClient();
  const out: T[] = [];
  const unique = Array.from(new Set(values.filter(Boolean)));
  for (let index = 0; index < unique.length; index += 120) {
    const chunk = unique.slice(index, index + 120);
    let from = 0;
    for (;;) {
      const { data, error } = await admin
        .from(table)
        .select(select)
        .in(column, chunk)
        .range(from, from + 999);
      if (error) {
        console.error(`Failed to load ${table}:`, error.message);
        break;
      }
      const rows = (data ?? []) as T[];
      out.push(...rows);
      if (rows.length < 1000) break;
      from += 1000;
    }
  }
  return out;
}

async function selectAll<T>(table: string, select: string): Promise<T[]> {
  const admin = createAdminClient();
  const out: T[] = [];
  let from = 0;
  for (;;) {
    const { data, error } = await admin
      .from(table)
      .select(select)
      .range(from, from + 999);
    if (error) {
      console.error(`Failed to load ${table}:`, error.message);
      return out;
    }
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < 1000) break;
    from += 1000;
  }
  return out;
}

interface RawBrandData {
  tests: TesterTestRecord[];
  testers: Map<string, TesterRecord>;
  events: Map<string, TesterEventRecord>;
  allEvents: Map<string, TesterEventRecord>;
  products: Map<string, ProductRecord>;
  flags: Map<string, boolean>;
  invoices: InvoiceRecord[];
}

async function loadRawBrandData(brandId: string): Promise<RawBrandData> {
  const admin = createAdminClient();
  const tests: TesterTestRecord[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("tester_tests")
      .select("id, tester_id, brand_id, product_id, demo_paddle_id, model_name, created_at")
      .eq("brand_id", brandId)
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("Failed to load brand tester tests:", error.message);
      break;
    }
    const rows = (data ?? []) as TesterTestRecord[];
    tests.push(...rows);
    if (rows.length < 1000) break;
  }

  const testerIds = Array.from(new Set(tests.map((test) => test.tester_id)));
  const [testerRows, flagRows, invoiceRows, allEventsRows] = await Promise.all([
    selectIn<TesterRecord>(
      "testers",
      "id, full_name, email, email_normalized, phone, country, region, city, event_id, locale, consent_marketing, consent_at, created_at",
      "id",
      testerIds,
    ),
    (async () => {
      const rows: { tester_id: string; brand_id: string; made_purchase: boolean }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await admin
          .from("tester_brand_flags")
          .select("tester_id, brand_id, made_purchase")
          .eq("brand_id", brandId)
          .range(from, from + 999);
        if (error) {
          console.error("Failed to load tester purchase flags:", error.message);
          break;
        }
        const chunk = (data ?? []) as { tester_id: string; brand_id: string; made_purchase: boolean }[];
        rows.push(...chunk);
        if (chunk.length < 1000) break;
      }
      return rows;
    })(),
    (async () => {
      const rows: InvoiceRecord[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await admin
          .from("brand_invoices")
          .select("id, event_id, amount_cents, status, refunded_amount_cents, issue_date, paid_at")
          .eq("brand_id", brandId)
          .range(from, from + 999);
        if (error) {
          console.error("Failed to load brand invoices:", error.message);
          break;
        }
        const chunk = (data ?? []) as InvoiceRecord[];
        rows.push(...chunk);
        if (chunk.length < 1000) break;
      }
      return rows;
    })(),
    selectAll<TesterEventRecord>(
      "events",
      "id, title, start_date, end_date, city, country, venue, status",
    ),
  ]);

  const testers = new Map(testerRows.map((tester) => [tester.id, tester]));
  const allEvents = new Map(allEventsRows.map((event) => [event.id, event]));
  const eventIds = Array.from(
    new Set(testerRows.map((tester) => tester.event_id).filter((id): id is string => Boolean(id))),
  );
  const events = new Map<string, TesterEventRecord>();
  for (const eventId of eventIds) {
    const event = allEvents.get(eventId);
    if (event) events.set(eventId, event);
  }
  const productIds = Array.from(
    new Set(
      tests.flatMap((test) => [test.product_id, test.demo_paddle_id].filter((id): id is string => Boolean(id))),
    ),
  );
  const productsRows = await selectIn<ProductRecord>(
    "brand_products",
    "id, brand_id, demo_paddle_id, name, image_url, image_urls",
    "id",
    productIds,
  );
  const paddleIds = Array.from(
    new Set(tests.map((test) => test.demo_paddle_id).filter((id): id is string => Boolean(id))),
  );
  const productsByDemoRows = await selectIn<ProductRecord>(
    "brand_products",
    "id, brand_id, demo_paddle_id, name, image_url, image_urls",
    "demo_paddle_id",
    paddleIds,
  );
  const products = new Map<string, ProductRecord>();
  for (const product of productsRows) products.set(product.id, product);
  for (const product of productsByDemoRows) {
    if (product.demo_paddle_id && !products.has(product.demo_paddle_id)) {
      products.set(product.demo_paddle_id, product);
    }
  }
  for (const product of productsByDemoRows) products.set(product.id, product);
  const flags = new Map<string, boolean>();
  for (const row of flagRows) flags.set(row.tester_id, row.made_purchase);

  return { tests, testers, events, allEvents, products, flags, invoices: invoiceRows };
}

function productForTest(test: TesterTestRecord, products: Map<string, ProductRecord>): ProductRecord | null {
  if (test.product_id) {
    const byId = products.get(test.product_id);
    if (byId) return byId;
  }
  if (test.demo_paddle_id) {
    const byDemo = products.get(test.demo_paddle_id);
    if (byDemo) return byDemo;
  }
  return null;
}

function modelImage(test: TesterTestRecord, products: Map<string, ProductRecord>): string | null {
  const product = productForTest(test, products);
  if (!product) return null;
  return product.image_url || product.image_urls?.find(Boolean) || null;
}

interface ScopedTest {
  test: TesterTestRecord;
  tester: TesterRecord;
  event: TesterEventRecord | null;
  modelKey: string;
  modelName: string;
  imageUrl: string | null;
  purchased: boolean;
}

function buildScopedTests(raw: RawBrandData, filters: TesterAnalyticsFilters): ScopedTest[] {
  const out: ScopedTest[] = [];
  for (const test of raw.tests) {
    const tester = raw.testers.get(test.tester_id);
    if (!tester) continue;
    const event = tester.event_id ? raw.events.get(tester.event_id) ?? null : null;
    if (filters.eventId && tester.event_id !== filters.eventId) continue;
    if (filters.month && testerScopeMonth(tester, event) !== filters.month) continue;
    const key = testerModelKey(test);
    if (filters.modelKey && key !== filters.modelKey) continue;
    out.push({
      test,
      tester,
      event,
      modelKey: key,
      modelName: test.model_name,
      imageUrl: modelImage(test, raw.products),
      purchased: Boolean(raw.flags.get(tester.id)),
    });
  }
  return out;
}

function paidInvoicesNet(
  invoices: InvoiceRecord[],
  filters: { eventId?: string; month?: string },
  allEvents: Map<string, TesterEventRecord>,
): { hasInvestment: boolean; investmentCents: number } {
  let investmentCents = 0;
  let hasInvestment = false;
  for (const invoice of invoices) {
    if (invoice.status !== "paid" && invoice.status !== "partially_refunded") continue;
    if (filters.eventId && invoice.event_id !== filters.eventId) continue;
    if (filters.month) {
      const event = invoice.event_id ? allEvents.get(invoice.event_id) : null;
      if (!event || event.start_date.slice(0, 7) !== filters.month) continue;
    }
    const net = Math.max(0, invoice.amount_cents - (invoice.refunded_amount_cents ?? 0));
    investmentCents += net;
    hasInvestment = true;
  }
  return { hasInvestment, investmentCents };
}

function metricsFor(
  tests: ScopedTest[],
  raw: RawBrandData,
  filters: { eventId?: string; month?: string },
): BrandTesterMetrics {
  const uniqueEmails = new Set<string>();
  for (const item of tests) uniqueEmails.add(normalizeTesterEmail(item.tester.email));
  const buyerEmails = new Set<string>();
  for (const item of tests) {
    if (item.purchased) buyerEmails.add(normalizeTesterEmail(item.tester.email));
  }
  const investment = paidInvoicesNet(raw.invoices, filters, raw.allEvents);
  return {
    uniqueTesters: uniqueEmails.size,
    totalTests: tests.length,
    buyers: buyerEmails.size,
    conversionRate: uniqueEmails.size > 0 ? buyerEmails.size / uniqueEmails.size : 0,
    investmentCents: investment.investmentCents,
    hasInvestment: investment.hasInvestment,
    investmentPerTesterCents:
      investment.hasInvestment && uniqueEmails.size > 0
        ? Math.round(investment.investmentCents / uniqueEmails.size)
        : null,
    eventTotalTesters: null,
  };
}

function modelBreakdownFor(tests: ScopedTest[]): TesterModelBreakdown[] {
  const map = new Map<string, TesterModelBreakdown>();
  for (const item of tests) {
    const existing = map.get(item.modelKey);
    if (existing) {
      existing.tests += 1;
    } else {
      map.set(item.modelKey, {
        key: item.modelKey,
        name: item.modelName,
        imageUrl: item.imageUrl,
        tests: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.tests - a.tests || a.name.localeCompare(b.name));
}

async function eventTotalTesters(eventId: string): Promise<number> {
  const rows = await selectIn<{ email: string; email_normalized: string | null }>(
    "testers",
    "email, email_normalized",
    "event_id",
    [eventId],
  );
  return new Set(
    rows.map((row) => row.email_normalized || normalizeTesterEmail(row.email)),
  ).size;
}

export async function getBrandTesterDashboard(
  brandId: string,
  filters: TesterAnalyticsFilters = {},
): Promise<BrandTesterDashboard> {
  const raw = await loadRawBrandData(brandId);
  const scoped = buildScopedTests(raw, filters);
  const metrics = metricsFor(scoped, raw, {
    eventId: filters.eventId,
    month: filters.month,
  });
  if (filters.eventId) metrics.eventTotalTesters = await eventTotalTesters(filters.eventId);

  const allScopedForOptions = buildScopedTests(raw, {});
  const eventOptionsMap = new Map<string, string>();
  const months = new Set<string>();
  const models = new Map<string, string>();
  for (const item of allScopedForOptions) {
    months.add(testerScopeMonth(item.tester, item.event));
    models.set(item.modelKey, item.modelName);
    if (item.event) eventOptionsMap.set(item.event.id, item.event.title);
  }
  const filterOptions = {
    events: Array.from(eventOptionsMap.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title)),
    months: Array.from(months).sort().reverse(),
    models: Array.from(models.entries())
      .map(([key, name]) => ({ key, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };

  const testsByTester = new Map<string, ScopedTest[]>();
  for (const item of scoped) {
    const list = testsByTester.get(item.tester.id) ?? [];
    list.push(item);
    testsByTester.set(item.tester.id, list);
  }
  const purchaseFilter = filters.purchase ?? "all";
  const players: BrandTesterPlayer[] = [];
  for (const [testerId, testerTests] of testsByTester) {
    const first = testerTests[0];
    const purchased = testerTests.some((item) => item.purchased);
    if (purchaseFilter === "yes" && !purchased) continue;
    if (purchaseFilter === "no" && purchased) continue;
    const modelsMap = new Map<string, { key: string; name: string; imageUrl: string | null }>();
    for (const item of testerTests) {
      if (!modelsMap.has(item.modelKey)) {
        modelsMap.set(item.modelKey, {
          key: item.modelKey,
          name: item.modelName,
          imageUrl: item.imageUrl,
        });
      }
    }
    players.push({
      testerId,
      fullName: first.tester.full_name,
      email: first.tester.email,
      phone: first.tester.phone,
      country: first.tester.country,
      region: first.tester.region,
      city: first.tester.city,
      locale: first.tester.locale,
      consentMarketing: first.tester.consent_marketing,
      consentAt: first.tester.consent_at,
      createdAt: first.tester.created_at,
      event: first.event,
      models: Array.from(modelsMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
      testCount: testerTests.length,
      purchased,
    });
  }
  players.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    metrics,
    modelBreakdown: modelBreakdownFor(scoped),
    players,
    filterOptions,
  };
}

export async function getBrandTesterCsvRows(
  brandId: string,
  brandName: string,
  filters: TesterAnalyticsFilters = {},
): Promise<TesterCsvRow[]> {
  const raw = await loadRawBrandData(brandId);
  const scoped = buildScopedTests(raw, filters);
  const testCountByTester = new Map<string, number>();
  for (const item of scoped) {
    testCountByTester.set(item.tester.id, (testCountByTester.get(item.tester.id) ?? 0) + 1);
  }
  const purchaseFilter = filters.purchase ?? "all";
  const rows: TesterCsvRow[] = [];
  for (const item of scoped) {
    if (purchaseFilter === "yes" && !item.purchased) continue;
    if (purchaseFilter === "no" && item.purchased) continue;
    rows.push({
      date: item.event?.start_date || item.tester.created_at.slice(0, 10),
      eventTitle: item.event?.title ?? "",
      eventDate: item.event?.start_date ?? "",
      venue: item.event?.venue ?? "",
      country: item.event?.country || item.tester.country,
      city: item.event?.city || item.tester.city,
      fullName: item.tester.full_name,
      email: item.tester.email,
      phone: item.tester.phone ?? "",
      region: item.tester.region ?? "",
      locale: item.tester.locale ?? "en",
      brandName,
      modelName: item.modelName,
      testCountForPlayer: testCountByTester.get(item.tester.id) ?? 1,
      purchased: item.purchased,
      consentMarketing: item.tester.consent_marketing,
      consentAt: item.tester.consent_at ?? "",
      submittedAt: item.tester.created_at,
    });
  }
  rows.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt) || a.modelName.localeCompare(b.modelName));
  return rows;
}

export async function getBrandTesterReport(
  brandId: string,
  filters: TesterAnalyticsFilters,
  groupBy: "all" | "event" | "country" | "month",
): Promise<TesterReport> {
  const raw = await loadRawBrandData(brandId);
  const scoped = buildScopedTests(raw, { eventId: filters.eventId, month: filters.month, modelKey: filters.modelKey });
  const metrics = metricsFor(scoped, raw, { eventId: filters.eventId, month: filters.month });
  if (filters.eventId) metrics.eventTotalTesters = await eventTotalTesters(filters.eventId);

  if (groupBy === "all") {
    return {
      metrics,
      modelBreakdown: modelBreakdownFor(scoped),
      groups: [
        {
          label: "All events",
          uniqueTesters: metrics.uniqueTesters,
          totalTests: metrics.totalTests,
          buyers: metrics.buyers,
          conversionRate: metrics.conversionRate,
          investmentCents: metrics.investmentCents,
          hasInvestment: metrics.hasInvestment,
          investmentPerTesterCents: metrics.investmentPerTesterCents,
        },
      ],
    };
  }

  const buckets = new Map<string, ScopedTest[]>();
  for (const item of scoped) {
    let label: string;
    if (groupBy === "event") {
      label = item.event?.title ?? "No event";
    } else if (groupBy === "country") {
      label = item.event?.country || item.tester.country || "Unknown";
    } else {
      label = testerScopeMonth(item.tester, item.event);
    }
    const list = buckets.get(label) ?? [];
    list.push(item);
    buckets.set(label, list);
  }

  const groups: TesterReportGroup[] = [];
  for (const [label, items] of Array.from(buckets.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const uniqueEmails = new Set(items.map((item) => normalizeTesterEmail(item.tester.email)));
    const buyerEmails = new Set(
      items.filter((item) => item.purchased).map((item) => normalizeTesterEmail(item.tester.email)),
    );
    let investmentCents = 0;
    let hasInvestment = false;
    for (const invoice of raw.invoices) {
      if (invoice.status !== "paid" && invoice.status !== "partially_refunded") continue;
      const event = invoice.event_id ? raw.allEvents.get(invoice.event_id) : null;
      if (!event) continue;
      if (filters.eventId && event.id !== filters.eventId) continue;
      if (filters.month && event.start_date.slice(0, 7) !== filters.month) continue;
      const matches =
        groupBy === "event"
          ? event.title === label
          : groupBy === "country"
            ? (event.country || "Unknown") === label
            : event.start_date.slice(0, 7) === label;
      if (!matches) continue;
      investmentCents += Math.max(0, invoice.amount_cents - (invoice.refunded_amount_cents ?? 0));
      hasInvestment = true;
    }
    const uniqueTesters = uniqueEmails.size;
    const buyers = buyerEmails.size;
    groups.push({
      label,
      uniqueTesters,
      totalTests: items.length,
      buyers,
      conversionRate: uniqueTesters > 0 ? buyers / uniqueTesters : 0,
      investmentCents,
      hasInvestment,
      investmentPerTesterCents:
        hasInvestment && uniqueTesters > 0 ? Math.round(investmentCents / uniqueTesters) : null,
    });
  }
  return { metrics, modelBreakdown: modelBreakdownFor(scoped), groups };
}

export async function getAdminEventQuality(): Promise<{
  completedEvents: {
    id: string;
    title: string;
    start_date: string;
    end_date: string | null;
    city: string;
    country: string;
    uniqueTesters: number;
    tests: number;
  }[];
  totalCompletedEvents: number;
  totalTestsAllBrands: number;
}> {
  const admin = createAdminClient();
  const [eventsRes, testersRes, testsRes] = await Promise.all([
    admin
      .from("events")
      .select("id, title, start_date, end_date, city, country, status")
      .eq("status", "completed")
      .order("start_date", { ascending: false }),
    selectAll<{ id: string; email: string; email_normalized: string | null; event_id: string | null }>(
      "testers",
      "id, email, email_normalized, event_id",
    ),
    selectAll<{ id: string; tester_id: string }>("tester_tests", "id, tester_id"),
  ]);
  const { data: eventsData, error: eventsError } = eventsRes;
  if (eventsError) console.error("Failed to load completed events:", eventsError.message);
  const events = (eventsData ?? []) as {
    id: string;
    title: string;
    start_date: string;
    end_date: string | null;
    city: string;
    country: string;
  }[];
  const testerById = new Map(testersRes.map((tester) => [tester.id, tester]));
  const testersByEvent = new Map<string, Set<string>>();
  for (const tester of testersRes) {
    if (!tester.event_id) continue;
    const set = testersByEvent.get(tester.event_id) ?? new Set<string>();
    set.add(tester.email_normalized || normalizeTesterEmail(tester.email));
    testersByEvent.set(tester.event_id, set);
  }
  const testsByEvent = new Map<string, number>();
  for (const test of testsRes) {
    const tester = testerById.get(test.tester_id);
    if (!tester?.event_id) continue;
    testsByEvent.set(tester.event_id, (testsByEvent.get(tester.event_id) ?? 0) + 1);
  }
  return {
    completedEvents: events.map((event) => ({
      ...event,
      uniqueTesters: testersByEvent.get(event.id)?.size ?? 0,
      tests: testsByEvent.get(event.id) ?? 0,
    })),
    totalCompletedEvents: events.length,
    totalTestsAllBrands: testsRes.length,
  };
}
