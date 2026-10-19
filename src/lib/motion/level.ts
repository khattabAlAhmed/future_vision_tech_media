// The motion level rules (spec 0005, AC-2 and AC-4). The head script is built
// from these same functions with String(fn), so each one stays self
// contained: no imports, no outside constants, no comments in the body.

export type MotionChoice = "auto" | "light" | "full";
export type MotionLevel = "full" | "light" | "still";

export const motionLevels = ["full", "light", "still"] as const;

/** The visitor's saved choice. Absent means Auto (spec 0005, data model). */
export const MOTION_COOKIE = "fv_motion";

export interface LevelInput {
  choice: MotionChoice;
  reducedMotion: boolean;
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

/** The State transitions table. A signal the browser does not report is not weak. */
export function resolveLevel(input: LevelInput): MotionLevel {
  if (input.choice === "full") return "full";
  if (input.reducedMotion) return "still";
  if (input.choice === "light") return "light";
  const type = input.effectiveType;
  const weak =
    input.saveData === true ||
    type === "slow-2g" ||
    type === "2g" ||
    type === "3g" ||
    (typeof input.downlink === "number" &&
      input.downlink > 0 &&
      input.downlink < 1.5) ||
    (typeof input.deviceMemory === "number" && input.deviceMemory <= 4) ||
    (typeof input.hardwareConcurrency === "number" &&
      input.hardwareConcurrency <= 4);
  return weak ? "light" : "full";
}

/** The choice in a `document.cookie` string; anything unknown is Auto. */
export function readChoice(cookie: string): MotionChoice {
  const match = /(?:^|;\s*)fv_motion=([^;]*)/.exec(cookie);
  const value = match ? match[1] : "";
  return value === "light" || value === "full" ? value : "auto";
}

/** The device signals right now, read fresh every call (AC-10). */
export function readSignals(choice: MotionChoice): LevelInput {
  const nav = navigator as Navigator & {
    connection?: {
      saveData?: boolean;
      effectiveType?: string;
      downlink?: number;
    };
    deviceMemory?: number;
  };
  const connection = nav.connection;
  return {
    choice: choice,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: connection ? connection.saveData : undefined,
    effectiveType: connection ? connection.effectiveType : undefined,
    downlink: connection ? connection.downlink : undefined,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  };
}
