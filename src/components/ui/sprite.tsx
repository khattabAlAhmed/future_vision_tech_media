import { vViewBox } from "@/components/hero/v3d/geometry";
import { cn } from "@/lib/cn";

const sizes = {
  sm: "sprite-icon-sm",
  md: "sprite-icon-md",
  lg: "sprite-icon-lg",
} as const;

export type SpriteName =
  | "built"
  | "seen"
  | "chat"
  | "arrow-out"
  | "caret"
  | "list"
  | "sun"
  | "moon"
  | "whatsapp";

export const spriteId = (name: SpriteName | "logo") => `fv-${name}`;

/**
 * One icon of the shell, by reference to the drawing `ShellSprite` puts in
 * the page once (spec 0010, R-5): the header repeats its icons in the bar,
 * the menu and the island. Always decoration; the control carries the name.
 * Only for parts of the shell, which every page with a header has.
 */
export function SpriteIcon({
  name,
  size = "lg",
  className,
}: {
  name: SpriteName;
  /** 16, 20 or 24 CSS px, the same steps as `Icon`. */
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={cn(sizes[size], className)}>
      <use href={`#${spriteId(name)}`} />
    </svg>
  );
}

/** The logo from the shell's sprite; size it as `LogoMark`. Decoration too. */
export function SpriteLogo({ className }: { className?: string }) {
  const [, , width, height] = vViewBox.split(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={className}
    >
      <use href={`#${spriteId("logo")}`} />
    </svg>
  );
}
