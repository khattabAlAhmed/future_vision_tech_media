"use client";

import type { ReactNode } from "react";

import "../shared/base.css";
import "../shared/answers.css";
import "./stage.css";
import "./sections.css";

/**
 * Loads the page's styles in one place, in order. The Seen door makes the
 * highlight coral on dark and ink on light.
 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="web-page vp-page" data-door="seen">
      {children}
    </div>
  );
}
