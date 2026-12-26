"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/**
 * The brass line between the two systems (spec 0023.3, AC-M7): a real range
 * over the whole phone, so it is dragged from anywhere and moves with the
 * arrow keys. sections.css cuts the iPhone's side at `--ma-at`.
 */
export function SystemsLive({
  label,
  children,
}: {
  label: string;
  /** The phone with both screens, one over the other. */
  children: ReactNode;
}) {
  const [at, setAt] = useState(50);
  return (
    <div
      className="ma-compare"
      style={{ "--ma-at": at / 100 } as CSSProperties}
    >
      {children}
      <i aria-hidden="true" className="ma-rod" />
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        aria-label={label}
        onChange={(event) => setAt(Number(event.currentTarget.value))}
      />
      <i aria-hidden="true" className="ma-grip" />
    </div>
  );
}
