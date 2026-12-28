import { useEffect, useRef, type RefObject } from "react";

import { readLevel } from "@/components/motion/motion-store";

/** Lets an element fade in when `key` changes, but not when it first shows. */
export function useFade(
  element: RefObject<Element | null>,
  key: unknown,
  frames: Keyframe[],
  duration: number,
): void {
  const shown = useRef(key);
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    if (readLevel() === "still") return;
    const fade = element.current?.animate(frames, {
      duration,
      easing: "ease",
    });
    return () => fade?.cancel();
    // Only a new key is a change to show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export const fadeIn: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
