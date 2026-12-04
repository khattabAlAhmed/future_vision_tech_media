import type { Market } from "@/lib/i18n/editions";

// The one ordered list of fixed pages the site shell links to (spec 0009,
// AC-2). Services are not here: the doors and footer columns read them from
// Sanity. A page joins the header or footer by adding its entry when it
// ships; nav-contract.test.ts fails when an entry's page file is missing.

/** Where the item shows: the header (and the menu), the footer, or both. */
export type NavPlacement = "header" | "footer" | "both";

interface NavItemBase {
  /** Unique. `contact` also becomes the header CTA target (AC-7). */
  id: string;
  /** Key under `ui.shell.nav` in both dictionaries. */
  label: string;
  /** The page file under `app/(site)/[edition]/(pages)/`, e.g. `about/page.tsx`. */
  page: string;
  /** What follows the edition, e.g. `/about`. Unique. */
  path: string;
  /** Omitted means both markets. */
  markets?: readonly Market[];
  placement: NavPlacement;
}

export type NavItem =
  | (NavItemBase & { group: "company" | "legal" })
  /** A door's overview page (feature 11): the door name becomes its link (AC-5). */
  | (NavItemBase & { group: "door"; side: "built" | "seen" });

export type NavGroup = NavItem["group"];

// Grows as features 12 to 20 ship their pages. The brand link is home.
export const navItems: readonly NavItem[] = [
  {
    id: "built",
    label: "built",
    page: "built/page.tsx",
    path: "/built",
    placement: "header",
    group: "door",
    side: "built",
  },
  {
    id: "seen",
    label: "seen",
    page: "seen/page.tsx",
    path: "/seen",
    placement: "header",
    group: "door",
    side: "seen",
  },
];
