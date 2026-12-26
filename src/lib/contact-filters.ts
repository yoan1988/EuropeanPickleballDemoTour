import type { ContactDirectoryRow } from "@/lib/admin-crm";
import { buildCsv } from "@/lib/csv";

export type ContactTab = "all" | "player" | "brand" | "club" | "tester";

export interface ContactWorkspaceFilters {
  tab: ContactTab;
  q: string;
  from: string;
  to: string;
  region: string;
  country: string;
  status: string;
  assigned: string;
  locale: string;
  channel: string;
  website: "" | "yes" | "no";
  instagram: "" | "yes" | "no";
  tiktok: "" | "yes" | "no";
  participantsMin: string;
  participantsMax: string;
  preferredDates: string;
  organization: string;
  testerBrandIds: string[];
  testerEvent: string;
  testerHasPhone: "" | "yes" | "no";
  testerConsent: "" | "yes" | "no";
  sort: "newest" | "oldest" | "name";
}

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function toArray(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return Array.from(new Set(value.filter(Boolean)));
  return value ? [value] : [];
}

function yesNo(value: string): "" | "yes" | "no" {
  return value === "yes" || value === "no" ? value : "";
}

function dateOnly(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function digits(value: string): string {
  return /^\d{1,9}$/.test(value) ? value : "";
}

export function parseContactFilters(params: SearchParamsRecord): ContactWorkspaceFilters {
  const rawTab = first(params.tab);
  const legacyType = first(params.ctype) || first(params.type);
  const legacyView = first(params.view);
  const tab: ContactTab =
    ["all", "player", "brand", "club", "tester"].includes(rawTab)
      ? (rawTab as ContactTab)
      : legacyView === "tester" || legacyType === "tester"
        ? "tester"
        : ["player", "brand", "club"].includes(legacyType)
          ? (legacyType as ContactTab)
          : "all";
  const status = first(params.status);
  const assigned = first(params.assigned);
  const channel = first(params.channel);
  const sort = first(params.sort);
  return {
    tab,
    q: first(params.q).trim(),
    from: dateOnly(first(params.from)),
    to: dateOnly(first(params.to)),
    region: first(params.region).trim(),
    country: first(params.country).trim(),
    status: ["new", "in_progress", "done", "archived"].includes(status) ? status : "",
    assigned:
      assigned === "admin_only" || /^[0-9a-f-]{36}$/i.test(assigned) ? assigned : "",
    locale: first(params.locale).trim(),
    channel: ["phone", "whatsapp", "wechat", "zalo"].includes(channel) ? channel : "",
    website: yesNo(first(params.website)),
    instagram: yesNo(first(params.instagram)),
    tiktok: yesNo(first(params.tiktok)),
    participantsMin: digits(first(params.min) || first(params.participants_min)),
    participantsMax: digits(first(params.max) || first(params.participants_max)),
    preferredDates: first(params.preferred_dates).trim(),
    organization: first(params.organization).trim(),
    testerBrandIds: toArray(params.brand),
    testerEvent: first(params.event).trim(),
    testerHasPhone: yesNo(first(params.has_phone)),
    testerConsent: yesNo(first(params.consent)),
    sort: sort === "oldest" || sort === "name" ? sort : "newest",
  };
}

export function contactFiltersFromURLSearchParams(params: URLSearchParams): ContactWorkspaceFilters {
  const record: SearchParamsRecord = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    record[key] = values.length > 1 ? values : values[0] ?? "";
  }
  return parseContactFilters(record);
}

export function contactFiltersToQuery(filters: ContactWorkspaceFilters): string {
  const params = new URLSearchParams();
  if (filters.tab !== "all") params.set("tab", filters.tab);
  if (filters.q) params.set("q", filters.q);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.region) params.set("region", filters.region);
  if (filters.country) params.set("country", filters.country);
  if (filters.status) params.set("status", filters.status);
  if (filters.assigned) params.set("assigned", filters.assigned);
  if (filters.locale) params.set("locale", filters.locale);
  if (filters.channel) params.set("channel", filters.channel);
  if (filters.website) params.set("website", filters.website);
  if (filters.instagram) params.set("instagram", filters.instagram);
  if (filters.tiktok) params.set("tiktok", filters.tiktok);
  if (filters.participantsMin) params.set("min", filters.participantsMin);
  if (filters.participantsMax) params.set("max", filters.participantsMax);
  if (filters.preferredDates) params.set("preferred_dates", filters.preferredDates);
  if (filters.organization) params.set("organization", filters.organization);
  for (const id of filters.testerBrandIds) params.append("brand", id);
  if (filters.testerEvent) params.set("event", filters.testerEvent);
  if (filters.testerHasPhone) params.set("has_phone", filters.testerHasPhone);
  if (filters.testerConsent) params.set("consent", filters.testerConsent);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return params.toString();
}

function present(value: string | null | undefined): boolean {
  return Boolean(value && value.trim());
}

function matchesPresence(
  value: string | null | undefined,
  filter: "" | "yes" | "no",
): boolean {
  if (!filter) return true;
  return filter === "yes" ? present(value) : !present(value);
}

export function filterContactRows(
  rows: ContactDirectoryRow[],
  filters: ContactWorkspaceFilters,
  brandNameById: Map<string, string>,
): ContactDirectoryRow[] {
  const query = filters.q.toLowerCase();
  const selectedBrands = new Set(filters.testerBrandIds);
  const testerOnlyFilter =
    Boolean(filters.testerEvent) ||
    Boolean(filters.testerHasPhone) ||
    Boolean(filters.testerConsent) ||
    selectedBrands.size > 0;
  const minParticipants = filters.participantsMin ? Number(filters.participantsMin) : null;
  const maxParticipants = filters.participantsMax ? Number(filters.participantsMax) : null;

  const filtered = rows.filter((row) => {
    if (filters.tab === "player" && !(row.source === "enquiry" && row.type === "player")) return false;
    if (filters.tab === "brand" && !(row.source === "enquiry" && row.type === "brand")) return false;
    if (filters.tab === "club" && !(row.source === "enquiry" && row.type === "club")) return false;
    if (filters.tab === "tester" && row.source !== "tester") return false;

    if (filters.status) {
      if (row.source !== "enquiry" || row.status !== filters.status) return false;
    }
    if (filters.assigned) {
      if (row.source !== "enquiry") return false;
      if (filters.assigned === "admin_only") {
        if (row.assigned_staff_id) return false;
      } else if (row.assigned_staff_id !== filters.assigned) {
        return false;
      }
    }
    if (filters.region === "__none__") {
      if (row.region) return false;
    } else if (filters.region && row.region !== filters.region) {
      return false;
    }
    if (filters.country === "__none__") {
      if (present(row.country)) return false;
    } else if (filters.country && row.country !== filters.country) return false;
    const createdDate = row.created_at.slice(0, 10);
    if (filters.from && createdDate < filters.from) return false;
    if (filters.to && createdDate > filters.to) return false;
    if (filters.locale && (row.locale ?? "en") !== filters.locale) return false;

    if (filters.channel) {
      const value =
        filters.channel === "phone"
          ? row.phone
          : filters.channel === "whatsapp"
            ? row.whatsapp
            : filters.channel === "wechat"
              ? row.wechat
              : row.zalo;
      if (!present(value)) return false;
    }
    if (!matchesPresence(row.website, filters.website)) return false;
    if (!matchesPresence(row.instagram, filters.instagram)) return false;
    if (!matchesPresence(row.tiktok, filters.tiktok)) return false;

    if (minParticipants !== null) {
      if (row.estimated_participants === null || row.estimated_participants < minParticipants) return false;
    }
    if (maxParticipants !== null) {
      if (row.estimated_participants === null || row.estimated_participants > maxParticipants) return false;
    }
    if (filters.preferredDates) {
      if (!(row.preferred_dates ?? "").toLowerCase().includes(filters.preferredDates.toLowerCase())) return false;
    }
    if (filters.organization) {
      if (!(row.organization ?? "").toLowerCase().includes(filters.organization.toLowerCase())) return false;
    }

    if (testerOnlyFilter) {
      if (row.source !== "tester") return false;
      if (selectedBrands.size > 0 && !(row.brand_ids ?? []).some((id) => selectedBrands.has(id))) return false;
      if (filters.testerEvent === "__none__") {
        if (row.event_id) return false;
      } else if (filters.testerEvent === "__upcoming__" || filters.testerEvent === "__completed__") {
        if (row.event_status !== filters.testerEvent.slice(2, -2)) return false;
      } else if (filters.testerEvent && row.event_id !== filters.testerEvent) {
        return false;
      }
      if (filters.testerHasPhone === "yes" && !present(row.phone)) return false;
      if (filters.testerHasPhone === "no" && present(row.phone)) return false;
      if (filters.testerConsent === "yes" && !row.consent_marketing) return false;
      if (filters.testerConsent === "no" && row.consent_marketing) return false;
    }

    if (query) {
      const haystack = [
        row.contact_name,
        row.email,
        row.phone ?? "",
        row.whatsapp ?? "",
        row.wechat ?? "",
        row.zalo ?? "",
        row.organization ?? "",
        row.role_title ?? "",
        row.city ?? "",
        row.country ?? "",
        row.region ?? "",
        row.website ?? "",
        row.instagram ?? "",
        row.tiktok ?? "",
        row.preferred_dates ?? "",
        row.event_title ?? "",
        row.type,
        row.source,
        ...(row.brand_ids ?? []).map((id) => brandNameById.get(id) ?? id),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (filters.sort === "oldest") {
    sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else if (filters.sort === "name") {
    sorted.sort((a, b) => a.contact_name.localeCompare(b.contact_name));
  } else {
    sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return sorted;
}

function enquiryColumns(row: ContactDirectoryRow, regionNames: Record<string, string>, staffEmailById: Map<string, string>): unknown[] {
  return [
    row.id,
    row.type,
    row.status ?? "",
    row.contact_name,
    row.email,
    row.phone ?? "",
    row.whatsapp ?? "",
    row.wechat ?? "",
    row.zalo ?? "",
    row.organization ?? "",
    row.role_title ?? "",
    row.region ? regionNames[row.region] ?? row.region : "",
    row.country ?? "",
    row.city ?? "",
    row.website ?? "",
    row.instagram ?? "",
    row.tiktok ?? "",
    row.locale ?? "en",
    row.assigned_staff_id ? staffEmailById.get(row.assigned_staff_id) ?? row.assigned_staff_id : "Admin only",
    row.next_action_date ?? "",
    row.preferred_dates ?? "",
    row.estimated_participants ?? "",
    row.source,
    row.created_at,
  ];
}

const ENQUIRY_HEADER = [
  "ID",
  "Type",
  "Status",
  "Contact name",
  "Email",
  "Phone",
  "WhatsApp",
  "WeChat",
  "Zalo",
  "Organization",
  "Role / position",
  "Region",
  "Country",
  "City",
  "Website",
  "Instagram",
  "TikTok",
  "Language",
  "Assigned to",
  "Next action date",
  "Preferred dates",
  "Estimated participants",
  "Source",
  "Created at",
];

export function buildContactsCsv(
  rows: ContactDirectoryRow[],
  filters: ContactWorkspaceFilters,
  options: {
    brandNameById: Map<string, string>;
    regionNames: Record<string, string>;
    staffEmailById: Map<string, string>;
  },
): string {
  const { brandNameById, regionNames, staffEmailById } = options;
  if (filters.tab === "tester") {
    const csvRows: unknown[][] = [[
      "ID",
      "Full name",
      "Email",
      "Phone",
      "Region",
      "Country",
      "City",
      "Brands tested",
      "Event",
      "Event date",
      "Event status",
      "Event city",
      "Event country",
      "Language",
      "Marketing consent",
      "Consent at",
      "Submitted at",
    ]];
    for (const row of rows) {
      csvRows.push([
        row.id,
        row.contact_name,
        row.email,
        row.phone ?? "",
        row.region ? regionNames[row.region] ?? row.region : "",
        row.country ?? "",
        row.city ?? "",
        (row.brand_ids ?? []).map((id) => brandNameById.get(id) ?? id).join("; "),
        row.event_title ?? "",
        row.event_start_date ?? "",
        row.event_status ?? "",
        row.event_city ?? "",
        row.event_country ?? "",
        row.locale ?? "en",
        row.consent_marketing ? "Yes" : "No",
        row.consent_at ?? "",
        row.created_at,
      ]);
    }
    return buildCsv(csvRows);
  }
  if (filters.tab !== "all") {
    return buildCsv([ENQUIRY_HEADER, ...rows.map((row) => enquiryColumns(row, regionNames, staffEmailById))]);
  }
  const header = [
    "ID",
    "Type",
    "Source",
    "Status",
    "Contact name",
    "Email",
    "Phone",
    "WhatsApp",
    "WeChat",
    "Zalo",
    "Organization",
    "Role / position",
    "Region",
    "Country",
    "City",
    "Language",
    "Assigned to",
    "Next action date",
    "Preferred dates",
    "Estimated participants",
    "Website",
    "Instagram",
    "TikTok",
    "Brands tested",
    "Event",
    "Event date",
    "Event status",
    "Marketing consent",
    "Consent at",
    "Created at",
  ];
  const csvRows: unknown[][] = [header];
  for (const row of rows) {
    const isTester = row.source === "tester";
    csvRows.push([
      row.id,
      row.type,
      row.source,
      isTester ? "" : row.status ?? "",
      row.contact_name,
      row.email,
      row.phone ?? "",
      row.whatsapp ?? "",
      row.wechat ?? "",
      row.zalo ?? "",
      row.organization ?? "",
      row.role_title ?? "",
      row.region ? regionNames[row.region] ?? row.region : "",
      row.country ?? "",
      row.city ?? "",
      row.locale ?? "en",
      isTester
        ? "Region scoped"
        : row.assigned_staff_id
          ? staffEmailById.get(row.assigned_staff_id) ?? row.assigned_staff_id
          : "Admin only",
      row.next_action_date ?? "",
      row.preferred_dates ?? "",
      row.estimated_participants ?? "",
      row.website ?? "",
      row.instagram ?? "",
      row.tiktok ?? "",
      isTester ? (row.brand_ids ?? []).map((id) => brandNameById.get(id) ?? id).join("; ") : "",
      isTester ? row.event_title ?? "" : "",
      isTester ? row.event_start_date ?? "" : "",
      isTester ? row.event_status ?? "" : "",
      isTester ? (row.consent_marketing ? "Yes" : "No") : "",
      isTester ? row.consent_at ?? "" : "",
      row.created_at,
    ]);
  }
  return buildCsv(csvRows);
}
