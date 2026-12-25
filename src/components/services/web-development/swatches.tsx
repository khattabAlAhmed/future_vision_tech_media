"use client";

import { grounds, type Ground } from "./page-state";
import type { GroundNames } from "./words";

/** The three grounds of the picture, as buttons. */
export function Swatches({
  label,
  names,
  value,
  onPick,
}: {
  label: string;
  names: GroundNames;
  value: Ground;
  onPick: (ground: Ground) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {grounds.map((ground) => (
        <button
          key={ground}
          type="button"
          className="web-swatch"
          data-ground={ground}
          aria-label={names[ground]}
          aria-pressed={ground === value}
          onClick={() => onPick(ground)}
        />
      ))}
    </div>
  );
}
