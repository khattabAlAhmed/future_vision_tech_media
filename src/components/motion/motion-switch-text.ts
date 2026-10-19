import type { Dictionary } from "@/lib/i18n/dictionary";
import type { MotionLevel } from "@/lib/motion/level";

/** The switch text, plain strings only, so a server page can pass it down. */
export interface MotionSwitchText {
  label: string;
  auto: string;
  light: string;
  full: string;
  /** "Auto, light now" for each level Auto can pick. */
  autoNow: Record<MotionLevel, string>;
  fullNote: string;
}

export function motionSwitchText(
  motion: Dictionary["ui"]["motion"],
): MotionSwitchText {
  return {
    label: motion.label,
    auto: motion.auto,
    light: motion.light,
    full: motion.full,
    autoNow: {
      full: motion.autoNow(motion.levelFull),
      light: motion.autoNow(motion.levelLight),
      still: motion.autoNow(motion.levelStill),
    },
    fullNote: motion.fullNote,
  };
}
