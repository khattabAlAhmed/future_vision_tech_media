import type { ComponentType, ReactElement } from "react";

import * as processStrip from "@/components/brand/diagrams/process-strip";
import * as builtEmblem from "@/components/brand/emblems/built-emblem";
import * as seenEmblem from "@/components/brand/emblems/seen-emblem";

import * as ads from "@/components/brand/scenes/ads";
import * as agent from "@/components/brand/scenes/agent";
import * as design from "@/components/brand/scenes/design";
import * as film from "@/components/brand/scenes/film";
import * as hosting from "@/components/brand/scenes/hosting";
import * as identity from "@/components/brand/scenes/identity";
import * as integration from "@/components/brand/scenes/integration";
import * as mobile from "@/components/brand/scenes/mobile";
import * as motion from "@/components/brand/scenes/motion";
import type { SceneProps } from "@/components/brand/scenes/parts";
import * as seo from "@/components/brand/scenes/seo";
import * as social from "@/components/brand/scenes/social";
import * as store from "@/components/brand/scenes/store";
import * as support from "@/components/brand/scenes/support";
import * as system from "@/components/brand/scenes/system";
import * as web from "@/components/brand/scenes/web";
import * as writing from "@/components/brand/scenes/writing";
import * as assistantFace from "@/components/brand/states/assistant-face";
import * as emptyPlate from "@/components/brand/states/empty-plate";
import * as errorArt from "@/components/brand/states/error-art";
import * as formArt from "@/components/brand/states/form-art";
import * as loader from "@/components/brand/states/loader";
import * as notFoundArt from "@/components/brand/states/not-found-art";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";
import type { Dictionary } from "@/lib/i18n/dictionary";

import type { ArtLayer, ArtShape } from "./kit";

// Every piece of art, in one list (spec 0020, AC-1, AC-6, AC-9): the kit
// and budget tests walk it, and the design page shows it. A new piece is
// added here, or it is neither tested nor shown.

export interface ArtPiece {
  name: string;
  layer: ArtLayer;
  shapes: () => ArtShape[];
  /** Renders the piece with `dictionary.art` in one language. */
  render: (
    words: Dictionary["art"],
    options?: { crop?: boolean },
  ) => ReactElement;
}

interface SceneModule {
  shapes: () => ArtShape[];
}

/** Each service scene's component, by its service glyph name (spec 0020.2, AC-S3). */
export const sceneComponents: Record<
  ServiceGlyph,
  ComponentType<SceneProps>
> = {
  web: web.WebScene,
  mobile: mobile.MobileScene,
  store: store.StoreScene,
  design: design.DesignScene,
  agent: agent.AgentScene,
  system: system.SystemScene,
  integration: integration.IntegrationScene,
  seo: seo.SeoScene,
  hosting: hosting.HostingScene,
  support: support.SupportScene,
  identity: identity.IdentityScene,
  film: film.FilmScene,
  motion: motion.MotionScene,
  social: social.SocialScene,
  ads: ads.AdsScene,
  writing: writing.WritingScene,
};

const sceneShapes: Record<ServiceGlyph, SceneModule> = {
  web,
  mobile,
  store,
  design,
  agent,
  system,
  integration,
  seo,
  hosting,
  support,
  identity,
  film,
  motion,
  social,
  ads,
  writing,
};

export const scenes: readonly ArtPiece[] = (
  Object.keys(sceneComponents) as ServiceGlyph[]
).map((name) => {
  const Scene = sceneComponents[name];
  return {
    name,
    layer: "scene",
    shapes: sceneShapes[name].shapes,
    render: (words, options) => <Scene words={words} crop={options?.crop} />,
  };
});

/**
 * The two door emblems (spec 0021.1). They are rendered pictures, so they have
 * no kit shapes to check: src/lib/brand/rendered-art.test.ts checks the files.
 */
export const emblems: readonly ArtPiece[] = [
  {
    name: "built-emblem",
    layer: "hero",
    shapes: () => [],
    render: (words) => <builtEmblem.BuiltEmblem words={words} />,
  },
  {
    name: "seen-emblem",
    layer: "hero",
    shapes: () => [],
    render: () => <seenEmblem.SeenEmblem />,
  },
];

/** The process strip (spec 0020.2, AC-S5), at its widest, in both directions. */
export const diagrams: readonly ArtPiece[] = [false, true].map((rtl) => ({
  name: "process-strip",
  layer: "hero",
  shapes: () => processStrip.stripShapes(processStrip.stripCounts.max, rtl),
  render: (words) => (
    <processStrip.ProcessStrip
      titles={Object.values(words.emblem.facets)}
      rtl={rtl}
    />
  ),
}));

/** The state art (spec 0020.4, AC-Y1 to AC-Y5), each state its own piece. */
export const states: readonly ArtPiece[] = [
  {
    name: "not-found",
    layer: "scene",
    shapes: notFoundArt.shapes,
    render: () => <notFoundArt.NotFoundArt />,
  },
  {
    name: "error",
    layer: "scene",
    shapes: errorArt.shapes,
    render: () => <errorArt.ErrorArt />,
  },
  {
    name: "empty-plate",
    layer: "scene",
    shapes: emptyPlate.shapes,
    render: () => <emptyPlate.EmptyPlate />,
  },
  {
    name: "sending",
    layer: "mark",
    shapes: formArt.sendingShapes,
    render: () => <formArt.SendingArt />,
  },
  {
    name: "sent",
    layer: "mark",
    shapes: formArt.sentShapes,
    render: (words) => <formArt.SentArt label={words.states.sent} />,
  },
  {
    name: "failed",
    layer: "mark",
    shapes: formArt.failedShapes,
    render: () => <formArt.FailedArt />,
  },
  {
    name: "loader",
    layer: "mark",
    shapes: loader.shapes,
    render: () => <loader.Loader />,
  },
  ...assistantFace.assistantStates.map((state): ArtPiece => ({
    name: `assistant-${state}`,
    layer: "mark",
    shapes: () => assistantFace.shapes(state),
    render: () => <assistantFace.AssistantFace state={state} />,
  })),
];

export const artPieces: readonly ArtPiece[] = [
  ...emblems,
  ...scenes,
  ...diagrams,
  ...states,
];

/** Raw markup budgets per instance, in bytes (spec 0020, AC-6). */
export const artBudgets: Record<ArtLayer, number> = {
  hero: 24 * 1024,
  scene: 12 * 1024,
  mark: 1.5 * 1024,
};
