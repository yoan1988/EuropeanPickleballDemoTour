import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getContactDirectory,
  getKnownTags,
  type ContactFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Contacts", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<string, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
};

export default async function AdminContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const filters: ContactFilters = {
    q: pick("q"),
    source: (["all", "enquiry", "tester"].includes(pick("source")) ? pick("source") : "all") as ContactFilters["source"],
    type: pick("type"),
    status: pick("status"),
    region: pick("region"),
    country: pick("country"),
    tag: pick("tag"),
    from: pick("from"),
    to: pick("to"),
    brand: pick("brand"),
    event: pick("event"),
    minParticipants: pick("min"),
    maxParticipants: pick("max"),
    page: Number(pick("page")) || 1,
  };
  const [directory, regions, tags, brands, events] = await Promise.all([
    getContactDirectory(context, filters),
    getRegions(),
    getKnownTags(context),
    getAdminBrands(),
    getEventOptions(),
  ]);
  const buildHref = (page: number) => {
    const search = new URLSearchParams();
    const base: Record<string, string | undefined> = {
      q: filters.q,
      source: filters.source === "all" ? "" : filters.source,
      type: filters.type,
      status: filters.status,
      region: filters.region,
      country: filters.country,
      tag: filters.tag,
      from: filters.from,
      to: filters.to,
      brand: filters.brand,
      event: filters.event,
      min: filters.minParticipants,
      max: filters.maxParticipants,
      page: page > 1 ? String(page) : "",
    };
    for (const [key, value] of Object.entries(base)) if (value) search.set(key, value);
    const text = search.toString();
    return `/admin/contacts${text ? `?${text}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Central database</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Contacts</h1>
          <p className="mt-2 text-sm text-muted">
            All enquiries and testers in one searchable directory. Open a record to edit details, notes and tags.
          </p>
        </div>
        <Link href="/admin/contacts/new" className="btn btn-primary btn-sm">Add contact</Link>
      </div>

      <form method="get" action="/admin/contacts" className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="xl:col-span-2">
            <label className="admin-label" htmlFor="contacts-q">Search</label>
            <input id="contacts-q" name="q" defaultValue={filters.q} className="admin-input" placeholder="Name, email, organisation, city, country, event..." />
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-source">Source</label>
            <select id="contacts-source" name="source" defaultValue={filters.source} className="admin-input">
              <option value="all">All sources</option>
              <option value="enquiry">Enquiries</option>
              <option value="tester">Testers</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-type">Type</label>
            <select id="contacts-type" name="type" defaultValue={filters.type} className="admin-input">
              <option value="">All types</option>
              <option value="brand">Brand</option>
              <option value="club">Club & organizer</option>
              <option value="player">Player</option>
              <option value="tester">Tester</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-status">Pipeline status</label>
            <select id="contacts-status" name="status" defaultValue={filters.status} className="admin-input">
              <option value="">All statuses</option>
              <option value="new">Not done</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-region">Region</label>
            <select id="contacts-region" name="region" defaultValue={filters.region} className="admin-input">
              <option value="">All regions</option>
              {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-country">Country</label>
            <input id="contacts-country" name="country" defaultValue={filters.country} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-tag">Tag</label>
            <input id="contacts-tag" name="tag" list="contacts-tags" defaultValue={filters.tag} className="admin-input" />
            <datalist id="contacts-tags">{tags.map((tag) => <option key={tag} value={tag} />)}</datalist>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-from">Created from</label>
            <input id="contacts-from" name="from" type="date" defaultValue={filters.from} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-to">Created to</label>
            <input id="contacts-to" name="to" type="date" defaultValue={filters.to} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-brand">Brand (testers)</label>
            <select id="contacts-brand" name="brand" defaultValue={filters.brand} className="admin-input">
              <option value="">All brands</option>
              {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-event">Event (testers)</label>
            <select id="contacts-event" name="event" defaultValue={filters.event} className="admin-input">
              <option value="">All events</option>
              {events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-min">Min participants</label>
            <input id="contacts-min" name="min" type="number" min={10} max={100} step={10} defaultValue={filters.minParticipants} className="admin-input" />
          </div>
          <div>
            <label className="admin-label" htmlFor="contacts-max">Max participants</label>
            <input id="contacts-max" name="max" type="number" min={10} max={100} step={10} defaultValue={filters.maxParticipants} className="admin-input" />
          </div>
          <div className="flex flex-wrap items-end gap-2 xl:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply filters</button>
            <Link href="/admin/contacts" className="btn btn-secondary btn-sm">Reset</Link>
            <span className="text-xs text-muted">{directory.total} contact(s)</span>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {directory.rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-muted">No contacts match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-ice font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Source / Type</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Tags</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {directory.rows.map((row) => (
                  <tr key={`${row.source}-${row.id}`} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-600 text-navy">{row.contact_name}</p>
                      {row.organization && <p className="text-xs text-muted">{row.organization}</p>}
                      <p className="mt-0.5 text-xs text-muted">{row.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full bg-ice px-2 py-0.5 font-700 uppercase text-brand">{row.source}</span>
                      <span className="mt-1 block text-muted">{row.type}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {[row.city, row.country].filter(Boolean).join(", ") || "—"}
                      {row.region ? <span className="block">{row.region}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy">
                      {row.status ? STATUS_LABELS[row.status] ?? row.status : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[180px] flex-wrap gap-1">
                        {(row.tags ?? []).map((tag) => (
                          <span key={tag} className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-navy">{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {row.event_title && <span className="block">Event: {row.event_title}</span>}
                      {row.estimated_participants ? (
                        <span className="block">Participants: {row.estimated_participants >= 100 ? "100+" : row.estimated_participants}</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(row.created_at)}</td>
                    <td className="px-4 py-3">
                      <Link href={row.source === "enquiry" ? `/admin/enquiries/${row.id}` : `/admin/testers/${row.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                        Open <ExternalLink size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {directory.pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: directory.pages }, (_, index) => index + 1).map((page) => (
            <Link key={page} href={buildHref(page)} className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${page === directory.page ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>
              {page}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
