"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles, and the month that two sections share. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const StageLive = dynamic(() =>
  import("./stage-live").then((module) => module.StageLive),
);
export const PostLive = dynamic(() =>
  import("./post-live").then((module) => module.PostLive),
);
export const MailLive = dynamic(() =>
  import("./mail-live").then((module) => module.MailLive),
);
export const ReportLive = dynamic(() =>
  import("./report-live").then((module) => module.ReportLive),
);
export const StepsLive = dynamic(() =>
  import("./steps-live").then((module) => module.StepsLive),
);
