import { canonicalPostSlug } from "@/lib/slug";
import { NextResponse, type NextRequest } from "next/server";

const legacyPostPathPattern = /^\/(\d{4})\/(\d{2})\/(\d{2})\/([^/]+?)(?:\.html)?\/?$/;
const legacyPaginationPattern = /^\/page\d+\/?$/;
const localizedPostPathPattern = /^\/(zh|en)\/posts\/([^/]+)$/;

const STATIC_LEGACY_REDIRECTS: Record<string, string> = {
  "/index.html": "/zh",
  "/posts": "/zh",
  "/posts/": "/zh",
  "/about.html": "/zh/about",
  "/feed.xml": "/rss.xml",
  "/atom.xml": "/rss.xml"
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const staticTarget = STATIC_LEGACY_REDIRECTS[pathname];
  if (staticTarget) {
    return redirectTo(request, staticTarget);
  }

  if (legacyPaginationPattern.test(pathname)) {
    return redirectTo(request, "/zh");
  }

  const localizedPostMatch = pathname.match(localizedPostPathPattern);
  if (localizedPostMatch) {
    const [, locale, rawSlug] = localizedPostMatch;
    const decodedSlug = safeDecodeURIComponent(rawSlug);
    const canonicalSlug = canonicalPostSlug(decodedSlug);
    const canonicalPath = `/${locale}/posts/${encodeURIComponent(canonicalSlug)}`;

    if (canonicalPath !== `/${locale}/posts/${encodeURIComponent(decodedSlug)}`) {
      return redirectTo(request, canonicalPath);
    }
  }

  const match = pathname.match(legacyPostPathPattern);
  if (match) {
    const slug = safeDecodeURIComponent(match[4]);
    return redirectTo(request, `/posts/${encodeURIComponent(canonicalPostSlug(slug))}`);
  }

  return NextResponse.next();
}

function redirectTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return NextResponse.redirect(url, 308);
}

function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
