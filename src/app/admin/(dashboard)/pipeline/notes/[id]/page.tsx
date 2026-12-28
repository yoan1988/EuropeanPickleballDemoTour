import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Paperclip, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getPipelineNoteThread } from "@/lib/pipeline-notes";
import {
  deleteNoteThread,
  replyToNoteThread,
  updateNoteThread,
} from "@/actions/pipeline-notes";
import AdminAlert from "@/components/admin/AdminAlert";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import StatusFollowUpCard from "@/components/ui/StatusFollowUpCard";
import { formatDateTime } from "@/lib/format";
import { formatNextAction, NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Internal note", robots: { index: false, follow: false } };

const STATUSES = [
  ["new", "Not done"],
  ["in_progress", "In progress"],
  ["done", "Done"],
] as const;

const ERRORS: Record<string, string> = {
  body: "Write a reply before sending.",
  status: "Select a valid status.",
  date: "Check the next action date/time.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the note. Please try again.",
};

const ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";

export default async function AdminPipelineNotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const thread = await getPipelineNoteThread(context, id, true);
  if (!thread) notFound();
  const pick = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const error = pick("note_error");
  const currentStatusLabel = STATUSES.find(([value]) => value === thread.status)?.[1] ?? thread.status;
  const statusDescription = `${currentStatusLabel} · ${
    thread.next_action_date
      ? `Due ${formatNextAction(thread.next_action_date, thread.next_action_time)}`
      : "No next action due"
  }`;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/pipeline" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to pipeline
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Internal note · Pipeline</p>
            <h1 className="mt-1 font-display text-3xl font-800 uppercase text-navy">{thread.subject}</h1>
            <p className="mt-2 text-xs text-muted">
              {thread.created_by_email ?? (thread.created_by_role === "admin" ? "Admin" : "Staff")} → {thread.to_staff_id ? thread.to_staff_email ?? "Staff" : "Admin"} · Only admin and concerned staff can see this thread.
            </p>
          </div>
          {context.role === "admin" && (
            <form action={deleteNoteThread}>
              <input type="hidden" name="thread_id" value={thread.id} />
              <ConfirmSubmitButton
                message={`Delete internal note "${thread.subject}" and all replies?`}
                ariaLabel="Delete internal note"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50"
              >
                <Trash2 size={14} /> Delete note
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      {pick("replied") && <AdminAlert tone="success">Reply added to the pipeline note.</AdminAlert>}
      {pick("saved") && <AdminAlert tone="success">Pipeline note updated.</AdminAlert>}
      {error && <AdminAlert tone="error">{ERRORS[error] ?? error}</AdminAlert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {thread.messages.map((message) => (
            <article key={message.id} className={`rounded-2xl border p-4 shadow-soft ${message.from_role === "admin" ? "border-brand/20 bg-white" : "border-amber-200 bg-amber-50/40"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-700 text-navy">
                  {message.from_email ?? (message.from_role === "admin" ? "Admin" : "Staff")}
                  <span className="ml-2 rounded-full bg-ice px-2 py-0.5 text-[0.62rem] font-700 uppercase tracking-[0.06em] text-muted">{message.from_role === "admin" ? "Admin" : "Staff"}</span>
                </p>
                <p className="text-xs text-muted">{formatDateTime(message.created_at)}</p>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy">{message.body}</p>
              {(message.attachments?.length ?? 0) > 0 && (
                <div className="mt-3 border-t border-line/70 pt-3">
                  <p className="flex items-center gap-1.5 text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">
                    <Paperclip size={12} /> Attachments ({message.attachments?.length ?? 0})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {message.attachments?.map((attachment) => (
                      <a
                        key={attachment.id}
                        href={`/api/note-attachments/${attachment.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-1 text-xs font-600 text-navy hover:bg-mist"
                      >
                        <Download size={12} /> {attachment.filename}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <StatusFollowUpCard
            title="Status & follow-up"
            description={statusDescription}
            openLabel="Update status"
            closeLabel="Hide status"
          >
            <form action={updateNoteThread} className="space-y-3">
              <input type="hidden" name="thread_id" value={thread.id} />
              <div>
                <label className="admin-label" htmlFor="note-status">Status</label>
                <select id="note-status" name="status" defaultValue={thread.status} className="admin-input">
                  {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div>
                <label className="admin-label" htmlFor="note-due-date">Next action date</label>
                <input id="note-due-date" name="next_action_date" type="date" defaultValue={thread.next_action_date ?? ""} className="admin-input" />
              </div>
              <div>
                <label className="admin-label" htmlFor="note-due-time">Next action time</label>
                <select id="note-due-time" name="next_action_time" defaultValue={thread.next_action_time ?? ""} className="admin-input">
                  <option value="">No time</option>
                  {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
              {thread.next_action_date && (
                <p className="text-xs text-muted">Current due: {formatNextAction(thread.next_action_date, thread.next_action_time)}</p>
              )}
              <button type="submit" className="btn btn-secondary btn-sm">Save status</button>
            </form>
          </StatusFollowUpCard>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Add reply</h2>
        <p className="mt-1 text-xs text-muted">
          {context.role === "admin" ? `Visible to admin and ${thread.to_staff_id ? thread.to_staff_email ?? "the staff member" : "Admin"}.` : "Visible to admin and you."}
        </p>
        <form action={replyToNoteThread} encType="multipart/form-data" className="mt-4 space-y-3">
          <input type="hidden" name="thread_id" value={thread.id} />
          <textarea name="body" rows={4} required maxLength={5000} className="admin-input" placeholder="Write a reply..." />
          <div>
            <label className="admin-label" htmlFor="reply-attachments">Attachments (optional)</label>
            <input
              id="reply-attachments"
              name="attachments"
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
            />
            <p className="mt-1 text-xs text-muted">Up to 5 files per note, 10 MB total. PDF, images, Word, Excel, CSV, TXT or ZIP.</p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Send reply</button>
        </form>
      </section>
    </div>
  );
}
