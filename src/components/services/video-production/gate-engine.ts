import { readLevel } from "@/components/motion/motion-store";

import { followReader, phoneScreen } from "./screen";

// The strip in the film gate (spec 0023.7, AC-V12). The claw pulls it on by
// whole frames: a jerk, a little too far, and it settles.

/** A phone holds the gate at the top, so its reading line is lower. */
const line = () => innerHeight * (matchMedia(phoneScreen).matches ? 0.6 : 0.5);

/** Milliseconds for one frame, with its rest before the pull, and to settle. */
const beat = { frame: 170, rest: 45, settle: 210, back: 90 } as const;

/** The pull from one stage to another as keyframes. Pure. */
export function pullFrames(from: number, to: number): Keyframe[] {
  const count = Math.abs(to - from);
  const way = Math.sign(to - from);
  const whole = count * beat.frame + beat.settle;
  const at = (frames: number) => ({
    transform: `translateY(calc(${(-frames).toFixed(3)} * var(--vp-pitch)))`,
  });
  const pulls = Array.from({ length: count }, (_, i) => i + 1).flatMap(
    (n): Keyframe[] => {
      const began = (n - 1) * beat.frame;
      const past = n === count ? 0.07 : 0.02;
      return [
        {
          ...at(from + way * (n - 1)),
          offset: (began + beat.rest) / whole,
          easing: "cubic-bezier(0.6, 0, 0.35, 1)",
        },
        {
          ...at(from + way * (n + past)),
          offset: (began + beat.frame) / whole,
          easing: "ease-out",
        },
      ];
    },
  );
  return [
    { ...at(from), offset: 0 },
    ...pulls,
    {
      ...at(to - way * 0.025),
      offset: 1 - beat.back / whole,
      easing: "ease-in-out",
    },
    { ...at(to), offset: 1 },
  ];
}

/** Starts the gate and returns what stops it again. */
export function startGate(
  root: HTMLElement,
  onStep: (step: number) => void,
): { show: (step: number) => void; stop: () => void } {
  const strip = root.querySelector<HTMLElement>(".vp-gate ol");
  const items = [...root.querySelectorAll<HTMLElement>(".vp-list > li")];
  let shown = 0;
  let running: Animation | null = null;

  const pull = (step: number) => {
    if (step === shown || !strip) return;
    running?.cancel();
    strip.style.setProperty("--vp-shown", String(step));
    if (readLevel() === "full")
      running = strip.animate(pullFrames(shown, step), {
        duration: Math.abs(step - shown) * beat.frame + beat.settle,
      });
    shown = step;
  };
  const stopFollowing = followReader(root, items, line, (step) => {
    pull(step);
    onStep(step);
  });
  return {
    show(step) {
      const item = items[step];
      if (!item) return;
      const { top, height } = item.getBoundingClientRect();
      scrollBy({
        top: top + height / 2 - line(),
        behavior: readLevel() === "full" ? "smooth" : "instant",
      });
    },
    stop() {
      stopFollowing();
      running?.cancel();
      strip?.style.removeProperty("--vp-shown");
    },
  };
}
