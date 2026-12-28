import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

interface LangRow {
  code: string;
  locale: string;
  aliases: string[];
  is_default: boolean;
}

let languageCache: { expires: number; rows: LangRow[] } | null = null;

async function getLanguages(): Promise<LangRow[]> {
  if (languageCache && languageCache.expires > Date.now()) return languageCache.rows;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return [{ code: "en", locale: "en-GB", aliases: ["en"], is_default: true }];
  try {
    const response = await fetch(
      `${url}/rest/v1/languages?select=code,locale,aliases,is_default&is_active=eq.true&order=sort_order.asc`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error(response.statusText);
    const rows = (await response.json()) as LangRow[];
    languageCache = { expires: Date.now() + 5 * 60 * 1000, rows };
    return rows;
  } catch {
    return [{ code: "en", locale: "en-GB", aliases: ["en"], is_default: true }];
  }
}

function canonicalLocale(segment: string, languages: LangRow[]): string | null {
  const value = segment.trim().toLowerCase().replace(/_/g, "-");
  if (!value) return null;
  const exact = languages.find((language) => language.code.toLowerCase() === value);
  if (exact) return exact.code;
  const alias = languages.find(
    (language) =>
      language.locale?.toLowerCase() === value ||
      (language.aliases ?? []).some((item) => item.toLowerCase() === value),
  );
  return alias?.code ?? null;
}

function matchLocale(
  candidates: string[],
  languages: LangRow[],
): string | null {
  for (const candidate of candidates) {
    const normalized = candidate.trim().toLowerCase().replace(/_/g, "-");
    if (!normalized) continue;
    const parts = normalized.split("-");
    for (let length = parts.length; length >= 1; length -= 1) {
      const tag = parts.slice(0, length).join("-");
      const exact = languages.find((language) => language.code.toLowerCase() === tag);
      if (exact) return exact.code;
      const alias = languages.find((language) =>
        (language.aliases ?? []).some((item) => item.toLowerCase() === tag),
      );
      if (alias) return alias.code;
    }
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host")?.split(":")[0];
  if (host === "european-pickleball-demo-tour.vercel.app") {
    return NextResponse.redirect(
      new URL(`https://www.pickleballdemotour.com${pathname}${search}`),
      308,
    );
  }
  const isAdminOrPortal =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/brand-portal" ||
    pathname.startsWith("/brand-portal/");

  if (isAdminOrPortal) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return NextResponse.next();
    let response = NextResponse.next({ request });
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });
    await supabase.auth.getUser();
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return response;
  }

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.png" ||
    pathname === "/icon-192.png" ||
    pathname === "/icon-512.png" ||
    pathname === "/apple-icon.png" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/favicon.ico" ||
    (pathname.endsWith(".txt") && !pathname.startsWith("/_next")) ||
    pathname.startsWith("/api/")
  ) {
    return NextResponse.next();
  }

  const languages = await getLanguages();
  const firstSegment = pathname.split("/").filter(Boolean)[0] ?? "";
  const canonical = canonicalLocale(firstSegment, languages);
  if (canonical) {
    if (firstSegment !== canonical) {
      const rest = pathname.split("/").slice(2).join("/");
      const targetPath = `/${canonical}${rest ? `/${rest}` : ""}${search}`;
      const response = NextResponse.redirect(new URL(targetPath, request.url), 308);
      response.cookies.set("NEXT_LOCALE", canonical, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
      });
      return response;
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-locale", firstSegment);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    if (request.cookies.get("NEXT_LOCALE")?.value !== firstSegment) {
      response.cookies.set("NEXT_LOCALE", firstSegment, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
      });
    }
    return response;
  }

  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  const accepted = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((part) => part.trim().split(";")[0])
    .filter(Boolean);
  const candidates = [
    ...(cookieLocale ? [cookieLocale] : []),
    ...accepted,
  ];
  const defaultLocale =
    languages.find((language) => language.is_default)?.code ??
    languages[0]?.code ??
    "en";
  const target = matchLocale(candidates, languages) ?? defaultLocale;
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname === "/" ? `/${target}` : `/${target}${pathname}`;
  redirectUrl.search = search;
  const response = NextResponse.redirect(redirectUrl);
  if (!cookieLocale) {
    response.cookies.set("NEXT_LOCALE", target, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|icon-192.png|icon-512.png|apple-icon.png|images/|robots.txt|sitemap.xml|api/).*)",
  ],
};
