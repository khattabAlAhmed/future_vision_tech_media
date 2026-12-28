"use client";

import { useEffect, useRef, useState } from "react";

import { readLevel } from "@/components/motion/motion-store";
import { useMounted } from "@/components/motion/use-motion-level";
import type { WorldStep } from "@/components/worlds/types";

import { PictureFiles } from "../shared/picture-files";
import { percent } from "./parts";
import { stairPicture } from "./pictures";
import { isPhone } from "./screen";

const { lit, floors } = stairPicture;
/** The line of the screen that the step being read crosses. */
const readingLine = () => innerHeight * (isPhone() ? 0.62 : 0.52);
/** A floor already climbed keeps a little of its light. */
const passed = 0.34;

/** The steps climb the stair as they are read. A press goes to a step. */
export function StepsLive({ steps }: { steps: readonly WorldStep[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [now, setNow] = useState(0);
  const isReady = useMounted();

  useEffect(() => {
    const read = () => {
      const items = [...(list.current?.children ?? [])];
      const line = readingLine();
      const at = items.findIndex(
        (item) => item.getBoundingClientRect().bottom > line,
      );
      setNow(at < 0 ? Math.max(0, items.length - 1) : at);
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => {
      removeEventListener("scroll", read);
      removeEventListener("resize", read);
      setNow(0);
    };
  }, []);

  function goTo(i: number) {
    const item = list.current?.children[i];
    if (!item) return;
    const { top, height } = item.getBoundingClientRect();
    scrollBy({
      top: top + height / 2 - readingLine(),
      behavior: readLevel() === "full" ? "smooth" : "instant",
    });
  }

  return (
    <div className="sm-steps">
      <div className="sm-hold" aria-hidden="true">
        <div className="sm-stair">
          <PictureFiles picture={stairPicture} alt="" />
          {lit.map(({ src, width, height }, i) => (
            <picture key={src}>
              <img
                src={src}
                width={width}
                height={height}
                alt=""
                loading="lazy"
                style={{ opacity: i === now ? 1 : i < now ? passed : 0 }}
              />
            </picture>
          ))}
          {/* Another way to press a step. The keyboard has the list. */}
          {floors.map(([left, top, width, height], i) => (
            <i
              key={top}
              onClick={() => goTo(i)}
              style={{
                left: percent(left),
                top: percent(top),
                width: percent(width),
                height: percent(height),
              }}
            />
          ))}
        </div>
      </div>
      <ol ref={list} className="sm-list">
        {steps.map(({ key, title, text }, i) => (
          <li
            key={key}
            data-on={i === now || undefined}
            aria-current={(isReady && i === now && "step") || undefined}
            onClick={() => goTo(i)}
          >
            <b aria-hidden="true">{i + 1}</b>
            <div>
              {/* Without code there is nothing to press. */}
              <h3>
                {isReady ? <button type="button">{title}</button> : title}
              </h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
