import {
  bilingualNotFoundHeading,
  bilingualNotFoundLinks,
  bilingualNotFoundTitle,
} from "./bilingual-not-found";
import type { Edition } from "./editions";
import { notFoundPath } from "./paths";

// A real 404 with a server rendered body (spec 0003/0001). In-tree notFound()
// sends an empty shell on a production build, so the proxy and the catch-all
// route handler fetch a prerendered reserved page and return its HTML with
// status 404. Server code only (the proxy and route handlers import it).

/** Marks the internal fetch. A request carrying it never fetches again. */
export const internalHeader = "x-fv-not-found";

const notFoundHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "public, max-age=0, must-revalidate",
  Vary: "RSC, Next-Router-State-Tree, Next-Router-Prefetch",
} as const;

const fetchTimeoutMs = 3000;

const fallbackLinks = bilingualNotFoundLinks
  .map(
    ({ href, hrefLang, lang, label }) =>
      `<a href="${href}" hreflang="${hrefLang}"${lang ? ` lang="${lang}"` : ""}>${label}</a>`,
  )
  .join("");

/** Used when the reserved page cannot be fetched. Built only from constants. */
export const fallbackHtml = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${bilingualNotFoundTitle}</title><style>body{margin:0;font-family:system-ui,sans-serif}main{display:flex;flex-direction:column;justify-content:center;gap:1rem;max-width:48rem;min-height:100dvh;margin-inline:auto;padding-inline:1.5rem}h1{font-size:1.875rem}h1 span{display:block;margin-top:.5rem;font-size:1.5rem}p{display:flex;gap:1.5rem;font-size:1.25rem}</style></head><body><main><h1>${bilingualNotFoundHeading.ar}<span lang="en" dir="ltr">${bilingualNotFoundHeading.en}</span></h1><p>${fallbackLinks}</p></main></body></html>`;

function notFound(body: string | null): Response {
  return new Response(body, { status: 404, headers: notFoundHeaders });
}

export function fallbackResponse(request: Request): Response {
  return notFound(request.method === "HEAD" ? null : fallbackHtml);
}

function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return undefined;
}

// Only what a protected Vercel preview needs to let the fetch through. No
// other cookie, so draft mode never makes the reserved page dynamic. The
// proxy's redirect list fetch sends the same (spec 0006, AC-13).
export function internalHeaders(request: Request): Headers {
  const headers = new Headers({ [internalHeader]: "1" });
  const jwt = readCookie(request, "_vercel_jwt");
  if (jwt !== undefined) headers.set("cookie", `_vercel_jwt=${jwt}`);
  const bypass = request.headers.get("x-vercel-protection-bypass");
  if (bypass !== null) headers.set("x-vercel-protection-bypass", bypass);
  return headers;
}

/**
 * A 404 with the reserved not found page for `edition` (`null`: the
 * bilingual one). Never throws: any failure logs and returns the fallback.
 */
export async function notFoundResponse(
  request: Request,
  edition: Edition | null,
): Promise<Response> {
  if (request.method === "HEAD") return notFound(null);

  const target = new URL(notFoundPath(edition), new URL(request.url).origin);
  try {
    const response = await fetch(target, {
      cache: "no-store",
      redirect: "manual",
      headers: internalHeaders(request),
      signal: AbortSignal.timeout(fetchTimeoutMs),
    });
    if (response.status !== 200) {
      throw new Error(`Status ${response.status}`);
    }
    return notFound(await response.text());
  } catch (error) {
    console.error(`Not found page fetch failed for ${target.pathname}`, error);
    return notFound(fallbackHtml);
  }
}
