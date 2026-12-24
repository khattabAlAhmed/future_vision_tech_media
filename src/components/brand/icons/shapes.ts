// The icons (spec 0021.2): small solid objects that look cut from the same
// metal and glass as the big pictures. What makes them one family is their
// weight, the light from the upper left that leaves one side in shade, and
// clean cuts between the parts. No outline, and no shape repeated through
// the set: each icon has a silhouette of its own. shapes.test.ts checks it.

import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import { brandShapes } from "./shapes-brand";
import { interfaceShapes } from "./shapes-interface";
import { serviceShapes } from "./shapes-services";
import { topicShapes } from "./shapes-topics";

export type DoorIcon = "built" | "seen";
export type BrandActionIcon =
  | "play"
  | "pause"
  | "quote"
  | "arrow"
  | "arrow-out"
  | "email"
  | "phone"
  | "chat";
export type TopicIcon =
  "contract" | "payment" | "meetings" | "reply" | "remote";
export type InterfaceIcon =
  | "caret"
  | "menu"
  | "close"
  | "check"
  | "warning"
  | "sun"
  | "moon"
  | "volume"
  | "volume-off"
  | "expand"
  | "collapse"
  | "captions";
export type IconName =
  DoorIcon | BrandActionIcon | ServiceGlyph | TopicIcon | InterfaceIcon;

/**
 * One icon as SVG path data, each layer one path (spec 0021.2, AC-I1). Holes
 * follow the even odd rule, so parts of one layer never overlap.
 */
export interface IconShape {
  /** The lit side, in the text colour. */
  face: string;
  /** The side turned from the light: the same colour at 55%. */
  shade?: string;
  /** The one part in `--icon-accent`. It never carries meaning alone. */
  accent?: string;
}

/** The grid the icons are drawn on; the art stays between 1.5 and 22.5. */
export const ICON_GRID = 24;

export const iconShapes: Readonly<Record<IconName, IconShape>> = {
  ...brandShapes,
  ...serviceShapes,
  ...topicShapes,
  ...interfaceShapes,
};

export const iconNames = Object.keys(iconShapes) as IconName[];

export const doorIcons = [
  "built",
  "seen",
] as const satisfies readonly DoorIcon[];
export const brandIcons = (
  Object.keys(brandShapes) as (DoorIcon | BrandActionIcon)[]
).filter(
  (name): name is BrandActionIcon => name !== "built" && name !== "seen",
);
export const topicIcons = Object.keys(topicShapes) as TopicIcon[];
/** One flat tone, with no shade and no accent: they work at 16 px. */
export const interfaceIcons = Object.keys(interfaceShapes) as InterfaceIcon[];

/** Icons that point along the line of reading, so they mirror in Arabic. */
export const pointingIcons: ReadonlySet<IconName> = new Set<IconName>([
  "arrow",
  "arrow-out",
]);
