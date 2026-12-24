import type { ServiceGlyph as ServiceGlyphName } from "@/lib/brand/glyph-names";
import { serviceGlyphsFor } from "@/lib/brand/glyph-names";
import { cn } from "@/lib/cn";

import {
  ICON_GRID,
  iconShapes,
  pointingIcons,
  type IconName,
  type InterfaceIcon,
} from "./shapes";

export type { IconName } from "./shapes";

/** Icon sizes in CSS px (spec 0021.2, AC-I4). */
export const iconSizes = { xs: 16, sm: 24, md: 32, lg: 48 } as const;
export type IconSize = keyof typeof iconSizes;

interface BaseProps {
  /** Accessible name. Without it the icon is decoration and hidden. */
  label?: string;
  /** Names the drawing, so the shell's sprite can show it by reference. */
  id?: string;
  /**
   * Mirrors in Arabic. The arrows do by themselves: pass false where
   * whoever shows the icon mirrors it. Pass true to a caret turned sideways.
   */
  mirror?: boolean;
  className?: string;
}

/** 16 px is for interface icons only: the rest carry more than it can show. */
export type BrandIconProps = BaseProps &
  (
    | { name: InterfaceIcon; size?: IconSize }
    | { name: IconName; size?: Exclude<IconSize, "xs"> }
  );

/**
 * One icon of the brand family (spec 0021.2): solid shapes on a 24 grid, the
 * main face in the text colour, one side of it in shade, and at most one
 * part in `--icon-accent` (the text colour where no site CSS loads, such as
 * the Studio, and inside a button). A server component with no client code,
 * so a client component or the Studio can use it too.
 */
export function BrandIcon({
  name,
  size = "sm",
  label,
  id,
  mirror = pointingIcons.has(name),
  className,
}: BrandIconProps) {
  const { face, shade, accent } = iconShapes[name];
  const px = iconSizes[size];
  return (
    <svg
      id={id}
      viewBox={`0 0 ${ICON_GRID} ${ICON_GRID}`}
      width={px}
      height={px}
      fill="currentColor"
      fillRule="evenodd"
      data-icon={name}
      className={cn(
        "shrink-0",
        // A caret is turned with `rotate`, which comes after `scale`: so
        // flipping it end to end first makes it point the other way.
        mirror && (name === "caret" ? "rtl:-scale-y-100" : "rtl:-scale-x-100"),
        className,
      )}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    >
      {shade ? <path d={shade} fillOpacity={0.55} /> : null}
      <path d={face} />
      {accent ? (
        <path d={accent} fill="var(--icon-accent, currentColor)" />
      ) : null}
    </svg>
  );
}

const services = new Set<string>([
  ...serviceGlyphsFor("built"),
  ...serviceGlyphsFor("seen"),
]);

const isService = (name: string | null | undefined): name is ServiceGlyphName =>
  Boolean(name && services.has(name));

/**
 * A service's icon, or its door's when it has none. A stored name that is
 * not a service icon (an old or mistyped value) also falls back to the door,
 * so a page never breaks on bad content.
 */
export function ServiceGlyph({
  glyph,
  side,
  size,
  className,
}: {
  glyph: string | null | undefined;
  side: "built" | "seen";
  size?: Exclude<IconSize, "xs">;
  className?: string;
}) {
  return (
    <BrandIcon
      name={isService(glyph) ? glyph : side}
      size={size}
      className={className}
    />
  );
}
