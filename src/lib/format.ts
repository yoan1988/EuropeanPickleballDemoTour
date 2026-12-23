export function formatEventDate(
  startDate: string,
  endDate?: string | null,
  locale = "en-GB",
): string {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = endDate ? new Date(`${endDate}T00:00:00Z`) : null;
  if (Number.isNaN(start.getTime())) return startDate;

  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    timeZone: "UTC",
  });
  const month = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const year = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    timeZone: "UTC",
  });

  if (!end || Number.isNaN(end.getTime())) {
    return `${day.format(start)} ${month.format(start)} ${year.format(start)}`;
  }

  if (start.getTime() === end.getTime()) {
    return `${day.format(start)} ${month.format(start)} ${year.format(start)}`;
  }

  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();

  if (sameMonth) {
    return `${day.format(start)}–${day.format(end)} ${month.format(start)} ${year.format(start)}`;
  }
  if (sameYear) {
    return `${day.format(start)} ${month.format(start)} – ${day.format(end)} ${month.format(end)} ${year.format(end)}`;
  }
  return `${day.format(start)} ${month.format(start)} ${year.format(start)} – ${day.format(end)} ${month.format(end)} ${year.format(end)}`;
}

export function formatDateTime(value: string, locale = "en-GB"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDate(value: string, locale = "en-GB"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatCategory(category: string): string {
  switch (category) {
    case "PPA":
      return "PPA Tour";
    case "APP":
      return "APP Tour";
    case "OPEN":
      return "International Open";
    case "CLUB_DEMO":
      return "Club Demo";
    default:
      return category;
  }
}

export function formatMonthKey(key: string, locale = "en-GB"): string {
  const [year, month] = key.split("-").map(Number);
  if (!year || !month) return key;
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}
