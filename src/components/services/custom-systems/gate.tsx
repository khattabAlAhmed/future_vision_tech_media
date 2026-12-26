"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles. Everything else stands inside it. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const MachineLive = dynamic(() =>
  import("./machine-live").then((module) => module.MachineLive),
);
export const RollerLive = dynamic(() =>
  import("./roller-live").then((module) => module.RollerLive),
);
export const LightsLive = dynamic(() =>
  import("./lights-live").then((module) => module.LightsLive),
);
export const DialLive = dynamic(() =>
  import("./dial-live").then((module) => module.DialLive),
);
