"use client";

import type { ReactNode } from "react";

import { GlassProvider } from "./glass-provider";
import { pieceVars } from "./parts";

import "../shared/base.css";
import "../shared/answers.css";
import "./stage.css";
import "./sections.css";

/** Loads the page's styles in one place, in order, and holds its glass. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <GlassProvider>
      <div className="web-page bi-page" style={pieceVars}>
        {children}
      </div>
    </GlassProvider>
  );
}
