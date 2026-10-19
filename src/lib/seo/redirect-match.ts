import { isEdition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

// The redirect matcher (spec 0006, AC-13), pure and safe to import from the
// proxy: no Sanity, no cache. The server read lives in redirects.ts.

export interface RedirectEntry {
  from: string | null;
  exact: boolean | null;
  to: string | null;
  permanent: boolean | null;
}

/** How long a miss waits for the redirect list before the normal 404. */
export const redirectsTimeoutMs = 2000;

/** The `/api/redirects` body, narrowed at the boundary; anything else throws. */
export function parseRedirects(body: unknown): RedirectEntry[] {
  const list = (body as { redirects?: unknown } | null)?.redirects;
  if (!Array.isArray(list)) throw new Error("Unexpected redirect list shape.");
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  const flag = (value: unknown) => (typeof value === "boolean" ? value : null);
  return list.map((item: Record<string, unknown>) => ({
    from: text(item?.from),
    exact: flag(item?.exact),
    to: text(item?.to),
    permanent: flag(item?.permanent),
  }));
}

export interface RedirectMatch {
  /** Absolute URL on the request's origin, query string kept. */
  location: string;
  status: 307 | 308;
}

/** Percent decoded (raw when undecodable), Latin letters lowercased, one trailing slash removed. */
function normalize(path: string): string {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // An undecodable path is compared as it came.
  }
  const lower = decoded.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
  return lower.length > 1 && lower.endsWith("/") ? lower.slice(0, -1) : lower;
}

/** A path on this site: one leading slash, no backslash, so never another host. */
function isSitePath(target: string): boolean {
  return (
    target.startsWith("/") && !target.startsWith("//") && !target.includes("\\")
  );
}

/** The first complete entry of the given kind (a missing `exact` is off). */
function find(
  list: readonly RedirectEntry[],
  exact: boolean,
  path: string,
): RedirectEntry | undefined {
  return list.find(
    (entry) =>
      (entry.exact === true) === exact &&
      entry.from !== null &&
      entry.to !== null &&
      normalize(entry.from) === path,
  );
}

/**
 * The redirect for a path that would otherwise 404, or null. An exact entry
 * matches the whole path and wins; otherwise a non exact entry matches the
 * path after a valid edition and keeps that edition (`to` of `/` is the
 * edition home). The visitor's query is kept. Unsafe or self targets are
 * ignored and logged. One hop only: the target is never matched again.
 * Never throws.
 */
export function matchRedirect(
  list: readonly RedirectEntry[],
  url: URL,
): RedirectMatch | null {
  const path = normalize(url.pathname);

  let target: string | undefined;
  let entry = find(list, true, path);
  if (entry?.to) {
    target = entry.to;
  } else {
    const [, first, ...rest] = path.split("/");
    if (isEdition(first)) {
      const tail = rest.length > 0 ? `/${rest.join("/")}` : "";
      entry = tail ? find(list, false, tail) : undefined;
      if (entry?.to) {
        target = editionPath(first, entry.to === "/" ? "" : entry.to);
      }
    }
  }
  if (!entry || target === undefined) return null;

  if (!isSitePath(target)) {
    console.error(
      `Redirect from ${entry.from} ignored: ${target} is not a path on this site.`,
    );
    return null;
  }
  if (normalize(target) === path) {
    console.error(`Redirect from ${entry.from} ignored: it points to itself.`);
    return null;
  }

  // new URL percent encodes non Latin characters for the Location header.
  return {
    location: new URL(`${target}${url.search}`, url.origin).href,
    status: entry.permanent === false ? 307 : 308,
  };
}
