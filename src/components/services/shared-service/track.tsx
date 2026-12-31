import type { ChangeEvent } from "react";

import type { Side } from "@/lib/nav/nav";

import { withVars } from "./parts";

/** The lamps of the glass row, one after the other. */
const glass = ["coral", "amber", "turquoise", "teal"] as const;

/** One stage of the track: a cell in the brass rail, or a piece of glass. */
function Piece({ side, position }: { side: Side; position: number }) {
  const place = withVars({ "--k": position });
  return side === "seen" ? (
    <i className="sv-glass" style={place}>
      <i className="sv-lit" data-glass={glass[position % glass.length]} />
    </i>
  ) : (
    <i className="sv-cell" style={place}>
      <i className="sv-lit" />
      <i className="sv-pin" />
    </i>
  );
}

/**
 * The track (AC-I5, AC-I10): a brass rail with a turning wheel for Built, a
 * row of coloured glass with a brass runner for Seen. What is drawn is for the
 * eye and the hand; the range over it is what a keyboard and a screen reader
 * use. stage-engine.ts moves the handle and lights the pieces.
 */
export function Track({
  side,
  count,
  stage,
  name,
  now,
  onPick,
}: {
  side: Side;
  count: number;
  stage: number;
  name: string;
  /** The stage in words: its number, how many there are, and its title. */
  now: string;
  onPick: (stage: number) => void;
}) {
  return (
    <div className="sv-track" style={withVars({ "--n": count })}>
      <div className="sv-made" aria-hidden="true">
        {side === "built" ? <i className="sv-rail" /> : null}
        {Array.from({ length: count }, (_, i) => (
          <Piece key={i} side={side} position={i} />
        ))}
        <i className="sv-carry">
          <i className="sv-grip" />
        </i>
      </div>
      <input
        type="range"
        min={1}
        max={count}
        step={1}
        value={stage}
        aria-label={name}
        aria-valuetext={now}
        autoComplete="off"
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          onPick(event.currentTarget.valueAsNumber)
        }
      />
    </div>
  );
}
