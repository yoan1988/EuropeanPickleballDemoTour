import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ExternalLink, MessageSquare, Paperclip, Plus, SlidersHorizontal, UserRound } from "lucide-react";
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
import { ENQUIRY_TYPE_LABELS } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { formatNextAction, NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";
import { archiveEnquiry, quickUpdateEnquiryStatus, restoreEnquiry, updateEnquiryNextAction } from "@/actions/admin-enquiries";
import { createNoteThread } from "@/actions/pipeline-notes";
import { getPipelineNotes, type PipelineNoteThread } from "@/lib/pipeline-notes";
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
  new: "bg-brand text-white",
  in_progress: "bg-amber-500 text-white",
  done: "bg-emerald-600 text-white",
  archived: "bg-slate-600 text-white",
};
const TYPES: EnquiryType[] = ["brand", "club", "player", "other"];
const TYPE_FILTERS = ["all", ...TYPES, "note"] as const;
const STATUSES: EnquiryStatus[] = ["new", "in_progress", "done", "archived"];
const NEXT_ACTIONS = [
  ["", "Any due date"],
  ["overdue", "Overdue"],
  ["today", "Due today"],
  ["upcoming", "Upcoming"],
  ["none", "No due date"],
] as const;

const NOTE_ERRORS: Record<string, string> = {
  subject: "Add a subject (2–200 characters).",
  body: "Write a note message (max 5000 characters).",
  recipient: "Select an active staff recipient.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the internal note. Please try again.",
};

const ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";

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
  const rawType = pick("type");
  const typeFilter = (TYPE_FILTERS as readonly string[]).includes(rawType) ? rawType : "all";
  const hideEnquiries = typeFilter === "note";
  const hideNotes = typeFilter !== "all" && typeFilter !== "note";
  const status = STATUSES.includes(pick("status") as EnquiryStatus)
    ? (pick("status") as EnquiryStatus)
    : "all";
  const unreadOnly = pick("unread") === "1";
  const rawNextAction = pick("next_action");
  const nextAction = ["overdue", "today", "upcoming", "none"].includes(rawNextAction)
    ? (rawNextAction as PipelineFilters["nextAction"])
    : undefined;
  const staffList = context.role === "admin" ? await getStaffList() : [];
  const rawStaff = pick("staff");
  const staffFilter =
    context.role === "admin" &&
    (rawStaff === "admin_only" || staffList.some((member) => member.id === rawStaff))
      ? rawStaff
      : "all";
  const enquiryFilters: PipelineFilters = {
    type: typeFilter === "note" ? "all" : (typeFilter as EnquiryType | "all"),
    status,
    region: pick("region"),
    country: pick("country"),
    from,
    to,
    nextAction,
    staff: staffFilter,
  };
  const [enquiries, notes, regions, countryOptions] = await Promise.all([
    hideEnquiries ? Promise.resolve([]) : getPipelineEnquiries(context, enquiryFilters),
    getPipelineNotes(context),
    getRegions(),
    getStaffCountryOptions(),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const today = now.toISOString().slice(0, 10);
  const regionFilter = pick("region");
  const countryFilter = pick("country");
  const filteredNotes = hideNotes
    ? []
    : notes.filter((note) => {
        if (unreadOnly) {
          const unread = context.role === "admin" ? note.admin_unread : note.staff_unread;
          if (!unread) return false;
        }
        if (status !== "all" && note.status !== status) return false;
        if (context.role === "admin" && staffFilter !== "all") {
          if (staffFilter === "admin_only") {
            if (note.to_staff_id !== null) return false;
          } else if (note.to_staff_id !== staffFilter && note.created_by_staff_id !== staffFilter) {
            return false;
          }
        }
        if (regionFilter || countryFilter) return false;
        const createdDate = note.created_at.slice(0, 10);
        if (from && createdDate < from) return false;
        if (to && createdDate > to) return false;
        if (nextAction) {
          const due = note.next_action_date;
          if (nextAction === "overdue" && (!due || due >= today)) return false;
          if (nextAction === "today" && due !== today) return false;
          if (nextAction === "upcoming" && (!due || due <= today)) return false;
          if (nextAction === "none" && due) return false;
        }
        return true;
      });
  const activeFilterCount = [
    typeFilter !== "all",
    status !== "all",
    Boolean(regionFilter),
    Boolean(countryFilter),
    period !== "all",
    Boolean(nextAction),
    context.role === "admin" && staffFilter !== "all",
    unreadOnly,
  ].filter(Boolean).length;
  const detailsOpen = activeFilterCount > 0 || Boolean(pick("note_error"));

  const filterFields: AdminFilterField[] = [
    {
      name: "type",
      label: "Type",
      type: "select",
      value: typeFilter,
      options: [
        { value: "all", label: "All types" },
        ...TYPES.map((item) => ({ value: item, label: ENQUIRY_TYPE_LABELS[item] })),
        { value: "note", label: "Internal notes" },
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
            { value: "admin_only", label: "Admin only" },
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
      value: regionFilter,
      options: [
        { value: "", label: "All regions" },
        ...regions.map((region) => ({ value: region.code, label: region.name })),
      ],
    },
    {
      name: "country",
      label: "Country",
      type: "select",
      value: countryFilter,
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
  ];

  const renderNoteCard = (note: PipelineNoteThread) => {
    const unread = context.role === "admin" ? note.admin_unread : note.staff_unread;
    const last = note.messages[note.messages.length - 1];
    return (
      <article key={`note-${note.id}`} className={`rounded-xl border bg-white p-4 shadow-soft ${unread ? "border-amber-300 needs-action" : "border-line"}`}>
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-amber-800">
            <MessageSquare size={11} /> Internal note
          </span>
          <span className="text-[0.65rem] text-muted">{formatDateTime(note.updated_at)}</span>
        </div>
        <Link href={`/admin/pipeline/notes/${note.id}`} className="mt-2 block font-display text-xl font-800 uppercase leading-tight text-navy hover:text-brand">
          {note.subject}
        </Link>
        <p className="mt-1 text-xs text-muted">
          {note.created_by_email ?? (note.created_by_role === "admin" ? "Admin" : "Staff")} → {note.to_staff_id ? note.to_staff_email ?? "Staff" : "Admin"}
          {unread ? " · Unread" : ""}
        </p>
        {last && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{last.body}</p>}
        {note.messages.some((message) => (message.attachments?.length ?? 0) > 0) && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted">
            <Paperclip size={12} /> {note.messages.reduce((sum, message) => sum + (message.attachments?.length ?? 0), 0)} attachment(s)
          </p>
        )}
        {note.next_action_date && (
          <p className="mt-2 text-xs font-600 text-navy">Due {formatNextAction(note.next_action_date, note.next_action_time)}</p>
        )}
        <Link href={`/admin/pipeline/notes/${note.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
          Open note <ExternalLink size={13} />
        </Link>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Lead follow-up &amp; team notes</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Follow-up pipeline</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">Every new enquiry arrives as Not done. Update status and next action due date/time here; internal admin ↔ staff notes appear as pipeline cards too.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">Website enquiries</Link>
          <Link href="/admin/contacts/new" className="btn btn-primary btn-sm"><Plus size={15} /> Add contact</Link>
        </div>
      </div>

      {pick("created") && <AdminAlert tone="success">Contact created and added to the pipeline as Not done.</AdminAlert>}
      {pick("assigned") && <AdminAlert tone="success">Assignment saved.</AdminAlert>}
      {pick("note_deleted") && <AdminAlert tone="success">Internal note deleted.</AdminAlert>}
      {pick("archived") && <AdminAlert tone="success">Enquiry archived.</AdminAlert>}
      {pick("restored") && <AdminAlert tone="success">Enquiry restored to Done.</AdminAlert>}
      {pick("note_error") && <AdminAlert tone="error">{NOTE_ERRORS[pick("note_error")] ?? "Could not save the internal note."}</AdminAlert>}

      <CollapsibleCard
        title="New internal note"
        description="Admin ↔ Staff internal note thread"
        icon={Plus}
        openLabel="Add note"
        closeLabel="Close note"
      >
        <form action={createNoteThread} encType="multipart/form-data" className="grid gap-4 sm:grid-cols-2">
          {context.role === "admin" ? (
            <div>
              <label className="admin-label" htmlFor="note-recipient">To staff member *</label>
              <select id="note-recipient" name="to_staff_id" required defaultValue="" className="admin-input">
                <option value="">Select staff...</option>
                {staffList.filter((member) => member.active).map((member) => (
                  <option key={member.id} value={member.id}>{member.email}</option>
                ))}
              </select>
              {staffList.filter((member) => member.active).length === 0 && (
                <p className="mt-1 text-xs text-amber-700">No active staff accounts yet. Create staff first.</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-ice px-4 py-3 text-xs text-navy">This note will be sent to Admin. Only admin and you will see it.</div>
          )}
          <div>
            <label className="admin-label" htmlFor="note-subject">Subject *</label>
            <input id="note-subject" name="subject" required maxLength={200} className="admin-input" placeholder="What is this note about?" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="note-body">Message *</label>
            <textarea id="note-body" name="body" rows={4} required maxLength={5000} className="admin-input" placeholder="Write your internal note..." />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="note-attachments">Attachments (optional)</label>
            <input
              id="note-attachments"
              name="attachments"
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
            />
            <p className="mt-1 text-xs text-muted">Up to 5 files per note, 10 MB total. PDF, images, Word, Excel, CSV, TXT or ZIP.</p>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm">Add note to pipeline</button>
          </div>
        </form>
      </CollapsibleCard>

      <CollapsibleCard
        title="Filters"
        description="Filter pipeline by type, owner, region, country, next action and created date."
        icon={SlidersHorizontal}
        defaultOpen={detailsOpen}
        openLabel="Show filters"
        closeLabel="Hide filters"
        badge={
          activeFilterCount > 0 ? (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white group-open:bg-white/20">
              {activeFilterCount}
            </span>
          ) : undefined
        }
      >
        <AdminFilters fields={filterFields} />
      </CollapsibleCard>

      {unreadOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Showing unread internal notes only.</span>
          <Link href={`/admin/pipeline?type=note${context.role === "admin" && staffFilter !== "all" ? `&staff=${staffFilter}` : ""}`} className="font-700 underline">
            Show all notes
          </Link>
        </div>
      )}

      {enquiries.length === 0 && filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-soft">
          <CalendarCheck className="mx-auto text-brand" size={28} />
          <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No pipeline items</p>
          <p className="mt-2 text-sm text-muted">New website enquiries, manually added contacts and internal notes appear here.</p>
          {activeFilterCount > 0 && <Link href="/admin/pipeline" className="btn btn-secondary btn-sm mt-4">Reset filters</Link>}
        </div>
      ) : status === "archived" ? (
        <section className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
          <div className="flex items-center justify-between rounded-xl bg-slate-600 px-4 py-3 text-white">
            <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">Archived enquiries</h2>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-display text-xs font-700">{enquiries.length}</span>
          </div>
          <div className="mt-3 space-y-3">
            {enquiries.map((enquiry) => (
              <article key={enquiry.id} className="rounded-xl border border-line bg-white p-4 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand">{ENQUIRY_TYPE_LABELS[enquiry.type]}</span>
                    <Link href={`/admin/enquiries/${enquiry.id}`} className="mt-2 block font-display text-xl font-800 uppercase leading-tight text-navy hover:text-brand">{enquiry.contact_name}</Link>
                    {enquiry.organization && <p className="text-xs text-muted">{enquiry.organization}</p>}
                    <p className="mt-1 text-xs text-muted">{enquiry.email}</p>
                    {(enquiry.phone || enquiry.whatsapp || enquiry.wechat || enquiry.zalo) && (
                      <p className="mt-1 break-all text-xs text-muted">
                        {[enquiry.phone, enquiry.whatsapp, enquiry.wechat, enquiry.zalo].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">Created {formatDateTime(enquiry.created_at)} · Archived</p>
                  </div>
                  <form action={restoreEnquiry}>
                    <input type="hidden" name="id" value={enquiry.id} />
                    <input type="hidden" name="return" value="pipeline" />
                    <button type="submit" className="btn btn-secondary btn-sm">Restore to Done</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {ACTIVE_STATUSES.map((columnStatus) => {
            const items = hideEnquiries ? [] : enquiries.filter((item) => item.status === columnStatus);
            const noteItems = filteredNotes.filter((note) => note.status === columnStatus);
            return (
              <section key={columnStatus} className="rounded-2xl border border-line bg-ice/60 p-3">
                <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${STATUS_HEADS[columnStatus]}`}>
                  <h2 className="font-display text-sm font-800 uppercase tracking-[0.08em]">{STATUS_LABELS[columnStatus]}</h2>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-display text-xs font-700">{items.length + noteItems.length}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {items.length === 0 && noteItems.length === 0 && (
                    <p className="rounded-xl border border-dashed border-line bg-white px-4 py-6 text-center text-xs text-muted">No items in this stage.</p>
                  )}
                  {noteItems.map(renderNoteCard)}
                  {items.map((enquiry) => {
                    const overdue =
                      Boolean(enquiry.next_action_date) &&
                      enquiry.next_action_date! < today &&
                      enquiry.status !== "done";
                    const dueToday = enquiry.next_action_date === today && enquiry.status !== "done";
                    const needsAction = isEnquiryActionNeeded(enquiry, today);
                    return (
                      <article key={enquiry.id} className={`rounded-xl border bg-white p-4 shadow-soft ${overdue ? "border-red-300" : "border-line"} ${needsAction ? "needs-action" : ""}`}>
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
                        <div className="mt-2">
                          <CollapsibleCard
                            title="Contact details"
                            icon={UserRound}
                            compact
                            openLabel="Show"
                            closeLabel="Hide"
                          >
                          <div className="space-y-0.5 text-xs text-muted">
                            {enquiry.role_title && <p>Role: {enquiry.role_title}</p>}
                            <p className="truncate">{enquiry.email}</p>
                            {enquiry.phone && <p>Phone: {enquiry.phone}</p>}
                            {enquiry.whatsapp && <p>WhatsApp: {enquiry.whatsapp}</p>}
                            {enquiry.wechat && <p>WeChat: {enquiry.wechat}</p>}
                            {enquiry.zalo && <p>Zalo: {enquiry.zalo}</p>}
                            <p>
                              {[enquiry.city, enquiry.country].filter(Boolean).join(", ") || "Not specified"}
                              {enquiry.region ? ` · ${enquiry.region}` : ""}
                            </p>
                            {enquiry.type === "club" && enquiry.estimated_participants && (
                              <p className="font-600 text-navy">Participants: {enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants}</p>
                            )}
                          </div>
                          </CollapsibleCard>
                        </div>

                        <form action={updateEnquiryNextAction} className="mt-3 rounded-lg border border-line bg-ice/60 p-2.5">
                          <input type="hidden" name="id" value={enquiry.id} />
                          <label htmlFor={`next-${enquiry.id}`} className="block text-[0.62rem] font-700 uppercase tracking-[0.1em] text-muted">Next action due</label>
                          <div className="mt-1.5 grid gap-1.5">
                            <input
                              id={`next-${enquiry.id}`}
                              name="next_action_date"
                              type="date"
                              aria-label={`Next action date for ${enquiry.contact_name}`}
                              defaultValue={enquiry.next_action_date ?? ""}
                              className="h-9 w-full min-w-0 rounded-lg border border-line bg-white px-2 text-xs text-navy"
                            />
                            <div className="flex items-center gap-1.5">
                              <select name="next_action_time" defaultValue={enquiry.next_action_time ?? ""} aria-label={`Next action time for ${enquiry.contact_name}`} className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                                <option value="">No time</option>
                                {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                              </select>
                              <button type="submit" className="h-9 shrink-0 rounded-lg bg-navy px-3 text-xs font-600 text-white hover:bg-navy-800">Save</button>
                            </div>
                          </div>
                          {(overdue || dueToday) && (
                            <p className={`mt-1 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${overdue ? "text-red-600" : "text-amber-700"}`}>
                              {overdue ? "Overdue" : "Due today"}
                              {enquiry.next_action_date ? ` · ${formatNextAction(enquiry.next_action_date, enquiry.next_action_time)}` : ""}
                            </p>
                          )}
                        </form>

                        <div className="mt-3 flex flex-col gap-2">
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                            Edit record &amp; notes <ExternalLink size={13} />
                          </Link>
                          <form action={quickUpdateEnquiryStatus} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={enquiry.id} />
                            <select name="status" defaultValue={enquiry.status} aria-label={`Move ${enquiry.contact_name}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
                              {ACTIVE_STATUSES.map((item) => <option key={item} value={item}>{STATUS_LABELS[item]}</option>)}
                            </select>
                            <button type="submit" className="h-8 rounded-lg border border-line px-2.5 text-xs font-600 text-navy hover:bg-ice">Move</button>
                          </form>
                          {enquiry.status === "done" && (
                            <form action={archiveEnquiry} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-ice/60 px-2.5 py-2">
                              <input type="hidden" name="id" value={enquiry.id} />
                              <input type="hidden" name="return" value="pipeline" />
                              <span className="text-[0.65rem] text-muted">Done card can be archived.</span>
                              <button type="submit" className="h-7 rounded-lg border border-line bg-white px-2.5 text-xs font-600 text-navy hover:bg-ice">Archive</button>
                            </form>
                          )}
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
