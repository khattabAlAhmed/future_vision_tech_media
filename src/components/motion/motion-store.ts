import {
  MOTION_COOKIE,
  motionLevels,
  readChoice,
  readSignals,
  resolveLevel,
  type MotionChoice,
  type MotionLevel,
} from "@/lib/motion/level";

// The motion level store (spec 0005, AC-12). The `data-motion` attribute and
// the `fv_motion` cookie are the state; this module only reads and writes
// them, so it works with or without MotionRuntime mounted. Browser only.

export interface MotionState {
  level: MotionLevel;
  choice: MotionChoice;
}

/** What the server renders: no attribute (light) and Auto. */
export const serverMotionState: MotionState = {
  level: "light",
  choice: "auto",
};

const listeners = new Set<() => void>();

// The last snapshot, so useSyncExternalStore sees a stable object.
let snapshot = serverMotionState;

/** The level alone: no cookie read, which is slow when many pieces ask. */
export function readLevel(): MotionLevel {
  const value = document.documentElement.getAttribute("data-motion");
  return motionLevels.find((level) => level === value) ?? "light";
}

export function getMotionState(): MotionState {
  const level = readLevel();
  const choice = readChoice(document.cookie);
  if (snapshot.level !== level || snapshot.choice !== choice) {
    snapshot = { level, choice };
  }
  return snapshot;
}

export function subscribeMotion(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(): void {
  for (const listener of listeners) listener();
}

/** Sets the level on <html>. Only the head script and this ever write it. */
export function applyLevel(level: MotionLevel): void {
  const root = document.documentElement;
  root.setAttribute("data-motion", level);
  root.setAttribute("data-motion-ready", "");
  notify();
}

/** The level for a choice, from the signals right now (never cached). */
export function resolveNow(
  choice: MotionChoice = readChoice(document.cookie),
): MotionLevel {
  return resolveLevel(readSignals(choice));
}

/** One year, `Path=/`, `SameSite=Lax`, `Secure` on https only; Auto deletes it. */
function writeChoice(choice: MotionChoice): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    choice === "auto"
      ? `${MOTION_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secure}`
      : `${MOTION_COOKIE}=${choice}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
}

/**
 * An explicit choice applies at once, with no reload (AC-4). The switch
 * shows it in the same frame; the level, which restyles the whole page,
 * follows right after that frame paints, so the tap stays quick (AC-11).
 */
export function setMotionChoice(choice: MotionChoice): void {
  writeChoice(choice);
  notify();
  requestAnimationFrame(() =>
    setTimeout(() => applyLevel(resolveNow(choice)), 0),
  );
}
