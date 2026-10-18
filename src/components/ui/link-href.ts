// How Button and TextLink treat an href (spec 0004): internal paths use
// next/link, everything else a plain <a>, and `""` or `"#"` is a bug.

export type HrefKind = "internal" | "plain" | "invalid";

export function hrefKind(href: string): HrefKind {
  const value = href.trim();
  if (value === "" || value === "#") return "invalid";
  return value.startsWith("/") && !value.startsWith("//")
    ? "internal"
    : "plain";
}

/**
 * Throws in development so an empty or `#` link is caught while building;
 * elsewhere logs it, and the caller renders its label as plain text.
 */
export function reportInvalidHref(component: string, href: string): void {
  const message = `${component} got href ${JSON.stringify(href)}. Links never point to "#" or nowhere; pass a real URL or no href.`;
  if (process.env.NODE_ENV === "development") throw new Error(message);
  console.error(message);
}
