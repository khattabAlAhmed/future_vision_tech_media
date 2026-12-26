"use client";

import type { ReactNode } from "react";

import "../shared/base.css";
import "../shared/answers.css";
import "./stage.css";
import "./app.css";
import "./sections.css";

/** Loads the page's styles in one place, in order. */
export const PageShell = ({ children }: { children: ReactNode }) => (
  <div className="web-page">{children}</div>
);
