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
  /**
   * With a header placement: the markets whose header shows it. Omitted
   * means every market the item fits; the footer is not affected.
   */
  headerMarkets?: readonly Market[];
  /**
   * A content type the page lists: the item shows only while at least one
   * published, visible item of it exists (spec 0013, AC-5).
   */
  requires?: ContentType;
}

/** Content types a nav item can depend on. */
export type ContentType = "work" | "about" | "gulf";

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
  {
    id: "work",
    label: "work",
    page: "work/page.tsx",
    path: "/work",
    placement: "both",
    group: "company",
    requires: "work",
  },
  {
    id: "about",
    label: "about",
    page: "about/page.tsx",
    path: "/about",
    placement: "both",
    group: "company",
    requires: "about",
  },
  {
    id: "contact",
    label: "contact",
    page: "contact/page.tsx",
    path: "/contact",
    placement: "footer",
    group: "company",
  },
  {
    id: "gulf",
    label: "gulf",
    page: "gulf-clients/page.tsx",
    path: "/gulf-clients",
    placement: "both",
    headerMarkets: ["sa"],
    group: "company",
    requires: "gulf",
  },
];
