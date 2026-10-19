"use client";

import { useSyncExternalStore } from "react";

import type { MotionChoice, MotionLevel } from "@/lib/motion/level";

import {
  getMotionState,
  serverMotionState,
  setMotionChoice,
  subscribeMotion,
} from "./motion-store";

export interface MotionLevelState {
  level: MotionLevel;
  choice: MotionChoice;
  setChoice: (choice: MotionChoice) => void;
}

/**
 * The one motion level every feature reads (spec 0005, AC-12). The server
 * snapshot is light and Auto; the real values arrive after hydration.
 */
export function useMotionLevel(): MotionLevelState {
  const { level, choice } = useSyncExternalStore(
    subscribeMotion,
    getMotionState,
    () => serverMotionState,
  );
  return { level, choice, setChoice: setMotionChoice };
}

const readLevel = () => getMotionState().level;

/**
 * The level alone, for components that never show the choice: a switch tap
 * does not re-render them, only the level change that follows it.
 */
export function useLevel(): MotionLevel {
  return useSyncExternalStore(
    subscribeMotion,
    readLevel,
    () => serverMotionState.level,
  );
}

const noSubscription = () => () => {};

/** False on the server and during hydration, true after. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(listener: () => void): () => void {
  const query = matchMedia(reducedMotionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Whether the device asks for reduced motion (false on the server). */
export function useDeviceReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}
