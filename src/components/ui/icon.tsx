import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/cn";

const sizes = { sm: 16, md: 20, lg: 24 } as const;

export interface IconProps {
  /** A Phosphor icon, from `@phosphor-icons/react/ssr` in server components. */
  icon: PhosphorIcon;
  /** Accessible name. Without it the icon is decoration and hidden. */
  label?: string;
  /** Points somewhere (an arrow), so it mirrors in RTL. */
  directional?: boolean;
  size?: keyof typeof sizes;
  className?: string;
}

export function Icon({
  icon: Glyph,
  label,
  directional = false,
  size = "md",
  className,
}: IconProps) {
  return (
    <Glyph
      size={sizes[size]}
      weight="regular"
      className={cn("shrink-0", directional && "rtl:-scale-x-100", className)}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    />
  );
}
