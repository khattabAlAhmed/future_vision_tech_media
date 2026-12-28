import { memo, useId, type Ref } from "react";

import { cn } from "@/lib/cn";

import {
  almondPath,
  isRim,
  latticeCut,
  marks,
  pathsOf,
  tiles,
  windows,
  type Almond,
} from "./almonds";
import type { DrawnName } from "./names";
import type { WindowName } from "./pictures";

// The invented brand as SVG: its windows, marks, pattern and names. A pane
// takes its colour from CSS (`--bi-a` and so on), so a new colour redraws
// nothing here: what is shown for a shape is kept until the shape changes.

export const Almonds = ({ almonds }: { almonds: readonly Almond[] }) =>
  pathsOf(almonds).map(({ pane, d }) => (
    <path key={pane} className={`bi-pane-${pane}`} d={d} />
  ));

/** The glass of a window. A lattice is cut by its arch, as a real one is. */
function Glass({ shape, clip }: { shape: WindowName; clip: string }) {
  if (shape !== "lattice") return <Almonds almonds={windows[shape]} />;
  return (
    <>
      <clipPath id={clip}>
        <circle r={latticeCut} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Almonds almonds={windows[shape].filter((each) => !isRim(each))} />
      </g>
      <Almonds almonds={windows[shape].filter(isRim)} />
    </>
  );
}

/** A window as a small sign for its name. */
export const SmallWindow = memo(function SmallWindow({
  shape,
}: {
  shape: WindowName;
}) {
  const id = useId();
  return (
    <svg className="bi-window" viewBox="-1.06 -1.06 2.12 1.13" aria-hidden>
      <path
        className="bi-plaster"
        d="M-1.04 0A1.04 1.04 0 0 1 1.04 0V.06H-1.04Z"
      />
      <Glass shape={shape} clip={id} />
    </svg>
  );
});

/** The part of the large window that is seen, in its own units. */
export const largeWindow = { x: -1.1, y: -1.08, width: 2.2 } as const;

/**
 * The window of carved plaster. Every pane stands in a hollow: its upper edge
 * is in shade and its lower edge catches the light.
 */
export const LargeWindow = memo(function LargeWindow({
  shape,
  glass,
}: {
  shape: WindowName;
  /** The glass alone, to fade a new one in. */
  glass?: Ref<SVGGElement>;
}) {
  const id = useId();
  return (
    <svg
      className="bi-window bi-window-large"
      viewBox="-1.1 -1.08 2.2 1.21"
      aria-hidden
    >
      <path
        className="bi-deep"
        d="M-1.055 0A1.055 1.055 0 0 1 1.055 0V.06H-1.055Z"
      />
      <path
        className="bi-plaster"
        d="M-1.04 -.01A1.04 1.04 0 0 1 1.04 -.01V.03H-1.04Z"
      />
      <path className="bi-edge" d="M-1.032 -.01A1.032 1.032 0 0 1 1.032 -.01" />
      <path
        className="bi-edge bi-edge-in"
        d="M-.972 -.005A.972 .972 0 0 1 .972 -.005"
      />
      <defs>
        <g id={id}>
          <Glass shape={shape} clip={`${id}-hollow`} />
        </g>
      </defs>
      <use href={`#${id}`} className="bi-shade" />
      <use href={`#${id}`} className="bi-shine" />
      <g ref={glass} className="bi-glass">
        <Glass shape={shape} clip={`${id}-glass`} />
      </g>
      <path
        className="bi-sill"
        d="M-1.1 .02H1.1V.1Q1.1 .12 1.08 .12H-1.08Q-1.1 .12 -1.1 .1Z"
      />
      <path className="bi-lip" d="M-1.1 .02H1.1V.042H-1.1Z" />
    </svg>
  );
});

/** A mark with its middle at x and y and this radius. */
export const Mark = ({
  shape,
  x,
  y,
  r,
  className,
}: {
  shape: WindowName;
  x: number;
  y: number;
  r: number;
  className?: string;
}) => (
  <g className={className} transform={`translate(${x} ${y}) scale(${r})`}>
    <Almonds almonds={marks[shape]} />
  </g>
);

/** The strokes and the dots of a name, at its own size. */
export const NameLines = ({ name }: { name: DrawnName }) => (
  <>
    <path className="bi-stroke" strokeWidth={name.stroke} d={name.lines} />
    {name.dots ? <path className="bi-dots" d={name.dots} /> : null}
  </>
);

const short = (value: number) => Number(value.toFixed(3));

/** A name with its left edge at x and its baseline at y. */
export const Name = ({
  name,
  x,
  y,
  scale,
  className,
}: {
  name: DrawnName;
  x: number;
  y: number;
  scale: number;
  className?: string;
}) => (
  <g
    className={cn("bi-name", className)}
    transform={`translate(${short(x - name.left * scale)} ${short(y)}) scale(${short(scale)})`}
  >
    <NameLines name={name} />
  </g>
);

/** The pattern of the box, to fill something with. One tile is `size` wide. */
export const Pattern = memo(function Pattern({
  id,
  shape,
  size,
}: {
  id: string;
  shape: WindowName;
  size: number;
}) {
  return (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
      <g transform={`translate(0 ${size}) scale(${size})`}>
        <Almonds almonds={tiles[shape]} />
      </g>
    </pattern>
  );
});

/** Each almond of a mark by itself, for a drawing of outlines alone. */
export const outlinesOf = (shape: WindowName) => marks[shape].map(almondPath);
