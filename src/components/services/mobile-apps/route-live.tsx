"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { startRoute } from "./route-engine";
import { lineNames } from "./route-lines";

/** The map around its stops. route-engine.ts measures them and draws. */
export function RouteLive({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => (root.current ? startRoute(root.current) : undefined), []);
  return (
    <div ref={root} className="ma-map">
      <svg aria-hidden="true" className="ma-lines">
        {lineNames.map((name) => (
          <path key={name} data-line={name} />
        ))}
        <path className="ma-line-light" />
      </svg>
      {children}
    </div>
  );
}
