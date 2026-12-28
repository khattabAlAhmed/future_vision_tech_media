"use client";

import dynamic from "next/dynamic";

// The only door to this page's styles and client code (spec 0023, AC-8): every
// service shares one route, so nothing here may load on the others. Server
// files take client parts from this file and never from their own file.

/** The page's styles, and the glass that its sections share. */
export const PageShell = dynamic(() =>
  import("./page-shell").then((module) => module.PageShell),
);
export const RoomLive = dynamic(() =>
  import("./room-live").then((module) => module.RoomLive),
);
export const BandLive = dynamic(() =>
  import("./band-live").then((module) => module.BandLive),
);
export const LettersLive = dynamic(() =>
  import("./letters-live").then((module) => module.LettersLive),
);
export const LogoLive = dynamic(() =>
  import("./logo-live").then((module) => module.LogoLive),
);
export const FilesLive = dynamic(() =>
  import("./files-live").then((module) => module.FilesLive),
);
export const StepsLive = dynamic(() =>
  import("./steps-live").then((module) => module.StepsLive),
);
