/**
 * Stands in when a slug route has nothing to prerender. It can never be a
 * real slug (the slug rule allows only a to z, digits and single hyphens),
 * so its path is a plain 404.
 */
export const noneSlug = "_none";

/**
 * `generateStaticParams` output for a `[slug]` route, never empty:
 * `cacheComponents` rejects an empty list at build time (spec 0008, AC-3).
 */
export function slugParams(
  slugs: readonly (string | null | undefined)[],
): { slug: string }[] {
  const list = slugs.filter((slug): slug is string => Boolean(slug));
  return list.length > 0
    ? list.map((slug) => ({ slug }))
    : [{ slug: noneSlug }];
}
