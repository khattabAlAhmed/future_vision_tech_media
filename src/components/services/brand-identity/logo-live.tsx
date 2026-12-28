"use client";

import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { useMounted } from "@/components/motion/use-motion-level";

import { firstUse, useNames, useSizes, type UseName } from "./logo-uses";
import { withVars } from "./parts";
import type { LogoWords } from "./words";

const partNames = ["wings", "eye", "direction"] as const;
type PartName = (typeof partNames)[number];

const stopAt = (i: number): CSSProperties => withVars({ "--stop": i });

/**
 * The button says what it will do next, and so has no pressed state. Both
 * labels lie in one place, so its width stays the same.
 */
export function LogoButton({
  words: { open, close },
  isOpen,
  onPress,
}: {
  words: Pick<LogoWords, "open" | "close">;
  isOpen: boolean;
  onPress?: () => void;
}) {
  return (
    <button type="button" className="bi-press bi-turns" onClick={onPress}>
      <span aria-hidden={isOpen || undefined}>{open}</span>
      <span aria-hidden={!isOpen || undefined}>{close}</span>
    </button>
  );
}

/** Opens the logo, points at its parts and takes it through its sizes. */
export function LogoLive({
  words,
  logo,
  places,
}: {
  words: LogoWords;
  /** The logo in parts, from the server. */
  logo: ReactNode;
  /** The logo in each of its uses. */
  places: Record<UseName, ReactNode>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [part, setPart] = useState<PartName | null>(null);
  const [use, setUse] = useState<UseName>(firstUse);
  const isMounted = useMounted();

  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(
    () => () => {
      setIsOpen(false);
      setPart(null);
      setUse(firstUse);
    },
    [],
  );

  return (
    <>
      <div className="bi-taken">
        <div
          className="bi-show"
          data-open={isOpen || undefined}
          data-part={part ?? undefined}
        >
          {logo}
          <LogoButton
            words={words}
            isOpen={isOpen}
            onPress={() => setIsOpen(!isOpen)}
          />
        </div>
        <ul className="bi-parts">
          {partNames.map((name) => (
            <li
              key={name}
              // Reached by keyboard, a part shows itself as under the mouse.
              tabIndex={isMounted ? 0 : undefined}
              onPointerEnter={() => setPart(name)}
              onPointerLeave={() => setPart(null)}
              onFocus={() => setPart(name)}
              onBlur={() => setPart(null)}
            >
              <h3>{words.parts[name].title}</h3>
              <p>{words.parts[name].text}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="bi-sizes">
        <label className="bi-ruler">
          <span>{words.size}</span>
          <input
            type="range"
            className="bi-range"
            min={0}
            max={useNames.length - 1}
            step={1}
            value={useNames.indexOf(use)}
            aria-valuetext={words.uses[use].title}
            onChange={({ target }) =>
              setUse(useNames[Number(target.value)] ?? firstUse)
            }
          />
          <span className="bi-stops" aria-hidden="true">
            {useNames.map((name, i) => (
              <b key={name} style={stopAt(i)}>
                {useSizes[name]}
              </b>
            ))}
          </span>
        </label>
        <ol className="bi-uses">
          {useNames.map((name) => (
            <li key={name} data-on={name === use || undefined}>
              <div className="bi-place" aria-hidden="true">
                {places[name]}
              </div>
              <div className="bi-use">
                <b>{useSizes[name]}</b>
                <h3>{words.uses[name].title}</h3>
                <p>{words.uses[name].text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
