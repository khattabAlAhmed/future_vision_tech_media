import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Market } from "@/lib/i18n/editions";

// The SEO route registry (spec 0006): the one list of every indexable page.
// It feeds sitemap.xml and llms.txt. The Vitest guard (seo-contract.test.ts)
// fails when a page under (pages) is missing from it, or when an entry names
// a page file that does not exist.

export type SeoRoute =
  | {
      kind: "fixed";
      /** Page file under `(pages)`, for example `"page.tsx"`. */
      page: string;
      /** After the edition: `""` for home, `"/about"`. */
      path: string;
      /** Where the page exists. Default: both markets. */
      markets?: readonly Market[];
      /** Singleton `_id`s whose `_updatedAt` feeds `lastmod`. */
      lastModifiedIds: readonly string[];
      /** Listing pages: the newest visible document of these types. */
      lastModifiedTypes?: readonly string[];
      llmsLabel: keyof Dictionary["seo"]["llms"]["pages"];
      /**
       * A content `_type` the page lists: with no published, visible item of
       * it, the page does not exist (404) and is left out (spec 0013, AC-5).
       */
      requires?: string;
    }
  | {
      kind: "content";
      /** For example `"services/[slug]/page.tsx"`. */
      page: string;
      /** Sanity `_type`. */
      type: string;
      /** `localeString` field for llms.txt, for example `"title"`. */
      titleField: string;
      /** `localeString` or `localeText` field, for example `"summary"`. */
      summaryField: string;
      path: (slug: string) => string;
      llmsSection: keyof Dictionary["seo"]["llms"]["sections"];
    };

export const seoRoutes: readonly SeoRoute[] = [
  {
    kind: "fixed",
    page: "page.tsx",
    path: "",
    lastModifiedIds: ["siteSettings"],
    llmsLabel: "home",
  },
  {
    kind: "fixed",
    page: "built/page.tsx",
    path: "/built",
    lastModifiedIds: ["siteSettings"],
    lastModifiedTypes: ["service"],
    llmsLabel: "built",
  },
  {
    kind: "fixed",
    page: "seen/page.tsx",
    path: "/seen",
    lastModifiedIds: ["siteSettings"],
    lastModifiedTypes: ["service"],
    llmsLabel: "seen",
  },
  {
    kind: "fixed",
    page: "work/page.tsx",
    path: "/work",
    lastModifiedIds: ["siteSettings"],
    lastModifiedTypes: ["work"],
    llmsLabel: "work",
    requires: "work",
  },
  {
    kind: "fixed",
    page: "about/page.tsx",
    path: "/about",
    lastModifiedIds: ["siteSettings"],
    lastModifiedTypes: ["teamMember"],
    llmsLabel: "about",
    requires: "about",
  },
  {
    kind: "fixed",
    page: "contact/page.tsx",
    path: "/contact",
    lastModifiedIds: ["siteSettings"],
    llmsLabel: "contact",
  },
  {
    kind: "fixed",
    page: "gulf-clients/page.tsx",
    path: "/gulf-clients",
    lastModifiedIds: ["siteSettings"],
    llmsLabel: "gulf",
    requires: "gulf",
  },
  {
    kind: "content",
    page: "services/[slug]/page.tsx",
    type: "service",
    titleField: "title",
    summaryField: "summary",
    path: (slug) => `/services/${slug}`,
    llmsSection: "services",
  },
  {
    kind: "content",
    page: "work/[slug]/page.tsx",
    type: "work",
    titleField: "title",
    summaryField: "summary",
    path: (slug) => `/work/${slug}`,
    llmsSection: "work",
  },
];

/**
 * Whether a fixed page exists: always, or while what it requires is there,
 * either a list with items (`items.work`) or a flag (`present.about`).
 */
export function fixedRouteLive(
  route: Extract<SeoRoute, { kind: "fixed" }>,
  data: {
    items?: Readonly<Record<string, readonly unknown[] | undefined>>;
    present?: Readonly<Record<string, boolean | null | undefined>>;
  },
): boolean {
  const { requires } = route;
  if (requires === undefined) return true;
  return (
    data.present?.[requires] === true ||
    (data.items?.[requires]?.length ?? 0) > 0
  );
}

/** The `$ids` and `$types` params of `seoRoutesQuery`, from the registry. */
export function seoRoutesParams(routes: readonly SeoRoute[]): {
  ids: string[];
  types: string[];
} {
  const fixed = routes.filter((route) => route.kind === "fixed");
  return {
    ids: [...new Set(fixed.flatMap((route) => route.lastModifiedIds))],
    types: [
      ...new Set(fixed.flatMap((route) => route.lastModifiedTypes ?? [])),
    ],
  };
}

/** Every `_type` the sitemap and llms.txt read, so a publish refreshes them. */
export function seoRouteTags(routes: readonly SeoRoute[]): string[] {
  const types = routes.flatMap((route) =>
    route.kind === "content" ? [route.type] : (route.lastModifiedTypes ?? []),
  );
  return [...new Set(["siteSettings", ...types])];
}
