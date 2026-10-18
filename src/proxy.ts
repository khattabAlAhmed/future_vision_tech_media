import { NextResponse, type NextRequest } from "next/server";

import { isEdition, locales, type Edition } from "@/lib/i18n/editions";
import { matchLocale } from "@/lib/i18n/accept-language";
import {
  internalHeader,
  notFoundResponse,
} from "@/lib/i18n/not-found-response";
import { classifyPath } from "@/lib/i18n/paths";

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

// Redirects `/` and the exact `/sa/en` typo (308 for every method, spec 0003
// AC-5), and answers a real 404 for an unknown first segment or a direct
// request for a reserved not found page (spec 0003/0001). Never rewrites.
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
    return notFoundResponse(request, path.edition);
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
    "/((?!(?:ar|en|sa|sa-en)(?:/|$)|_next/|_vercel/|__nextjs|api(?:/|$)|studio(?:/|$))[^.]+)",
  ],
};
