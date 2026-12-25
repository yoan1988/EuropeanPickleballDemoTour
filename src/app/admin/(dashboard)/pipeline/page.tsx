import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ChevronDown, ExternalLink, Plus } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getPipelineEnquiries,
  getKnownTags,
  getStaffList,
  type PipelineFilters,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import { getStaffCountryOptions } from "@/lib/admin-crm";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import EnquiryAssignForm from "@/components/admin/EnquiryAssignForm";
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { formatNextAction, NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";
import {
  quickUpdateEnquiryStatus,
  updateEnquiryNextAction,
} from "@/actions/admin-enquiries";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Pipeline", robots: { index: false, follow: false } };

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "Not done",
  in_progress: "In progress",
  done: "Done",
};
const STATUS_HEADS: Record<EnquiryStatus, string> = {
  new: "bg-brand text-white",
  in_progress: "bg-amber-500 text-white",
  done: "bg-emerald-600 text-white",
};
const TYPES: EnquiryType[] = ["brand", "club", "player", "other"];
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done"];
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
  const period = ["today", "7d", "30d", "month"].includes(pick("period"))
    ? pick("period")
    : "all";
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
  const type = TYPES.includes(pick("type") as EnquiryType) ? (pick("type") as EnquiryType) : "all";
  const status = STATUSES.includes(pick("status") as EnquiryStatus)
    ? (pick("status") as EnquiryStatus)
    : "all";
  const rawNextAction = pick("next_action");
  const nextAction = ["overdue", "today", "upcoming", "none"].includes(rawNextAction)
    ? (rawNextAction as PipelineFilters["nextAction"])
    : undefined;
  const staffList = context.role === "admin" ? await getStaffList() : [];
  const rawStaff = pick("staff");
  const staffFilter =
    context.role === "admin" &&
    (rawStaff === "unassigned" || staffList.some((member) => member.id === rawStaff))
      ? rawStaff
      : "all";
  const filters: PipelineFilters = {
    type,
    status,
    region: pick("region"),
    country: pick("country"),
    tag: pick("tag"),
    from,
    to,
    nextAction,
    staff: staffFilter,
  };
  const [enquiries, regions, tags, countryOptions] = await Promise.all([
    getPipelineEnquiries(context, filters),
    getRegions(),
    getKnownTags(),
    getStaffCountryOptions(),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const today = now.toISOString().slice(0, 10);
  const activeFilterCount = [
    type !== "all",
    status !== "all",
    Boolean(filters.region),
    Boolean(filters.country),
    Boolean(filters.tag),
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
      value: type,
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
        { value: "all", label: "All statuses" },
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
            { value: "unassigned", label: "Admin only (unassigned)" },
            ...staffList.map((member) => ({
              value: member.id,
              label: `${member.email}${member.active ? "" : " (inactive)"}`,
            })),
          ],
        }]
      : []),
    {
      name: "region",
      label: "Region",
      type: "select",
      value: filters.region ?? "",
      options: [
        { value: "", label: "All regions" },
        ...regions.map((region) => ({ value: region.code, label: region.name })),
      ],
    },
    {
      name: "country",
      label: "Country",
      type: "select",
      value: filters.country ?? "",
      options: [
        { value: "", label: "All countries" },
        ...countryOptions.map((country) => ({ value: country, label: country })),
      ],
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
    {
      name: "tag",
      label: "Tag",
      type: "chips",
      value: filters.tag ?? "",
      options: [{ value: "", label: "All tags" }, ...tags.map((tag) => ({ value: tag, label: tag }))],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Lead follow-up</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Pipeline</h1>
          <p className="mt-2 text-sm text-muted">Every new enquiry arrives as Not done. Update status, set next action dates, open records for notes and tags.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">Enquiries inbox</Link>
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm"><Plus size={15} /> Add contact</Link>
        </div>
      </div>

      {pick("created") && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Contact created and added to the pipeline as Not done.
        </p>
      )}
      {pick("assigned") && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Assignment saved.
        </p>
      )}

      <details open={detailsOpen} className="group rounded-2xl border border-line bg-white shadow-soft">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2 font-display text-base font-800 uppercase tracking-[0.06em] text-navy">
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>
            )}
          </span>
          <span className="inline-flex items-center gap-2 text-xs font-600 uppercase tracking-[0.08em] text-muted">
            {detailsOpen ? "Hide filters" : "Show filters"}
            <ChevronDown size={18} className="transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <div className="border-t border-line p-5">
          <AdminFilters fields={filterFields} />
        </div>
      </details>

      {enquiries.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-soft">
          <CalendarCheck className="mx-auto text-brand" size={28} />
          <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No enquiries in pipeline</p>
          <p className="mt-2 text-sm text-muted">New website enquiries and manually added contacts appear here automatically.</p>
          {activeFilterCount > 0 && (
            <Link href="/admin/pipeline" className="btn btn-secondary btn-sm mt-4">Reset filters</Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {STATUSES.map((columnStatus) => {
            const items = enquiries.filter((item) => item.status === columnStatus);
            return (
              <section key={columnStatus} className="rounded-2xl border border-line bg-ice/60 p-3">
                <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${STATUS_HEADS[columnStatus]}`}>
                  <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">{STATUS_LABELS[columnStatus]}</h2>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-display text-xs font-700">{items.length}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {items.length === 0 && (
                    <p className="rounded-xl border border-dashed border-line bg-white px-4 py-6 text-center text-xs text-muted">No enquiries in this stage.</p>
                  )}
                  {items.map((enquiry) => {
                    const overdue =
                      Boolean(enquiry.next_action_date) &&
                      enquiry.next_action_date! < today &&
                      enquiry.status !== "done";
                    const dueToday = enquiry.next_action_date === today && enquiry.status !== "done";
                    return (
                      <article key={enquiry.id} className={`rounded-xl border bg-white p-4 shadow-soft ${overdue ? "border-red-300" : "border-line"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand">
                            {ENQUIRY_TYPE_LABELS[enquiry.type]}
                          </span>
                          <span className="text-[0.65rem] text-muted">{formatDateTime(enquiry.created_at)}</span>
                        </div>
                        <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[0.62rem] font-700 uppercase tracking-[0.06em] ${enquiry.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
                          {enquiry.assigned_staff_id
                            ? context.role === "admin"
                              ? `Admin + ${staffEmails.get(enquiry.assigned_staff_id) ?? "Staff"}`
                              : "Assigned to you"
                            : "Admin only"}
                        </span>
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="mt-2 block font-display text-xl font-800 uppercase leading-tight text-navy hover:text-brand">
                          {enquiry.contact_name}
                        </Link>
                        {enquiry.organization && <p className="mt-0.5 text-xs text-muted">{enquiry.organization}</p>}
                        {enquiry.role_title && <p className="text-xs text-muted">{enquiry.role_title}</p>}
                        <p className="mt-1 truncate text-xs text-muted">{enquiry.email}</p>
                        <p className="mt-1 text-xs text-muted">
                          {[enquiry.city, enquiry.country].filter(Boolean).join(", ") || "No location"}
                          {enquiry.region ? ` · ${enquiry.region}` : ""}
                        </p>
                        {enquiry.type === "club" && enquiry.estimated_participants && (
                          <p className="mt-1 text-xs font-600 text-navy">
                            Participants: {enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants}
                          </p>
                        )}
                        {(enquiry.tags ?? []).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {(enquiry.tags ?? []).map((tag) => (
                              <span key={tag} className="rounded-full bg-ice px-2 py-0.5 text-[0.62rem] font-600 text-navy">{tag}</span>
                            ))}
                          </div>
                        )}

                        <form action={updateEnquiryNextAction} className="mt-3 rounded-lg border border-line bg-ice/60 p-2.5">
                          <input type="hidden" name="id" value={enquiry.id} />
                          <label htmlFor={`next-${enquiry.id}`} className="block text-[0.62rem] font-700 uppercase tracking-[0.1em] text-muted">
                            Next action due
                          </label>
                          <div className="mt-1 flex items-center gap-1.5">
                            <input
                              id={`next-${enquiry.id}`}
                              name="next_action_date"
                              type="date"
                              defaultValue={enquiry.next_action_date ?? ""}
                              className="h-8 min-w-[112px] flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy"
                            />
                            <select
                              name="next_action_time"
                              defaultValue={enquiry.next_action_time ?? ""}
                              aria-label={`Next action time for ${enquiry.contact_name}`}
                              className="h-8 w-[105px] shrink-0 rounded-lg border border-line bg-white px-1.5 text-xs text-navy"
                            >
                              <option value="">No time</option>
                              {NEXT_ACTION_TIME_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                            <button type="submit" className="h-8 shrink-0 rounded-lg bg-navy px-2.5 text-xs font-600 text-white hover:bg-navy-800">Save</button>
                          </div>
                          {(overdue || dueToday) && (
                            <p className={`mt-1 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${overdue ? "text-red-600" : "text-amber-700"}`}>
                              {overdue ? "Overdue" : "Due today"}
                              {enquiry.next_action_date ? ` · ${formatNextAction(enquiry.next_action_date, enquiry.next_action_time)}` : ""}
                            </p>
                          )}
                        </form>

                        {context.role === "admin" && (
                          <div className="mt-3 rounded-lg border border-line bg-ice/60 p-2">
                            <EnquiryAssignForm
                              enquiryId={enquiry.id}
                              assignedStaffId={enquiry.assigned_staff_id}
                              staffList={staffList}
                              returnTo="pipeline"
                            />
                          </div>
                        )}

                        <div className="mt-3 flex flex-col gap-2">
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                            Edit record, notes & tags <ExternalLink size={13} />
                          </Link>
                          <form action={quickUpdateEnquiryStatus} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={enquiry.id} />
                            <select name="status" defaultValue={enquiry.status} aria-label={`Move ${enquiry.contact_name}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                              {STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
                            </select>
                            <button type="submit" className="h-8 rounded-lg border border-line px-2.5 text-xs font-600 text-navy hover:bg-ice">Move</button>
                          </form>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
