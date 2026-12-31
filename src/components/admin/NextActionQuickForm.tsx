"use client";

import { useState } from "react";
import { NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";

function isoDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export default function NextActionQuickForm({
  dateName,
  timeName,
  defaultDate,
  defaultTime,
  idPrefix,
}: {
  dateName: string;
  timeName: string;
  defaultDate: string;
  defaultTime: string;
  idPrefix: string;
}) {
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);

  return (
    <>
      <div>
        <label className="admin-label" htmlFor={`${idPrefix}-next-date`}>Next action date</label>
        <input
          id={`${idPrefix}-next-date`}
          name={dateName}
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="admin-input"
        />
        <div className="mt-1.5 flex flex-wrap gap-1">
          <button type="button" onClick={() => setDate(isoDate(0))} className="rounded-md border border-line px-2 py-1 text-[0.68rem] font-600 text-navy hover:bg-ice">Today</button>
          <button type="button" onClick={() => setDate(isoDate(1))} className="rounded-md border border-line px-2 py-1 text-[0.68rem] font-600 text-navy hover:bg-ice">Tomorrow</button>
          <button type="button" onClick={() => setDate(isoDate(7))} className="rounded-md border border-line px-2 py-1 text-[0.68rem] font-600 text-navy hover:bg-ice">+7 days</button>
          {date && (
            <button type="button" onClick={() => { setDate(""); setTime(""); }} className="rounded-md border border-line px-2 py-1 text-[0.68rem] font-600 text-muted hover:bg-ice">Clear</button>
          )}
        </div>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${idPrefix}-next-time`}>Next action time</label>
        <select
          id={`${idPrefix}-next-time`}
          name={timeName}
          value={time}
          onChange={(event) => setTime(event.target.value)}
          className="admin-input"
        >
          <option value="">No time</option>
          {NEXT_ACTION_TIME_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>
    </>
  );
}
