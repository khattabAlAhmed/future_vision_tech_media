import type { Locale } from "@/lib/i18n/editions";

// The art share images (spec 0020.4, AC-Y7): which pictures exist and where
// they live. `/api/share/[kind]` draws them; `pageMetadata()` links them when
// the CMS has no share image.

/**
 * Bump this when the art, a title or the brand name changes: the images are
 * cached for a year, so only a new URL reaches people.
 */
export const SHARE_ART_VERSION = 2;

/** `default`: the V and the name. `built` and `seen`: the door emblems. */
export const shareKinds = ["default", "built", "seen"] as const;
export type ShareKind = (typeof shareKinds)[number];

export function isShareKind(value: unknown): value is ShareKind {
  return shareKinds.some((kind) => kind === value);
}

/** The image's path and query, always with the version. */
export function shareArtPath(kind: ShareKind, locale: Locale): string {
  return `/api/share/${kind}?l=${locale}&v=${SHARE_ART_VERSION}`;
}
