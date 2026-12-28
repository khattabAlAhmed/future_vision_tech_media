"use client";

import { useId, useRef } from "react";

import { Pattern } from "./drawings";
import { useGlass } from "./glass-provider";
import { identityVars } from "./parts";
import { fadeIn, useFade } from "./use-fade";

/** How wide one tile of the pattern is, in pixels. */
const tile = 84;

/** A band of the box's pattern, in the glass the visitor chose. */
export function BandLive() {
  const id = useId();
  const [{ identity }] = useGlass();
  const cover = useRef<SVGRectElement>(null);
  useFade(cover, identity.shape, fadeIn, 500);
  return (
    <svg className="bi-band" style={identityVars(identity)} aria-hidden>
      <defs>
        <Pattern id={id} shape={identity.shape} size={tile} />
      </defs>
      <rect ref={cover} width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
