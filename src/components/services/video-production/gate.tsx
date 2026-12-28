"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles. Everything else stands inside it. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const StageLive = dynamic(() =>
  import("./stage-live").then((module) => module.StageLive),
);
export const RoadLive = dynamic(() =>
  import("./road-live").then((module) => module.RoadLive),
);
export const DayLive = dynamic(() =>
  import("./day-live").then((module) => module.DayLive),
);
export const StepsLive = dynamic(() =>
  import("./steps-live").then((module) => module.StepsLive),
);
