"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles and its shared state. Everything else stands inside it. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);

// The answers: the kinds of site and the steps.
export const KindsLive = dynamic(() =>
  import("./kinds-live").then((module) => module.KindsLive),
);
export const StepsLive = dynamic(() =>
  import("./steps-live").then((module) => module.StepsLive),
);

// Why us: the sample site, the assistant and the plate.
export const BenchLive = dynamic(() =>
  import("./bench-live").then((module) => module.BenchLive),
);
export const AssistantLive = dynamic(() =>
  import("./assistant-live").then((module) => module.AssistantLive),
);
export const PlateLive = dynamic(() =>
  import("./plate-live").then((module) => module.PlateLive),
);

// The stage, the editor and the loading numbers.
export const StageLive = dynamic(() =>
  import("./stage-live").then((module) => module.StageLive),
);
export const Headline = dynamic(() =>
  import("./headline").then((module) => module.Headline),
);
export const HeadlineField = dynamic(() =>
  import("./headline-field").then((module) => module.HeadlineField),
);
export const GroundField = dynamic(() =>
  import("./headline-field").then((module) => module.GroundField),
);
export const EditorLive = dynamic(() =>
  import("./editor-live").then((module) => module.EditorLive),
);
export const SpeedLive = dynamic(() =>
  import("./speed-live").then((module) => module.SpeedLive),
);
