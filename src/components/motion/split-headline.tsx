"use client";

import { useEffect, useState, type ReactNode } from "react";

import { useFullLayer } from "./full-bridge";

/**
 * Brings a heading in word by word at full (spec 0005, AC-7, AC-14). Wrap
 * one `Heading`; the full layer splits that heading in place, by words only,
 * and leaves it whole when it holds a link, emphasis, an isolate or a
 * language change. The server render is the plain heading. Never on the h1
 * or any heading in view at load (AC-8).
 */
export function SplitHeadline({
  as: Tag = "div",
  className,
  children,
}: {
  as?: "div" | "header";
  className?: string;
  children: ReactNode;
}) {
  const [wrapper, setWrapper] = useState<HTMLElement | null>(null);
  const full = useFullLayer();

  useEffect(() => {
    const heading = wrapper?.querySelector<HTMLElement>(
      "h1, h2, h3, h4, h5, h6",
    );
    if (!full || !heading) return;
    return full.animateSplit(heading);
  }, [full, wrapper]);

  return (
    <Tag ref={setWrapper} className={className}>
      {children}
    </Tag>
  );
}
