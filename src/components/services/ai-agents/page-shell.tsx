"use client";

import type { ReactNode } from "react";

import "../shared/base.css";
import "../shared/answers.css";
import "./desk.css";
import "./sections.css";

/** Loads the page's styles in one place, in order. */
export function PageShell({ children }: { children: ReactNode }) {
  return <div className="web-page aa-page">{children}</div>;
}
