"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

/** A drawn chevron pointing to the inline end (mirrored in RTL). */
function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "size-5 rtl:-scale-x-100",
        back && "-scale-x-100 rtl:scale-x-100",
      )}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="miter"
    >
      <polyline points="9,5 16,12 9,19" />
    </svg>
  );
}

/**
 * Previous and next for a chapter reel (spec 0019.1, AC-D8): shown only
 * once JavaScript runs and the reel overflows. Moves one frame toward the
 * inline end or start, so RTL needs no special case.
 */
export function ReelButtons({
  reelId,
  previous,
  next,
}: {
  reelId: string;
  previous: string;
  next: string;
}) {
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const reel = document.getElementById(reelId);
    if (!reel) return;
    const check = () => setOverflows(reel.scrollWidth > reel.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(reel);
    return () => observer.disconnect();
  }, [reelId]);

  if (!overflows) return null;

  const move = (toward: 1 | -1) => {
    const reel = document.getElementById(reelId);
    const frame = reel?.querySelector("li");
    if (!reel || !frame) return;
    const rtl = getComputedStyle(reel).direction === "rtl";
    const step = frame.getBoundingClientRect().width + 24;
    reel.scrollBy({ left: step * toward * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const button =
    "grid size-11 cursor-pointer place-items-center border border-line text-ink transition-colors hover:border-ink hover:bg-surface-raised";
  return (
    <div className="flex gap-2">
      <button type="button" className={button} onClick={() => move(-1)}>
        <Chevron back />
        <span className="sr-only">{previous}</span>
      </button>
      <button type="button" className={cn(button)} onClick={() => move(1)}>
        <Chevron />
        <span className="sr-only">{next}</span>
      </button>
    </div>
  );
}
