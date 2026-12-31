import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, MessageSquare, Paperclip, Plus } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getStaffList } from "@/lib/admin-crm";
import { getPipelineNotes } from "@/lib/pipeline-notes";
import { createNoteThread } from "@/actions/pipeline-notes";
import AdminAlert from "@/components/admin/AdminAlert";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { formatDateTime } from "@/lib/format";
import { formatNextAction } from "@/lib/next-action";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Team notes", robots: { index: false, follow: false } };

const NOTE_ERRORS: Record<string, string> = {
  subject: "Add a subject (2–200 characters).",
  body: "Write a note message (max 5000 characters).",
  recipient: "Select an active staff recipient.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the internal note. Please try again.",
};
const ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";

export default async function AdminTeamNotesPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; note_error?: string; note_deleted?: string; unread?: string }>;
}) {
  const context = await requireStaffContext();
  const params = await searchParams;
  const [staffList, allNotes] = await Promise.all([
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
    getPipelineNotes(context),
  ]);
  const unreadOnly = params.unread === "1";
  const notes = unreadOnly
    ? allNotes.filter((note) => (context.role === "admin" ? note.admin_unread : note.staff_unread))
    : allNotes;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Team communication"
        title="Team notes"
        description="Private admin ↔ staff note threads. Contact-specific notes and activity are in each contact profile."
        actions={<Link href="/admin/pipeline" className="btn btn-secondary btn-sm">Open pipeline</Link>}
      />
      {params.created && <AdminAlert tone="success">Internal note added.</AdminAlert>}
      {params.note_deleted && <AdminAlert tone="success">Internal note deleted.</AdminAlert>}
      {params.note_error && <AdminAlert tone="error">{NOTE_ERRORS[params.note_error] ?? NOTE_ERRORS.save}</AdminAlert>}

      <CollapsibleCard
        title="New internal note"
        description="Admin ↔ staff private note thread"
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
                <p className="mt-1 text-xs text-amber-700">No active staff accounts yet. Create staff in Team &amp; Network first.</p>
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
            <input id="note-attachments" name="attachments" type="file" multiple accept={ATTACHMENT_ACCEPT} className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy" />
            <p className="mt-1 text-xs text-muted">Up to 5 files per note, 10 MB total. PDF, images, Word, Excel, CSV, TXT or ZIP.</p>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm">Add note</button>
          </div>
        </form>
      </CollapsibleCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Notes ({notes.length})</h2>
        <div className="flex gap-2">
          <Link href="/admin/team-notes" className={!unreadOnly ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}>All notes</Link>
          <Link href="/admin/team-notes?unread=1" className={unreadOnly ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}>Unread</Link>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-soft">
          <MessageSquare className="mx-auto text-brand-ink" size={28} />
          <p className="mt-4 font-display text-2xl font-800 uppercase text-navy">No team notes</p>
          <p className="mt-2 text-sm text-muted">Use this space for private admin ↔ staff follow-up conversations.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {notes.map((note) => {
            const unread = context.role === "admin" ? note.admin_unread : note.staff_unread;
            const last = note.messages[note.messages.length - 1];
            return (
              <article key={note.id} className={`rounded-2xl border bg-white p-5 shadow-soft ${unread ? "border-amber-300 needs-action" : "border-line"}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] text-amber-800">
                    <MessageSquare size={11} /> Team note
                  </span>
                  <span className="text-xs text-muted">{formatDateTime(note.updated_at)}</span>
                </div>
                <Link href={`/admin/pipeline/notes/${note.id}`} className="mt-2 block font-display text-2xl font-800 uppercase leading-tight text-navy hover:text-brand-ink">
                  {note.subject}
                </Link>
                <p className="mt-1 text-xs text-muted">
                  {note.created_by_email ?? (note.created_by_role === "admin" ? "Admin" : "Staff")} → {note.to_staff_id ? note.to_staff_email ?? "Staff" : "Admin"}
                  {unread ? " · Unread" : ""}
                </p>
                {last && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{last.body}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  {note.messages.some((message) => (message.attachments?.length ?? 0) > 0) && (
                    <span className="inline-flex items-center gap-1 text-muted"><Paperclip size={12} /> {note.messages.reduce((sum, message) => sum + (message.attachments?.length ?? 0), 0)} attachment(s)</span>
                  )}
                  {note.next_action_date && <span className="font-600 text-navy">Due {formatNextAction(note.next_action_date, note.next_action_time)}</span>}
                  <Link href={`/admin/pipeline/notes/${note.id}`} className="ml-auto inline-flex items-center gap-1.5 font-600 text-brand-ink hover:underline">Open note <ExternalLink size={13} /></Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
