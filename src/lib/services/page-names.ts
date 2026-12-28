import type { Side } from "@/lib/nav/nav";

// The main service pages (spec 0023): the pages made for one service, by
// name, with the plain title the Studio shows. Shared by the schema and the
// site, so the stored value and the code never disagree. A page joins the
// list only when its code is finished (src/components/services/main-pages.ts).

export const servicePages = [
  { value: "web-development", title: "Web development", side: "built" },
  { value: "online-stores", title: "Online stores", side: "built" },
  { value: "mobile-apps", title: "Mobile apps", side: "built" },
  { value: "ai-agents", title: "AI agents", side: "built" },
  { value: "custom-systems", title: "Custom systems", side: "built" },
  { value: "brand-identity", title: "Brand identity", side: "seen" },
  { value: "video-production", title: "Video production", side: "seen" },
  { value: "social-media", title: "Social media", side: "seen" },
] as const satisfies readonly { value: string; title: string; side: Side }[];

export type ServicePageName = (typeof servicePages)[number]["value"];

/** The main pages a service of this side may use. */
export function servicePagesFor(side: string | null | undefined) {
  return servicePages.filter((page) => page.side === side);
}

/** Whether a stored name is one of the main pages, of either side. */
export const isServicePageName = (
  name: string | null | undefined,
): name is ServicePageName => servicePages.some((page) => page.value === name);

/**
 * The main page a service shows, or null for the shared page: an empty name,
 * an unknown one, or a page that belongs to the other side (AC-2). Both
 * values must be free of stega.
 */
export function servicePageFor(
  name: string | null | undefined,
  side: string | null | undefined,
): ServicePageName | null {
  return isServicePageName(name) &&
    servicePagesFor(side).some((page) => page.value === name)
    ? name
    : null;
}

/**
 * What the "Page" choice lists in the Studio: the side's own pages, plus the
 * stored one when it belongs to the other side. Without it the choice would
 * already look empty, and an editor who changed the side could not clear it.
 */
export function servicePageChoices(
  side: string | null | undefined,
  current: string | null | undefined,
) {
  return servicePages.filter(
    (page) => page.side === side || page.value === current,
  );
}
