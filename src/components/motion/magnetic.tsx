"use client";

import { useEffect, useState, type ReactNode } from "react";

import { useFullLayer } from "./full-bridge";

/**
 * A small pull toward the pointer at full, with a fine pointer only (spec
 * 0005, piece defaults). Wrap one `Button` or link. Decorative: it adds no
 * element to the accessibility tree and never moves focus.
 */
export function Magnetic({
  strength = 0.3,
  children,
}: {
  /** A 0 to 1 share of the pointer offset, capped at 8px. */
  strength?: number;
  children: ReactNode;
}) {
  const [wrapper, setWrapper] = useState<HTMLElement | null>(null);
  const full = useFullLayer();

  useEffect(() => {
    if (!full || !wrapper) return;
    return full.magnetic(wrapper, strength);
  }, [full, wrapper, strength]);

  return (
    <span ref={setWrapper} className="inline-block">
      <span className="inline-block">{children}</span>
    </span>
  );
}
