import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getAdminEvent } from "@/lib/data";
import EventDetails from "@/components/admin/EventDetails";
import {
  EVENT_STATUS_BADGE_STYLES,
  EVENT_STATUS_LABELS,
  getEventDisplayStatus,
  getTodayIso,
  safeInternalReturn,
} from "@/lib/event-schedule";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Assigned event",
  robots: { index: false, follow: false },
};

export default async function StaffAssignedEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff) redirect("/admin/events");
  const { id } = await params;
  const query = await searchParams;
  const event = await getAdminEvent(id);
  if (!event || event.manager_staff_id !== context.staff.id) notFound();

  const todayIso = getTodayIso();
  const displayStatus = getEventDisplayStatus(event, todayIso);
  const backHref = safeInternalReturn(
    query.returnTo,
    ["/admin/events/propose"],
    "/admin/events/propose",
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to assigned events
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl font-800 uppercase text-navy">{event.title}</h1>
          <span
            className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] ${EVENT_STATUS_BADGE_STYLES[displayStatus]}`}
          >
            {EVENT_STATUS_LABELS[displayStatus]}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted">
          Read-only event details for an event assigned to you as event manager.
        </p>
      </div>
      <EventDetails event={event} todayIso={todayIso} />
    </div>
  );
}
