"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { WorldStep } from "@/components/worlds/types";

/** Where the picture stands beside the list, as in answers.css. */
const wide = "(width >= 56.25rem)";

/**
 * The band of the screen a step is read in: its middle, or on a phone the part
 * just under the picture, which stays at the top.
 */
const bands = { wide: "-42% 0px -48% 0px", narrow: "-62% 0px -30% 0px" };

/** The steps, with the picture of the one being read (AC-W13). */
export function StepsLive({
  steps,
  pictures,
  pictureOf,
}: {
  steps: readonly WorldStep[];
  pictures: readonly ReactNode[];
  /** Which picture each step shows. */
  pictureOf: readonly number[];
}) {
  const list = useRef<HTMLOListElement>(null);
  const [now, setNow] = useState(0);
  const shown = pictureOf[now] ?? 0;

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    const query = matchMedia(wide);
    let observer: IntersectionObserver | undefined;
    const watch = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          const read = entries.findLast((entry) => entry.isIntersecting);
          if (read) setNow(items.indexOf(read.target));
        },
        { rootMargin: query.matches ? bands.wide : bands.narrow },
      );
      for (const item of items) observer.observe(item);
    };
    watch();
    query.addEventListener("change", watch);
    return () => {
      query.removeEventListener("change", watch);
      observer?.disconnect();
    };
  }, [steps.length]);

  return (
    <div className="wa-walk">
      <div aria-hidden="true" className="wa-see">
        {pictures.map((picture, i) => (
          <div key={i} data-on={i <= shown || undefined}>
            {picture}
          </div>
        ))}
      </div>
      <ol ref={list}>
        {steps.map((step, i) => (
          <li key={step.key} data-on={i === now || undefined}>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
