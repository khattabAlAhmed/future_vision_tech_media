import { NextResponse, type NextRequest } from "next/server";

import { isEdition, locales, type Edition } from "@/lib/i18n/editions";
import { matchLocale } from "@/lib/i18n/accept-language";
import {
  internalHeader,
  internalHeaders,
  notFoundResponse,
} from "@/lib/i18n/not-found-response";
import { classifyPath } from "@/lib/i18n/paths";
import {
  matchRedirect,
  parseRedirects,
  redirectsTimeoutMs,
  type RedirectMatch,
} from "@/lib/seo/redirect-match";

// The bare domain: the remembered edition, else the browser language, else
// Arabic. Never reads location (spec 0003, AC-4).
function redirectHome(request: NextRequest): Response {
  const remembered = request.cookies.get("fv_edition")?.value;
  const edition: Edition = isEdition(remembered)
    ? remembered
    : (matchLocale(request.headers.get("accept-language"), locales) ?? "ar");

  const url = request.nextUrl.clone();
  url.pathname = `/${edition}`;
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

// The redirect for a path with no edition (spec 0006, AC-13). The list comes
// from an internal fetch of /api/redirects, which the matcher skips. Never
// throws: a slow or failed read logs and gives the normal 404.
async function findRedirect(
  request: NextRequest,
): Promise<RedirectMatch | null> {
  try {
    const response = await fetch(
      new URL("/api/redirects", request.nextUrl.origin),
      {
        cache: "no-store",
        redirect: "manual",
        headers: internalHeaders(request),
        signal: AbortSignal.timeout(redirectsTimeoutMs),
      },
    );
    if (response.status !== 200) throw new Error(`Status ${response.status}`);
    return matchRedirect(
      parseRedirects(await response.json()),
      request.nextUrl,
    );
  } catch (error) {
    console.error(
      `Redirect check failed for ${request.nextUrl.pathname}`,
      error,
    );
    return null;
  }
}

// Redirects `/` and the exact `/sa/en` typo (308 for every method, spec 0003
// AC-5), and answers a real 404 for an unknown first segment or a direct
// request for a reserved not found page (spec 0003/0001), unless a redirect
// matches a path with no edition (spec 0006). Never rewrites.
export async function proxy(request: NextRequest): Promise<Response> {
  const path = classifyPath(
    request.nextUrl.pathname,
    request.headers.has(internalHeader),
  );
  if (path.kind === "home") return redirectHome(request);
  if (path.kind === "redirect") {
    const url = request.nextUrl.clone();
    url.pathname = path.pathname;
    return NextResponse.redirect(url, 308);
  }
  if (
    path.kind === "not-found" &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    if (path.edition !== null) return notFoundResponse(request, path.edition);
    // Both fetches start together, so a miss waits for one round trip.
    const notFoundPage = notFoundResponse(request, null);
    const match = await findRedirect(request);
    if (match) return NextResponse.redirect(match.location, match.status);
    return notFoundPage;
  }
  return NextResponse.next();
}

// Valid edition pages never run the proxy, so they stay cached at the edge.
// `/sa/en/:path*` is the one exception, for the typo redirect; `classifyPath`
// decides its casing. The edition list must equal `editionKeys` (checked in
// proxy.test.ts). Add any new root path without a dot to the exclusions, or
// it 404s.
export const config = {
  matcher: [
    "/",
    "/sa/en/:path*",
    "/:edition/not-found/:rest*",
    "/((?!(?:ar|en|sa|sa-en)(?:/|$)|_next/|_vercel/|__nextjs|api(?:/|$)|studio(?:/|$)|icon(?:/|$)|apple-icon$)[^.]+)",
  ],
};
