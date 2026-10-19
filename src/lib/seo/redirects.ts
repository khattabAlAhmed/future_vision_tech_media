import "server-only";

import { notFound, permanentRedirect, redirect } from "next/navigation";

import { getSiteUrl } from "@/lib/site-url";
import { fetchSanity } from "@/sanity/lib/fetch";
import { redirectsQuery } from "@/sanity/lib/queries";

import {
  matchRedirect,
  redirectsTimeoutMs,
  type RedirectEntry,
  type RedirectMatch,
} from "./redirect-match";

export {
  matchRedirect,
  redirectsTimeoutMs,
  type RedirectEntry,
  type RedirectMatch,
} from "./redirect-match";

/** Every published redirect, cached and refreshed by the `redirect` tag. */
export function getRedirects(): Promise<RedirectEntry[]> {
  return fetchSanity({
    query: redirectsQuery,
    tags: ["redirect"],
    perspective: "published",
    stega: false,
  });
}

/** The redirect list, or a rejection after `redirectsTimeoutMs`. */
export function getRedirectsWithin(
  ms: number = redirectsTimeoutMs,
): Promise<RedirectEntry[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Redirect list took longer than ${ms} ms.`)),
      ms,
    );
  });
  return Promise.race([getRedirects(), timeout]).finally(() =>
    clearTimeout(timer),
  );
}

/**
 * The redirect for a URL that would otherwise 404, for route handlers. Never
 * throws: a slow or failed read logs and gives null, so the visitor gets the
 * normal 404.
 */
export async function findRedirect(url: URL): Promise<RedirectMatch | null> {
  try {
    return matchRedirect(await getRedirectsWithin(), url);
  } catch (error) {
    console.error(`Redirect check failed for ${url.pathname}`, error);
    return null;
  }
}

/**
 * For a dynamic page whose item is missing: follow a matching redirect, else
 * 404 (spec 0006, AC-13). Same placement rule as `notFound()`: call it
 * outside any `<Suspense>`. `pathname` comes from the page's own params. A
 * slow or failed read logs and gives the normal 404.
 */
export async function redirectOrNotFound(pathname: string): Promise<never> {
  const match = await findRedirect(new URL(pathname, getSiteUrl()));
  if (match) {
    const { pathname: path, search } = new URL(match.location);
    if (match.status === 308) permanentRedirect(`${path}${search}`);
    redirect(`${path}${search}`);
  }
  notFound();
}
