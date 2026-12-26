"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles. Everything else stands inside it. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const DeskLive = dynamic(() =>
  import("./desk-live").then((module) => module.DeskLive),
);
export const BoardLive = dynamic(() =>
  import("./board-live").then((module) => module.BoardLive),
);
export const LampsLive = dynamic(() =>
  import("./lamps-live").then((module) => module.LampsLive),
);
