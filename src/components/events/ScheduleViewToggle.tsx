"use client";

import { useTransition } from "react";
import { CalendarDays, List } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buildScheduleHref, parseScheduleView } from "@/lib/event-schedule";

export default function ScheduleViewToggle({ className = "" }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const view = parseScheduleView(searchParams);
  const isCalendar = view === "calendar";

  const toggle = () => {
    const href = buildScheduleHref(pathname, searchParams, {
      view: isCalendar ? null : "calendar",
    });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isCalendar}
      className={`btn btn-secondary btn-sm shrink-0 ${className}`}
    >
      {isCalendar ? <List size={16} /> : <CalendarDays size={16} />}
      {isCalendar ? "List view" : "Calendar view"}
    </button>
  );
}
