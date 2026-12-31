import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarCheck,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { requireStaffContext } from "@/lib/auth";
import {
  getPipelineEnquiries,
  getStaffCountryOptions,
  getStaffList,
  type PipelineFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import AdminAlert from "@/components/admin/AdminAlert";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { formatNextAction, NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";
import { quickUpdateEnquiryStatus, restoreEnquiry, updateEnquiryNextAction } from "@/actions/admin-enquiries";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Follow-up pipeline", robots: { index: false, follow: false } };

const ACTIVE_STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];
const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};
const STATUS_HEADS: Record<EnquiryStatus, string> = {
  new: "bg-brand-ink text-white",
  in_progress: "bg-amber-500 text-white",
  done: "bg-emerald-600 text-white",
  archived: "bg-ice text-navy",
};
const TYPES: EnquiryType[] = ["brand", "club", "player", "other"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done", "archived"];
const NEXT_ACTIONS = [
  ["", "Any due date"],
  ["overdue", "Overdue"],
  ["today", "Due today"],
  ["upcoming", "Upcoming"],
  ["none", "No due date"],
] as const;

export default async function AdminPipelinePage({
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
  const period = ["today", "7d", "30d", "month"].includes(pick("period")) ? pick("period") : "all";
  let from = "";
  let to = "";
  const now = new Date();
  if (period !== "all") {
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (period === "7d") startDate.setUTCDate(startDate.getUTCDate() - 6);
    if (period === "30d") startDate.setUTCDate(startDate.getUTCDate() - 29);
    if (period === "month") startDate.setUTCDate(1);
    from = startDate.toISOString().slice(0, 10);
    to = now.toISOString().slice(0, 10);
  }
  const rawType = pick("type");
  const typeFilter = (["all", ...TYPES] as string[]).includes(rawType) ? rawType : "all";
  const status = STATUSES.includes(pick("status") as EnquiryStatus) ? (pick("status") as EnquiryStatus) : "all";
  const rawNextAction = pick("next_action");
  const nextAction = ["overdue", "today", "upcoming", "none"].includes(rawNextAction)
    ? (rawNextAction as PipelineFilters["nextAction"])
    : undefined;
  const staffList = context.role === "admin" ? await getStaffList() : [];
  const rawStaff = pick("staff");
  const staffFilter =
    context.role === "admin" && (rawStaff === "admin_only" || staffList.some((member) => member.id === rawStaff))
      ? rawStaff
      : "all";
  const enquiryFilters: PipelineFilters = {
    type: typeFilter as EnquiryType | "all",
    status,
    region: pick("region"),
    country: pick("country"),
    from,
    to,
    nextAction,
    staff: staffFilter,
  };
  const [enquiries, regions, countryOptions] = await Promise.all([
    getPipelineEnquiries(context, enquiryFilters),
    getRegions(),
    getStaffCountryOptions(),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const today = now.toISOString().slice(0, 10);
  const regionFilter = pick("region");
  const countryFilter = pick("country");
  const activeFilterCount = [
    typeFilter !== "all",
    status !== "all",
    Boolean(regionFilter),
    Boolean(countryFilter),
    period !== "all",
    Boolean(nextAction),
    context.role === "admin" && staffFilter !== "all",
  ].filter(Boolean).length;
  const detailsOpen = activeFilterCount > 0;

  const filterFields: AdminFilterField[] = [
    {
      name: "type",
      label: "Type",
      type: "select",
      value: typeFilter,
      options: [
        { value: "all", label: "All types" },
        ...TYPES.map((item) => ({ value: item, label: ENQUIRY_TYPE_LABELS[item] })),
      ],
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      value: status,
      options: [
        { value: "all", label: "All active statuses" },
        ...STATUSES.map((item) => ({ value: item, label: STATUS_LABELS[item] })),
      ],
    },
    ...(context.role === "admin"
      ? [{
          name: "staff",
          label: "Pipeline owner",
          type: "select" as const,
          value: staffFilter,
          options: [
            { value: "all", label: "All pipelines" },
            { value: "admin_only", label: "Admin only" },
            ...staffList.map((member) => ({ value: member.id, label: `${member.email}${member.active ? "" : " (inactive)"}` })),
          ],
        }]
      : []),
    {
      name: "region",
      label: "Region",
      type: "select",
      value: regionFilter,
      options: [{ value: "", label: "All regions" }, ...regions.map((region) => ({ value: region.code, label: region.name }))],
    },
    {
      name: "country",
      label: "Country",
      type: "select",
      value: countryFilter,
      options: [{ value: "", label: "All countries" }, ...countryOptions.map((country) => ({ value: country, label: country }))],
    },
    {
      name: "next_action",
      label: "Next action due",
      type: "select",
      value: nextAction ?? "",
      options: NEXT_ACTIONS.map(([value, label]) => ({ value, label })),
    },
    {
      name: "period",
      label: "Created",
      type: "select",
      value: period,
      options: [
        { value: "all", label: "All time" },
        { value: "today", label: "Today" },
        { value: "7d", label: "Last 7 days" },
        { value: "30d", label: "Last 30 days" },
        { value: "month", label: "This month" },
      ],
    },
  ];

  const renderCard = (enquiry: (typeof enquiries)[number]) => {
    const overdue = Boolean(enquiry.next_action_date) && enquiry.next_action_date! < today && enquiry.status !== "done";
    const dueToday = enquiry.next_action_date === today && enquiry.status !== "done";
    const needsAction = isEnquiryActionNeeded(enquiry, today);
    const contactHref = `/admin/contacts/enquiry/${enquiry.id}`;
    return (
      <article key={enquiry.id} className={`rounded-xl border bg-white p-4 shadow-soft ${overdue ? "border-red-300" : "border-line"} ${needsAction ? "needs-action" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand-ink">
            {ENQUIRY_TYPE_LABELS[enquiry.type]}
          </span>
          <span className="text-[0.65rem] text-muted">{formatDateTime(enquiry.created_at)}</span>
        </div>
        <Link href={contactHref} className="mt-2 block font-display text-xl font-800 uppercase leading-tight text-navy hover:text-brand-ink">
          {enquiry.contact_name}
        </Link>
        {enquiry.organization && <p className="mt-0.5 text-xs text-muted">{enquiry.organization}</p>}
        <p className="mt-1 truncate text-xs text-muted">{enquiry.email}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-700 uppercase tracking-[0.06em] ${enquiry.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
            {enquiry.assigned_staff_id
              ? context.role === "admin"
                ? `Admin + ${staffEmails.get(enquiry.assigned_staff_id) ?? "Staff"}`
                : "Assigned to you"
              : "Admin only"}
          </span>
          {enquiry.whatsapp && (
            <a href={`https://wa.me/${enquiry.whatsapp.replace(/[^\d]/g, "")}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${enquiry.contact_name}`} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
              <MessageCircle size={14} />
            </a>
          )}
          {enquiry.phone && (
            <a href={`tel:${enquiry.phone}`} aria-label={`Call ${enquiry.contact_name}`} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ice text-navy hover:bg-mist">
              <Phone size={14} />
            </a>
          )}
          <a href={`mailto:${enquiry.email}`} aria-label={`Email ${enquiry.contact_name}`} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ice text-navy hover:bg-mist">
            <Mail size={14} />
          </a>
        </div>

        <form action={updateEnquiryNextAction} className="mt-3 rounded-lg border border-line bg-ice/60 p-2.5">
          <input type="hidden" name="id" value={enquiry.id} />
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`next-${enquiry.id}`} className="text-[0.62rem] font-700 uppercase tracking-[0.1em] text-muted">Next action</label>
            {(overdue || dueToday) && (
              <span className={`text-[0.62rem] font-700 uppercase ${overdue ? "text-red-600" : "text-amber-700"}`}>
                {overdue ? "Overdue" : "Due today"}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <input id={`next-${enquiry.id}`} name="next_action_date" type="date" defaultValue={enquiry.next_action_date ?? ""} aria-label={`Next action date for ${enquiry.contact_name}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy" />
            <select name="next_action_time" defaultValue={enquiry.next_action_time ?? ""} aria-label={`Next action time for ${enquiry.contact_name}`} className="h-8 min-w-0 rounded-lg border border-line bg-white px-2 text-xs text-navy">
              <option value="">Time</option>
              {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <button type="submit" className="h-8 shrink-0 rounded-lg bg-navy px-2.5 text-xs font-600 text-white">Save</button>
          </div>
          {enquiry.next_action_date && !overdue && !dueToday && (
            <p className="mt-1 text-[0.62rem] text-muted">Due {formatNextAction(enquiry.next_action_date, enquiry.next_action_time)}</p>
          )}
        </form>

        <div className="mt-3 flex items-center gap-2">
          <form action={quickUpdateEnquiryStatus} className="flex min-w-0 flex-1 items-center gap-1.5">
            <input type="hidden" name="id" value={enquiry.id} />
            <select name="status" defaultValue={enquiry.status} aria-label={`Move ${enquiry.contact_name}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
              {ACTIVE_STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
            </select>
            <button type="submit" className="h-8 rounded-lg border border-line px-2.5 text-xs font-600 text-navy hover:bg-ice">Move</button>
          </form>
          <Link href={`${contactHref}#add-note`} className="inline-flex h-8 items-center rounded-lg border border-line px-2.5 text-xs font-600 text-navy hover:bg-ice">Note</Link>
        </div>
        <Link href={contactHref} className="mt-3 inline-flex items-center gap-1.5 text-xs font-600 text-brand-ink hover:underline">
          Open contact <ExternalLink size={13} />
        </Link>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Lead follow-up"
        title="Follow-up pipeline"
        description="Contact follow-ups only. Status, owner, next action and notes stay on the contact. Internal admin ↔ staff conversations are in Team notes."
        actions={
          <>
            <Link href="/admin/team-notes" className="btn btn-secondary btn-sm">Team notes</Link>
            <Link href="/admin/contacts/new" className="btn btn-primary btn-sm"><Plus size={15} /> Add contact</Link>
          </>
        }
      />

      {pick("created") && <AdminAlert tone="success">Contact created and added to the pipeline as Not done.</AdminAlert>}
      {pick("assigned") && <AdminAlert tone="success">Assignment saved.</AdminAlert>}
      {pick("archived") && <AdminAlert tone="success">Contact archived.</AdminAlert>}
      {pick("restored") && <AdminAlert tone="success">Contact restored to Done.</AdminAlert>}

      <CollapsibleCard
        title="Filters"
        description="Filter contacts by type, owner, region, country, next action and created date."
        icon={SlidersHorizontal}
        defaultOpen={detailsOpen}
        openLabel="Show filters"
        closeLabel="Hide filters"
        badge={activeFilterCount > 0 ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white group-open:bg-white/20">{activeFilterCount}</span> : undefined}
      >
        <AdminFilters fields={filterFields} />
      </CollapsibleCard>

      {enquiries.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-soft">
          <CalendarCheck className="mx-auto text-brand-ink" size={28} />
          <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No pipeline contacts</p>
          <p className="mt-2 text-sm text-muted">New website enquiries, manually added contacts and filtered contacts appear here.</p>
          {activeFilterCount > 0 && <Link href="/admin/pipeline" className="btn btn-secondary btn-sm mt-4">Reset filters</Link>}
        </div>
      ) : status === "archived" ? (
        <section className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between rounded-xl bg-ice px-4 py-3 text-navy">
            <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">Archived contacts</h2>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-display text-xs font-700 text-navy">{enquiries.length}</span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {enquiries.map((enquiry) => (
              <article key={enquiry.id} className="rounded-xl border border-line bg-white p-4">
                <span className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-700 uppercase text-brand-ink">{ENQUIRY_TYPE_LABELS[enquiry.type]}</span>
                <Link href={`/admin/contacts/enquiry/${enquiry.id}`} className="mt-2 block font-display text-lg font-800 uppercase leading-tight text-navy hover:text-brand-ink">{enquiry.contact_name}</Link>
                <p className="mt-1 text-xs text-muted">{enquiry.email}</p>
                <form action={restoreEnquiry} className="mt-3">
                  <input type="hidden" name="id" value={enquiry.id} />
                  <input type="hidden" name="return" value="pipeline" />
                  <button type="submit" className="btn btn-secondary btn-sm">Restore to Done</button>
                </form>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {ACTIVE_STATUSES.map((columnStatus) => {
            const items = enquiries.filter((item) => item.status === columnStatus);
            return (
              <section key={columnStatus} className="rounded-2xl border border-line bg-ice/60 p-3">
                <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${STATUS_HEADS[columnStatus]}`}>
                  <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">{STATUS_LABELS[columnStatus]}</h2>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-display text-xs font-700">{items.length}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {items.length === 0 && <p className="rounded-xl border border-dashed border-line bg-white px-4 py-6 text-center text-xs text-muted">No contacts in this stage.</p>}
                  {items.map(renderCard)}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
