export interface BrandAthlete {
  id: string;
  name: string;
  photo_url: string;
  instagram: string;
}

export const MAX_BRAND_ATHLETES = 12;

export function normalizeInstagramHandle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
      value = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      return null;
    }
  }
  value = value.replace(/^@+/, "").split(/[/?#]/)[0]?.trim() ?? "";
  if (!/^[A-Za-z0-9._]{1,30}$/.test(value)) return null;
  if (value.includes("..")) return null;
  return value;
}

export function normalizeAthletes(value: unknown): BrandAthlete[] {
  if (!Array.isArray(value)) return [];
  const result: BrandAthlete[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim().slice(0, 120) : "";
    const photoUrl = typeof row.photo_url === "string" ? row.photo_url.trim() : "";
    const instagram = normalizeInstagramHandle(row.instagram);
    const id = typeof row.id === "string" && row.id.trim() ? row.id.trim() : "";
    if (!name || !photoUrl || !instagram) continue;
    result.push({
      id: id || crypto.randomUUID(),
      name,
      photo_url: photoUrl,
      instagram,
    });
    if (result.length >= MAX_BRAND_ATHLETES) break;
  }
  return result;
}

export function instagramUrl(handle: string): string {
  return `https://www.instagram.com/${encodeURIComponent(handle.replace(/^@+/, ""))}/`;
}
