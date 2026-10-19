"use client";

import { Label, Radio, RadioGroup } from "react-aria-components";

import { cn } from "@/lib/cn";
import type { MotionChoice } from "@/lib/motion/level";

import type { MotionSwitchText } from "./motion-switch-text";
import {
  useDeviceReducedMotion,
  useMotionLevel,
  useMounted,
} from "./use-motion-level";

const choices = ["auto", "light", "full"] as const satisfies MotionChoice[];

const isChoice = (value: string): value is MotionChoice =>
  (choices as readonly string[]).includes(value);

/**
 * Auto, Light or Full, saved in the `fv_motion` cookie (spec 0005, AC-3).
 * The server renders Auto, hidden with its space kept; after mount it shows
 * the real choice, so it never flickers from Auto to the saved value.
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

  return (
    <div
      className={cn("flex flex-col gap-2", !mounted && "invisible", className)}
    >
      <RadioGroup
        value={choice}
        onChange={(value) => {
          if (isChoice(value)) setChoice(value);
        }}
        orientation="horizontal"
        className="flex flex-col gap-2"
      >
        <Label className="text-small text-ink-muted">{text.label}</Label>
        <div className="flex w-fit max-w-full flex-wrap border border-line">
          {choices.map((item) => (
            <Radio
              key={item}
              value={item}
              // No color transition: the selection moves from Auto to the
              // saved choice as the switch appears, and must not fade (AC-3).
              className={cn(
                "flex min-h-11 min-w-16 cursor-pointer items-center justify-center px-4 text-small font-semibold text-ink-muted",
                "hover:text-ink",
                "data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-focus data-focus-visible:outline-solid",
                "data-selected:bg-ink data-selected:text-surface",
              )}
            >
              {text[item]}
            </Radio>
          ))}
        </div>
      </RadioGroup>
      <p aria-live="polite" className="min-h-[1lh] text-small text-ink-muted">
        {mounted && choice === "auto" ? text.autoNow[level] : ""}
      </p>
      {mounted && choice === "full" && reducedMotion ? (
        <p className="text-small text-ink-muted">{text.fullNote}</p>
      ) : null}
    </div>
  );
}
