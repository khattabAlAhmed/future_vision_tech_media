import { kindLight } from "./lamps";
import { closePictures, lights } from "./pictures";
import type { Kind } from "./plan";
import { clamp } from "./screen";

// The light through the half moon of the big window (spec 0023.8). The lamp
// takes about half of the colour of the post's kind and shines through glass
// that keeps its own. On the plaster only a hand's breadth beside the opening
// and the moon takes a little of it. Each colour is worked out once.

export interface Glass {
  /** Puts the light of a kind on the canvas, as soon as it is there. */
  show: (kind: Kind) => void;
  /** Works one out before it is needed. */
  prepare: (kind: Kind) => Promise<unknown>;
}

/** The longest the page may stand still for this, in milliseconds. */
const slice = 6;

const linear = (value: number) => (value / 255) ** 2.2;
const screen = (light: number) => 255 * Math.min(1, light) ** (1 / 2.2);
const each = <T>(make: (part: 0 | 1 | 2) => T): [T, T, T] => [
  make(0),
  make(1),
  make(2),
];

function sheetOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function pixelsOf(src: string, width: number, height: number) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const context = sheetOf(width, height).getContext("2d", {
    willReadFrequently: true,
  });
  context?.drawImage(image, 0, 0, width, height);
  return context?.getImageData(0, 0, width, height).data;
}

export function createGlass(canvas: HTMLCanvasElement): Glass {
  const { width, height } = canvas;
  const sheets = new Map<Kind, Promise<HTMLCanvasElement | null>>();
  let sources: ReturnType<typeof readSources> | undefined;
  let wanted: Kind | undefined;

  const readSources = () =>
    Promise.all(
      [closePictures.glow, closePictures.window].map(({ src }) =>
        pixelsOf(src, width, height),
      ),
    );

  async function work(kind: Kind): Promise<HTMLCanvasElement | null> {
    const [glow, stone] = await (sources ??= readSources());
    const sheet = sheetOf(width, height);
    const context = sheet.getContext("2d");
    if (!glow || !stone || !context) return null;
    const image = context.createImageData(width, height);
    const { data } = image;
    const { strength } = lights[kind];
    const tint = each((part) => kindLight[kind][part] / strength);
    const white = [1, 0.9, 0.74] as const;
    const lamp = each((part) => white[part] * 0.55 + tint[part] * 0.45);
    const { opening, moon } = closePictures.window;
    const left = opening[0] * width;
    const top = opening[1] * height;
    const right = left + opening[2] * width;
    const bottom = top + opening[3] * height;
    const middle = (moon[0] + moon[2] / 2) * width;
    const foot = (moon[1] + moon[3]) * height;
    const across = (moon[2] / 2) * width;
    const down = moon[3] * height;
    const breadth = 0.05 * width;

    let since = performance.now();
    for (let y = 0; y < height; y++) {
      if (performance.now() - since > slice) {
        await new Promise((done) => setTimeout(done));
        since = performance.now();
      }
      for (let x = 0; x < width; x++) {
        const at = (y * width + x) * 4;
        const level = glow[at]! / 255;
        if (level < 0.03 || !stone[at + 3]) continue;
        const own = each((part) => linear(stone[at + part]!));
        const reach = Math.hypot((x - middle) / across, (y - foot) / down);
        const isInside = y <= foot + 2 && reach < 1.02;
        const glass = isInside ? clamp((level - 0.6) / 0.16, 0, 1) : 0;
        if (glass) {
          const most = Math.max(...own, 0.004);
          const depth =
            0.55 + 0.6 * linear(glow[at]!) + Math.min(0.5, most * 2.2);
          for (const part of [0, 1, 2] as const)
            data[at + part] = screen(
              ((own[part] / most) ** 1.25 * lamp[part] * 1.05 +
                tint[part] * 0.07) *
                depth,
            );
          data[at + 3] = 255 * glass;
          continue;
        }
        const beside = Math.hypot(
          Math.max(left - x, 0, x - right),
          Math.max(top - y, 0, y - bottom),
        );
        const round = isInside ? 0 : y < foot ? (reach - 1) * across : 1e3;
        const far = Math.min(beside - breadth, round);
        const near = clamp(1 - far / breadth, 0, 1) ** 2 * (isInside ? 0.6 : 1);
        for (const part of [0, 1, 2] as const)
          data[at + part] = screen(
            own[part] * 1.5 * (near * lamp[part] + 1 - near) +
              near * lamp[part] * 0.16,
          );
        data[at + 3] = 255 * Math.min(0.9, level * (0.35 + 1.25 * near));
      }
    }
    context.putImageData(image, 0, 0);
    return sheet;
  }

  const prepare = (kind: Kind) => {
    const known = sheets.get(kind);
    if (known) return known;
    // Without its light the window is only a little plainer.
    const coming = work(kind).catch(() => {
      sheets.delete(kind);
      sources = undefined;
      return null;
    });
    sheets.set(kind, coming);
    return coming;
  };

  return {
    prepare,
    show(kind) {
      wanted = kind;
      void prepare(kind).then((sheet) => {
        if (!sheet || wanted !== kind) return;
        const context = canvas.getContext("2d");
        context?.clearRect(0, 0, width, height);
        context?.drawImage(sheet, 0, 0);
      });
    },
  };
}
