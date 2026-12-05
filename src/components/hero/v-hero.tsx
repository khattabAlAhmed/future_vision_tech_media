import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { VHeroCanvas } from "./v-hero-canvas";
import { VMark } from "./v-mark";

export interface VHeroProps {
  /**
   * The static image under the V, server rendered (a `SanityImage`, an
   * `AmbientVideo`, or a plain decorative box). It fills the hero; give it
   * no V of its own, VHero draws the V.
   */
  poster: ReactNode;
  /** Sizes and lays out the hero box (height, padding, grid). */
  className?: string;
  /** The hero text: the page's h1 and first lines, painted above the V. */
  children: ReactNode;
}

/**
 * The hero's one strong first moment (spec 0012). Three layers in one box:
 * the poster, the V, and the text. Everyone gets the poster and the flat V
 * in the server HTML; at the `full` motion level a canvas over them, loaded
 * on idle after load, flies the V's facets in from depth, tilts them with a
 * fine pointer and opens them apart as the hero scrolls away. The canvas
 * fills the V layer, which already exists, so nothing shifts, and it is
 * never the LCP element.
 */
export function VHero({ poster, className, children }: VHeroProps) {
  return (
    <div className={cn("group/vhero relative isolate", className)}>
      <div className="absolute inset-0 *:size-full *:object-cover">
        {poster}
      </div>
      <div
        aria-hidden="true"
        className="[container-type:size] pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
      >
        <VMark className="w-[min(72cqw,72cqh)] transition-opacity duration-(--motion-duration-reveal) ease-(--motion-ease-out) group-has-[[data-v3d=live]]/vhero:opacity-0 group-has-[[data-v3d=live]]/vhero:delay-[900ms]" />
        <VHeroCanvas />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
