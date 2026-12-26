"use client";

import { useState, type CSSProperties } from "react";

import { useMounted } from "@/components/motion/use-motion-level";
import type { SiteKind } from "@/components/worlds/service-parts";
import type { Direction } from "@/lib/i18n/editions";

import type { Picture } from "../shared/pictures";
import {
  placeBlock,
  planBlocks,
  plans,
  type PlanBlock,
  type PlanName,
} from "./plans";

const styleOf = (plan: PlanName, name: PlanBlock, dir: Direction) => {
  const { x, y, width, depth, height } = placeBlock(plan, name, dir);
  return {
    "--wa-x": x,
    "--wa-y": y,
    "--wa-w": width,
    "--wa-d": depth,
    "--wa-h": height,
    "--wa-turn": planBlocks.indexOf(name),
  } as CSSProperties;
};

/**
 * The kinds of site beside the nine blocks they are built from (AC-W13). One
 * kind is open and the blocks stand in its plan. Without code every kind is
 * open (answers.css) and the drawing shows the first.
 */
export function KindsLive({
  kinds,
  dir,
  picture,
}: {
  kinds: readonly SiteKind[];
  dir: Direction;
  /** Lies on the block that stands for a picture. */
  picture: Picture;
}) {
  const [open, setOpen] = useState(0);
  /** The part of the open kind the visitor points at. */
  const [part, setPart] = useState<number | null>(null);
  // Until the code runs a button opens nothing, so it says nothing about it.
  const isLive = useMounted();
  const plan = (kinds[open] ?? kinds[0])?.plan;
  if (!plan) return null;
  const marked = part === null ? undefined : plans[plan].parts[part];

  return (
    <div className="wa-town">
      <div className="wa-kinds-list">
        {kinds.map((kind, i) => (
          <div
            key={kind.key}
            className="wa-kind"
            data-open={i === open || undefined}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isLive ? i === open : undefined}
                aria-controls={`web-kind-${i + 1}`}
                onClick={() => {
                  setOpen(i);
                  setPart(null);
                }}
              >
                {kind.title}
              </button>
            </h3>
            <div id={`web-kind-${i + 1}`} className="wa-kind-more">
              <div>
                <p>{kind.text}</p>
                <ul>
                  {kind.parts.map((name, n) => (
                    // A finger has no pointer to rest on a part, so a tap or
                    // the Tab key marks its block too.
                    <li
                      key={n}
                      tabIndex={isLive ? 0 : undefined}
                      onPointerEnter={() => setPart(n)}
                      onPointerLeave={() => setPart(null)}
                      onFocus={() => setPart(n)}
                      onBlur={() => setPart(null)}
                    >
                      {name}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="wa-board">
        <div className="wa-plan">
          <i className="wa-floor" />
          {planBlocks.map((name) => (
            <div
              key={name}
              className={`wa-block wa-block-${name}`}
              data-marked={marked?.includes(name) || undefined}
              style={styleOf(plan, name, dir)}
            >
              <i className="wa-top">
                {name === "media" ? (
                  <picture>
                    <source type="image/avif" srcSet={picture.avif.src} />
                    <img
                      src={picture.webp.src}
                      width={picture.webp.width}
                      height={picture.webp.height}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                ) : null}
              </i>
              <i className="wa-front" />
              <i className="wa-side" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
