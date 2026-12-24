import { getLanguages } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

const INDEXNOW_KEY = "b7e4c9a2f6d84e1a9c3b5f7d2e8a4c61";

export function getIndexNowKey() {
  return INDEXNOW_KEY;
}

export async function notifyIndexNowPaths(paths: string[]): Promise<void> {
  try {
    const languages = await getLanguages();
    const urlList: string[] = [];
    for (const language of languages) {
      for (const path of paths) {
        const suffix = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
        urlList.push(`${SITE_URL}/${language.code}${suffix}`);
      }
    }
    if (urlList.length === 0) return;
    const key = getIndexNowKey();
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(SITE_URL).host,
        key,
        keyLocation: `${SITE_URL}/${key}.txt`,
        urlList: Array.from(new Set(urlList)).slice(0, 10000),
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("[indexnow] submission failed:", error);
  }
}
