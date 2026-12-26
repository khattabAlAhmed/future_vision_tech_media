"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

/** Whether an element is on the screen of a tab in front. False at first. */
export function useAwake(element: RefObject<HTMLElement | null>): boolean {
  const [isAwake, setAwake] = useState(false);
  useEffect(() => {
    if (!element.current) return;
    let isOnScreen = false;
    const tell = () => setAwake(isOnScreen && !document.hidden);
    // Under the site's header it is no longer seen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry?.isIntersecting ?? false;
        tell();
      },
      { rootMargin: "-72px 0px 0px" },
    );
    observer.observe(element.current);
    document.addEventListener("visibilitychange", tell);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", tell);
    };
  }, [element]);
  return isAwake;
}

const minute = 60_000;

/**
 * The minute it is, or null on the server and while React takes over its
 * HTML, so the page can be cached. It only looks at the clock while awake.
 */
export function useNow(isAwake: boolean): number | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!isAwake) return () => {};
      const timer = setInterval(onChange, 5000);
      return () => clearInterval(timer);
    },
    [isAwake],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / minute) * minute,
    () => null,
  );
}
