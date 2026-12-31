// Loads the frames of one film, opens them and paints them on one canvas
// (spec 0023.9). The small files stay in memory; the open pictures, which are
// large, only while they are of use.

/** A frame of the film by its number, or one of the loop by its name. */
export type Frame = number | `run-${number}`;

export interface FilmPlayer {
  has: (frame: Frame) => boolean;
  /** Loads what is missing, a few at a time, in the order given. */
  load: (frames: readonly Frame[]) => Promise<void>;
  /** One frame, or a second one laid over it. False when it is not there. */
  show: (frame: Frame, over?: Frame, share?: number) => boolean;
  /** A moment of the film, between two frames or on the nearest one there. */
  showAt: (moment: number) => boolean;
  /** Closes every open picture but these. */
  keep: (frames: readonly Frame[]) => void;
  end: () => void;
}

/** How many files load at the same time. */
const lanes = 6;

const fileOf = (frame: Frame) =>
  typeof frame === "string" ? frame : `f-${String(frame).padStart(2, "0")}`;

export function filmPlayer(
  canvas: HTMLCanvasElement,
  /** The folder of the frames, with the sign at its end. */
  folder: string,
  onFrame: () => void,
): FilmPlayer {
  const files = new Map<Frame, Blob>();
  const open = new Map<Frame, ImageBitmap>();
  const asked = new Map<Frame, Promise<void>>();
  const paper = canvas.getContext("2d", { alpha: false });
  let hasEnded = false;
  let shown = "";

  async function fileFor(frame: Frame): Promise<Blob> {
    const known = files.get(frame);
    if (known) return known;
    const answer = await fetch(`${folder}${fileOf(frame)}.avif`);
    if (!answer.ok) throw new Error(`${answer.status}`);
    return answer.blob();
  }
  async function fetchFrame(frame: Frame) {
    try {
      const file = await fileFor(frame);
      if (hasEnded) return;
      files.set(frame, file);
      const picture = await createImageBitmap(file);
      if (hasEnded) return picture.close();
      open.set(frame, picture);
      onFrame();
    } catch {
      // The nearest frame stands in for this one.
    } finally {
      asked.delete(frame);
    }
  }
  function get(frame: Frame) {
    const now = asked.get(frame) ?? fetchFrame(frame);
    asked.set(frame, now);
    return now;
  }

  const player: FilmPlayer = {
    has: (frame) => open.has(frame),
    async load(frames) {
      const rest = frames.filter((frame) => !open.has(frame));
      const lane = async () => {
        for (let next = rest.shift(); next !== undefined; next = rest.shift()) {
          if (hasEnded) return;
          await get(next);
        }
      };
      await Promise.all(Array.from({ length: lanes }, lane));
    },
    show(frame, over, share = 0) {
      const under = open.get(frame);
      if (!under || !paper) return false;
      const upper =
        over !== undefined && share > 0 ? open.get(over) : undefined;
      const name = upper ? `${frame} ${over} ${share.toFixed(3)}` : `${frame}`;
      if (name === shown) return true;
      shown = name;
      const { width, height } = canvas;
      paper.globalAlpha = 1;
      paper.drawImage(under, 0, 0, width, height);
      if (upper) {
        paper.globalAlpha = share;
        paper.drawImage(upper, 0, 0, width, height);
      }
      return true;
    },
    showAt(moment) {
      const frame = Math.floor(moment);
      const share = moment - frame < 0.01 ? 0 : moment - frame;
      if (open.has(frame) && (share === 0 || open.has(frame + 1)))
        return player.show(frame, frame + 1, share);
      const near = [...open.keys()]
        .filter((name) => typeof name === "number")
        .toSorted((a, b) => Math.abs(a - moment) - Math.abs(b - moment))[0];
      return near !== undefined && player.show(near);
    },
    keep(frames) {
      for (const [frame, picture] of open) {
        if (frames.includes(frame)) continue;
        picture.close();
        open.delete(frame);
      }
    },
    end() {
      hasEnded = true;
      player.keep([]);
      files.clear();
    },
  };
  return player;
}
