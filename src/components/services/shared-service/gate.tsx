"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const StageLive = dynamic(() =>
  import("./stage-live").then((module) => module.StageLive),
);
export const RequestLive = dynamic(() =>
  import("./request-live").then((module) => module.RequestLive),
);
