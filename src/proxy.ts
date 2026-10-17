import { NextResponse, type NextRequest } from "next/server";

import { isEdition, locales, type Edition } from "@/lib/i18n/editions";
import { matchLocale } from "@/lib/i18n/accept-language";

// Answers the bare domain only: the remembered edition, else the browser
// language, else Arabic. Never reads location (spec 0003, AC-4).
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname !== "/") return NextResponse.next();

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

export const config = { matcher: "/" };
