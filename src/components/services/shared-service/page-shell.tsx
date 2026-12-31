"use client";

import type { ReactNode } from "react";

import type { Side } from "@/lib/nav/nav";

import "../shared/base.css";
import "../shared/answers.css";
import "./stage.css";
import "./sections.css";

/** Loads the page's styles in one place, in order, and names its side. */
export function PageShell({
  side,
  children,
}: {
  side: Side;
  children: ReactNode;
}) {
  return (
    <div className="web-page sv-page" data-door={side}>
      {children}
    </div>
  );
}
