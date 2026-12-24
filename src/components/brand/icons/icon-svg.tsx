import { cn } from "@/lib/cn";

import { ICON_GRID } from "./draw";
import type { IconName, IconShape } from "./shapes";

/** Icon sizes in CSS px (spec 0021.2, AC-I4). */
export const iconSizes = { xs: 16, sm: 24, md: 32, lg: 48 } as const;
export type IconSize = keyof typeof iconSizes;

export interface IconBaseProps {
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

/**
 * How every icon is drawn (spec 0021.2, AC-I1), given its shape. It holds no
 * shapes itself, so each of `BrandIcon` (all of them) and `ControlIcon` (the
 * controls only) brings just its own set into the code that uses it.
 */
export function IconSvg({
  name,
  shape: { face, shade, accent },
  size = "sm",
  label,
  id,
  mirror = false,
  className,
}: IconBaseProps & { name: IconName; shape: IconShape; size?: IconSize }) {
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
