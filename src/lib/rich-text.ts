const ALLOWED_TAGS = new Set([
  "b",
  "strong",
  "ul",
  "li",
  "br",
  "p",
  "div",
]);

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function sanitizeRichText(input: string): string {
  if (!input) return "";
  let html = input
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  html = html.replace(/<([a-zA-Z0-9]+)(?:\s[^>]*)?>/g, (_match, tagName) => {
    const tag = String(tagName).toLowerCase();
    return ALLOWED_TAGS.has(tag) ? `<${tag}>` : "";
  });
  html = html.replace(/<\/([a-zA-Z0-9]+)\s*>/g, (_match, tagName) => {
    const tag = String(tagName).toLowerCase();
    if (!ALLOWED_TAGS.has(tag) || tag === "br") return "";
    return `</${tag}>`;
  });
  html = html.replace(/<br\s*\/?>/gi, "<br>");
  return html.trim();
}

function decodeEntities(value: string): string {
  return value
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&#39;", "'");
}

export function richTextToPlain(input: string): string {
  const html = sanitizeRichText(input)
    .replace(/<br>/gi, "\n")
    .replace(/<\/(li|p|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  return decodeEntities(html)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function plainToEditorHtml(input: string): string {
  const trimmed = (input ?? "").trim();
  if (!trimmed) return "";
  if (/<(b|strong|ul|li|p|div|br)\b/i.test(trimmed)) {
    return sanitizeRichText(trimmed);
  }
  return escapeHtml(trimmed).replace(/\n/g, "<br>");
}

export function richTextForDisplay(input: string | null | undefined): string {
  if (!input || !input.trim()) return "";
  if (/<(b|strong|ul|li|p|div|br)\b/i.test(input)) {
    return sanitizeRichText(input);
  }
  return escapeHtml(input).replace(/\n/g, "<br>");
}

export function normalizeFeatureListHtml(input: string): string {
  const cleaned = sanitizeRichText(input);
  if (/<li\b/i.test(cleaned)) {
    return cleaned;
  }
  const plain = richTextToPlain(cleaned);
  if (!plain) return "";
  const lines = plain
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";
  return `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;
}
