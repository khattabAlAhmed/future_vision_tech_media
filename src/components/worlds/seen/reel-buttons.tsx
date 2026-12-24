"use client";

import { useEffect, useState } from "react";

import { ControlIcon } from "@/components/brand/icons/control-icon";
import { cn } from "@/lib/cn";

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
        <ControlIcon name="caret" size="xs" mirror className="rotate-90" />
        <span className="sr-only">{previous}</span>
      </button>
      <button type="button" className={cn(button)} onClick={() => move(1)}>
        <ControlIcon name="caret" size="xs" mirror className="-rotate-90" />
        <span className="sr-only">{next}</span>
      </button>
    </div>
  );
}
