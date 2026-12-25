import { formatShortDate } from "@/lib/format";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatActionTime(value?: string | null): string {
  if (!value) return "";
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${pad(minute)} ${suffix}`;
}

export const NEXT_ACTION_TIME_VALUES = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = (index % 2) * 30;
  return `${pad(hour)}:${pad(minute)}`;
});

export const NEXT_ACTION_TIME_OPTIONS = NEXT_ACTION_TIME_VALUES.map((value) => ({
  value,
  label: formatActionTime(value),
}));

export function isValidNextActionTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function formatNextAction(
  date?: string | null,
  time?: string | null,
): string {
  if (!date) return "";
  const base = formatShortDate(date);
  if (!time) return base;
  return `${base}, ${formatActionTime(time)}`;
}
