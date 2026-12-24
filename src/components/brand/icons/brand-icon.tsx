import type { ServiceGlyph as ServiceGlyphName } from "@/lib/brand/glyph-names";
import { serviceGlyphsFor } from "@/lib/brand/glyph-names";

import { IconSvg, type IconBaseProps, type IconSize } from "./icon-svg";
import {
  iconShapes,
  pointingIcons,
  type IconName,
  type InterfaceIcon,
} from "./shapes";

export { iconSizes, type IconSize } from "./icon-svg";
export type { IconName } from "./shapes";

/** 16 px is for interface icons only: the rest carry more than it can show. */
export type BrandIconProps = IconBaseProps &
  (
    | { name: InterfaceIcon; size?: IconSize }
    | { name: IconName; size?: Exclude<IconSize, "xs"> }
  );

/**
 * One icon of the brand family (spec 0021.2): solid shapes on a 24 grid, the
 * main face in the text colour, one side of it in shade, and at most one
 * part in `--icon-accent` (the text colour where no site CSS loads, such as
 * the Studio, and inside a button). For the server and the Studio: a client
 * component takes `ControlIcon`, or the shell's sprite, instead.
 */
export function BrandIcon({
  name,
  mirror = pointingIcons.has(name),
  ...props
}: BrandIconProps) {
  return (
    <IconSvg name={name} shape={iconShapes[name]} mirror={mirror} {...props} />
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
