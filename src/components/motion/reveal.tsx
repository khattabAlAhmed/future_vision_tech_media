"use client";

import { useEffect, useState, type ReactNode } from "react";

import { useFullLayer } from "./full-bridge";

export interface RevealProps {
  as?: "div" | "section" | "ul" | "ol" | "li" | "article" | "p";
  /** Bring the children in one after another instead of all at once. */
  stagger?: boolean;
  /** Travel up (block) or from the inline start side (inline, mirrored in RTL). */
  axis?: "block" | "inline";
  /** Draw in along the inline axis instead (a rule or divider). */
  draw?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * An entry when the content scrolls into view (spec 0005): a CSS scroll
 * reveal at light, GSAP at full, nothing at still. The server render is the
 * final state. Never on the hero or the page's LCP element (AC-8).
 */
export function Reveal({
  as: Tag = "div",
  stagger = false,
  axis = "block",
  draw = false,
  className,
  children,
}: RevealProps) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const full = useFullLayer();

  useEffect(() => {
    if (!full || !element) return;
    return full.animateReveal(element, { stagger, axis, draw });
  }, [full, element, stagger, axis, draw]);

  return (
    <Tag
      ref={setElement}
      className={className}
      data-reveal=""
      data-reveal-js=""
    >
      {children}
    </Tag>
  );
}
