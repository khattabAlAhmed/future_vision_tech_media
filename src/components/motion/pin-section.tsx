"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { useFullLayer } from "./full-bridge";

/**
 * At full, pins while the visitor scrolls `length` screens and moves its
 * children along the inline axis as one horizontal track, mirrored in RTL
 * (spec 0005, AC-7, AC-14). At light and still, and on the server, the
 * children simply stack.
 */
export function PinSection({
  length = 1.5,
  className,
  children,
}: {
  /** Screens of scroll the pin lasts. */
  length?: number;
  className?: string;
  children: ReactNode;
}) {
  const [section, setSection] = useState<HTMLElement | null>(null);
  const [track, setTrack] = useState<HTMLElement | null>(null);
  const full = useFullLayer();

  useEffect(() => {
    if (!full || !section || !track) return;
    return full.pinSection(section, track, length);
  }, [full, section, track, length]);

  return (
    <div ref={setSection} className={cn("py-8", className)}>
      <div ref={setTrack} className="grid grid-cols-1 gap-6">
        {children}
      </div>
    </div>
  );
}
