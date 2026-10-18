"use client";

import { useCallback, useRef, useState, type RefObject } from "react";

/**
 * Popovers render at the end of <body>, outside any light section, so they
 * copy the tone of the section their trigger sits in when they open.
 */
export function useTone<T extends HTMLElement>(): {
  ref: RefObject<T | null>;
  tone: "light" | undefined;
  update: (isOpen: boolean) => void;
} {
  const ref = useRef<T>(null);
  const [tone, setTone] = useState<"light" | undefined>(undefined);
  const update = useCallback((isOpen: boolean) => {
    if (!isOpen) return;
    setTone(ref.current?.closest('[data-tone="light"]') ? "light" : undefined);
  }, []);
  return { ref, tone, update };
}
