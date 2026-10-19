"use client";

import { useSyncExternalStore } from "react";

import type * as Full from "./full";

// The lazy boundary (spec 0005): pieces reach GSAP and Lenis only through the
// full layer module MotionRuntime loads at the full level. This file holds a
// type only import of it, so nothing here pulls GSAP into a page's bundle.

export type FullLayer = typeof Full;

const listeners = new Set<() => void>();

// The loaded full layer while the level is full; null otherwise.
let active: FullLayer | null = null;

export function setActiveFullLayer(layer: FullLayer | null): void {
  if (active === layer) return;
  active = layer;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The full layer once it is running, so a piece can start its motion. */
export function useFullLayer(): FullLayer | null {
  return useSyncExternalStore(
    subscribe,
    () => active,
    () => null,
  );
}
