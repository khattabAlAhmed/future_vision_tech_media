"use client";

import { useId, type KeyboardEvent } from "react";

import { cn } from "@/lib/cn";
import type { MotionChoice } from "@/lib/motion/level";

import type { MotionSwitchText } from "./motion-switch-text";
import {
  useDeviceReducedMotion,
  useMotionLevel,
  useMounted,
} from "./use-motion-level";

const choices = ["auto", "light", "full"] as const satisfies MotionChoice[];

/** Arrow keys that move along the group, as steps in reading order. */
const arrowStep = (key: string, rtl: boolean): 1 | -1 | null => {
  if (key === "ArrowDown") return 1;
  if (key === "ArrowUp") return -1;
  if (key === "ArrowRight") return rtl ? -1 : 1;
  if (key === "ArrowLeft") return rtl ? 1 : -1;
  return null;
};

/**
 * Auto, Light or Full, saved in the `fv_motion` cookie (spec 0005, AC-3).
 * The server renders Auto, hidden with its space kept; after mount it shows
 * the real choice, so it never flickers from Auto to the saved value.
 *
 * Native radios, not a React Aria `RadioGroup`: its press handling and state
 * cost a slow phone more than half of the time a tap may take (AC-11). The
 * browser gives the group its one tab stop; the arrow keys are handled here
 * only so that left and right follow the reading direction in Arabic.
 */
export function MotionSwitch({
  text,
  className,
}: {
  text: MotionSwitchText;
  className?: string;
}) {
  const { level, choice, setChoice } = useMotionLevel();
  const mounted = useMounted();
  const reducedMotion = useDeviceReducedMotion();
  const id = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step = arrowStep(event.key, rtl);
    if (!step) return;
    event.preventDefault();
    const { length } = choices;
    const next = (choices.indexOf(choice) + step + length) % length;
    event.currentTarget.querySelectorAll("input")[next]?.focus();
    setChoice(choices[next] ?? "auto");
  };

  return (
    <div
      className={cn("flex flex-col gap-2", !mounted && "invisible", className)}
    >
      <div
        role="radiogroup"
        aria-labelledby={id}
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        className="flex flex-col gap-2"
      >
        <span id={id} className="text-small text-ink-muted">
          {text.label}
        </span>
        <div className="flex w-fit max-w-full flex-wrap border border-line">
          {choices.map((item) => (
            <label
              key={item}
              data-selected={item === choice || undefined}
              // No color transition: the selection moves from Auto to the
              // saved choice as the switch appears, and must not fade (AC-3).
              // `.segment` (globals.css) also places the input.
              className="segment"
            >
              {/* The real control, over the whole option and drawn as
                  nothing but its focus ring. */}
              <input
                type="radio"
                name={id}
                value={item}
                checked={item === choice}
                onChange={(event) => {
                  setChoice(item);
                  // Safari leaves a pressed radio unfocused (AC-3).
                  const input = event.currentTarget;
                  if (document.activeElement !== input) input.focus();
                }}
              />
              {text[item]}
            </label>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="min-h-[1lh] text-small text-ink-muted">
        {mounted && choice === "auto" ? text.autoNow[level] : ""}
      </p>
      {mounted && choice === "full" && reducedMotion ? (
        <p className="text-small text-ink-muted">{text.fullNote}</p>
      ) : null}
    </div>
  );
}
