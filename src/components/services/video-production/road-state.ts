// The advert from its script to its final version (spec 0023.7, AC-V8): which
// shot is on the table, the stages beside the divider, the shape of the final
// version, and which shot plays at a moment. Pure.

export const stageCount = 4;
export const lastStage = stageCount - 1;

/** The four shots of the advert, in seconds. */
export const shotSeconds = [3, 3, 4, 4] as const;
export const advertSeconds = shotSeconds.reduce<number>(
  (sum, seconds) => sum + seconds,
  0,
);

/** Wide, tall and square. */
export const frameShapes = [
  [16, 9],
  [9, 16],
  [1, 1],
] as const;

/** Where the divider stands when the page opens: drawing beside shoot. */
export const firstAt = 1.42;

export interface Road {
  shot: number;
  /** The stage that shows the most of itself. */
  stage: number;
  /** A place in `frameShapes`. Tall and square exist only of the final version. */
  frame: number;
  isPlaying: boolean;
  /** With no motion the play button shows one shot after another. */
  hasStepped: boolean;
}

export type RoadAction =
  /** The divider passes another stage, on its way or by hand. */
  | { type: "pass"; stage: number }
  /** The visitor sends the divider to a place. */
  | { type: "head"; at: number }
  | { type: "shot"; shot: number }
  | { type: "frame"; frame: number }
  | { type: "play" }
  /** The advert goes on to a shot of its own accord. */
  | { type: "roll"; shot: number }
  | { type: "step" }
  | { type: "stop" }
  | { type: "restart" };

export const newRoad: Road = {
  shot: 0,
  stage: Math.round(firstAt),
  frame: 0,
  isPlaying: false,
  hasStepped: false,
};

export function roadReducer(state: Road, action: RoadAction): Road {
  switch (action.type) {
    case "pass":
      return state.stage === action.stage
        ? state
        : { ...state, stage: action.stage };
    case "head": {
      const frame = action.at < lastStage - 0.01 ? 0 : state.frame;
      return state.frame === frame && !state.isPlaying
        ? state
        : { ...state, frame, isPlaying: false };
    }
    case "shot":
      return { ...state, shot: action.shot, isPlaying: false };
    case "frame":
      return { ...state, frame: action.frame };
    case "play":
      return { ...state, isPlaying: true };
    case "roll":
      return state.isPlaying ? { ...state, shot: action.shot } : state;
    case "step":
      return {
        ...state,
        shot: state.hasStepped ? (state.shot + 1) % shotSeconds.length : 0,
        hasStepped: true,
      };
    case "stop":
      return state.isPlaying ? { ...state, isPlaying: false } : state;
    case "restart":
      return newRoad;
  }
}

const within = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const onRoad = (at: number) => within(at, 0, lastStage);

export interface Sides {
  /** The two neighbouring stages. */
  before: number;
  after: number;
  /** How much of the frame the later one covers, from the start side. */
  share: number;
}

/**
 * What stands beside the divider. Exactly on a stage it is at the end of one
 * pair and at the start of the next: `isLeaving` takes the next.
 */
export function sidesOf(at: number, isLeaving = false): Sides {
  const place = onRoad(at);
  const whole = Math.floor(place);
  const isExact = place === whole;
  const before = within(
    isExact && !isLeaving ? whole - 1 : whole,
    0,
    lastStage - 1,
  );
  return { before, after: before + 1, share: within(place - before, 0, 1) };
}

/** How far the advert is when a shot begins, in seconds. */
export const startOf = (shot: number): number =>
  shotSeconds.slice(0, shot).reduce<number>((sum, seconds) => sum + seconds, 0);

/** The shot at a moment of the advert, or null when it is over. */
export function shotAt(time: number): { shot: number; ends: number } | null {
  const shot = shotSeconds.findIndex(
    (seconds, i) => time < startOf(i) + seconds,
  );
  return time < 0 || shot < 0 ? null : { shot, ends: startOf(shot + 1) };
}

export interface FrameBox {
  /** Where the 16 to 9 picture starts, from the left of the table's frame. */
  picture: number;
  /** The bare room on both sides, and the width between them. */
  left: number;
  right: number;
  width: number;
}

/**
 * Where a shape cuts the shot, in pixels: as near as it can to `focus`, a
 * share of the picture's width, and never past the picture's edge.
 */
export function frameBox(
  table: { width: number; height: number },
  frame: number,
  focus: number,
): FrameBox {
  const [across, down] = frameShapes[frame] ?? frameShapes[0];
  const whole = Math.max(table.width, (table.height * 16) / 9);
  const width =
    frame === 0
      ? table.width
      : Math.min(table.width, (table.height * across) / down);
  const middle = within(focus * whole, width / 2, whole - width / 2);
  const picture =
    whole > table.width
      ? within(table.width / 2 - middle, table.width - whole, 0)
      : 0;
  const left = picture + middle - width / 2;
  return { picture, left, right: table.width - left - width, width };
}
