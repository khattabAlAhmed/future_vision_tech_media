"use client";

import { useCallback, useRef, useState, type RefObject } from "react";

type Tone = "light" | "dark";

/**
 * Popovers render at the end of <body>, outside any toned section, so they
 * copy the tone of the region their trigger sits in when they open: a light
 * section, or a region kept dark in the light theme (spec 0011). Elsewhere
 * they follow the page theme on their own.
 */
export function useTone<T extends HTMLElement>(): {
  ref: RefObject<T | null>;
  tone: Tone | undefined;
  update: (isOpen: boolean) => void;
} {
  const ref = useRef<T>(null);
  const [tone, setTone] = useState<Tone | undefined>(undefined);
  const update = useCallback((isOpen: boolean) => {
    if (!isOpen) return;
    const region = ref.current
      ?.closest("[data-tone]")
      ?.getAttribute("data-tone");
    setTone(region === "light" || region === "dark" ? region : undefined);
  }, []);
  return { ref, tone, update };
}
