import { svgPoints, vFacets, vViewBox } from "@/components/hero/v3d/geometry";
import { isEdition } from "@/lib/i18n/editions";

// The door crossings (spec 0019, AC-5): which door a path belongs to, and
// which crossing a page change plays. Pure, so the client transition and the
// tests share it.

export type Door = "built" | "seen";
export type SlugDoors = Readonly<Record<string, Door>>;

/** The door of a public pathname, or `null` for a shared page. */
export function doorOfPath(
  pathname: string,
  slugDoors: SlugDoors,
): Door | null {
  const [edition, section, slug, ...rest] = pathname
    .split(/[?#]/, 1)[0]!
    .split("/")
    .filter(Boolean);
  if (!edition || !isEdition(edition)) return null;
  if ((section === "built" || section === "seen") && !slug) return section;
  if (section === "services" && slug && rest.length === 0) {
    return slugDoors[slug] ?? null;
  }
  return null;
}

/**
 * The crossing into `to` from `from`: the door's own crossing when the
 * visitor enters a door from outside it, else `null` (the shared crossfade).
 */
export function crossingFor(from: Door | null, to: Door | null): Door | null {
  return to !== null && from !== to ? to : null;
}

/** The slug to door map, from the shell's services split by door. */
export function slugDoorsOf(services: {
  built: readonly { slug: string }[];
  seen: readonly { slug: string }[];
}): Record<string, Door> {
  return Object.fromEntries([
    ...services.built.map(({ slug }) => [slug, "built"] as const),
    ...services.seen.map(({ slug }) => [slug, "seen"] as const),
  ]);
}

/**
 * One mask image per V facet (in `vFacets` order), each the facet alone in
 * the logo's own viewBox, so the four stacked at one size and position draw
 * the whole V. Set as `--door-facet-1` to `--door-facet-4` on <html>, which
 * the view transition pseudo elements inherit.
 */
export function doorFacetMasks(): Record<`--door-facet-${number}`, string> {
  return Object.fromEntries(
    vFacets.map((facet, index) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vViewBox}"><polygon points="${svgPoints(facet)}"/></svg>`;
      return [
        `--door-facet-${index + 1}`,
        `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
      ];
    }),
  );
}
