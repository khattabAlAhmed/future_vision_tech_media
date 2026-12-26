import type { Point } from "../shared/pictures";
import type { Rig, Room, Spot, Wish, WordBox } from "./lamp";
import { lampPictures } from "./pictures";
import { smallScreen } from "./screen";
import { livePaper, paperNames, type PaperName } from "./showroom";

// The desk as the lamp sees it (spec 0023.4, AC-A5): where the papers and the
// words are on this screen, how large the lamp is beside them, and where it
// would like to stand for each. A drawing in space, so left and right are
// meant, and every place counts from the stage's own corner.

export interface Box extends Spot {
  width: number;
  height: number;
}

/** A part of the lamp on this screen. */
export interface PartSize {
  width: number;
  height: number;
  /** The point of the picture it turns on. */
  pivot: Spot;
  /** The ends of an arm keep their shape: only its middle is made longer. */
  cap: number;
  /** From that joint to the next, and the angle between them as drawn. */
  length: number;
  tilt: number;
}

export type LampPartName = "base" | "arm" | "forearm" | "head";

interface PaperView {
  box: Box;
  /** The middle of its words, and of each line. */
  middle: Spot;
  lines: readonly number[];
}

/** A row of words. Those of a paper count only while they can be seen. */
interface PlacedWord extends WordBox {
  paper: PaperName | null;
  /** On the empty place, and not on the paper. */
  isUnder: boolean;
}

export interface View {
  width: number;
  isRtl: boolean;
  isSmall: boolean;
  desk: Box;
  papers: Partial<Record<PaperName, PaperView>>;
  words: readonly PlacedWord[];
  /** The width of the head, which gives every other size. */
  scale: number;
  sizes: Record<LampPartName, PartSize>;
  rig: Rig;
}

/** How much of an arm's picture is one of its ends. desk.css cuts it there. */
const armCap = 0.24;

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** A picture at a width, or as long as it takes from one joint to the next. */
function sizeOf(
  { width, height }: { width: number; height: number },
  wide: number,
  [from, to = from]: readonly [Point, Point?],
  wanted?: number,
): PartSize {
  const high = (wide * height) / width;
  const dx = (to[0] - from[0]) * wide;
  const dy = (to[1] - from[1]) * high;
  const more = wanted === undefined ? 0 : wanted - Math.hypot(dx, dy);
  return {
    width: wide + more,
    height: high,
    pivot: { x: from[0] * wide, y: from[1] * high },
    cap: wide * armCap,
    length: Math.hypot(dx + more, dy),
    tilt: Math.atan2(dy, dx + more),
  };
}

/** Text nobody reads on the stage, or that the lamp may cover. */
const notWords = ".sr-only, .aa-ans, .aa-trace, .aa-room i, .aa-pile";

/** Every row of words on the stage, the hidden ones on the desk too. */
function wordsOn(
  stage: HTMLElement,
  origin: DOMRect,
  isSmall: boolean,
): PlacedWord[] {
  const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const found: PlacedWord[] = [];
  while (walker.nextNode()) {
    const { currentNode: node } = walker;
    const parent = node.parentElement;
    const paper = parent?.closest<HTMLElement>("[data-paper]")?.dataset.paper;
    if (!parent || !node.textContent?.trim() || parent.closest(notWords))
      continue;
    if (isSmall && !paper) continue;
    range.selectNodeContents(node);
    for (const row of range.getClientRects()) {
      if (row.width <= 3) continue;
      // The letters, without the air over and under them.
      const air = row.height * 0.12;
      found.push({
        paper: paperNames.find((name) => name === paper) ?? null,
        isUnder: Boolean(parent.closest(".aa-hole")),
        left: row.left - origin.left,
        right: row.right - origin.left,
        top: row.top - origin.top + air,
        bottom: row.bottom - origin.top - air,
      });
    }
  }
  return found;
}

/** Everything the lamp needs to know, or null when there is no desk. */
export function measureView(stage: HTMLElement): View | null {
  const table = stage.querySelector(".aa-desk");
  const origin = stage.getBoundingClientRect();
  if (!table || origin.width === 0) return null;
  const boxOf = (element: Element): Box => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left - origin.left, y: top - origin.top, width, height };
  };
  const isRtl = getComputedStyle(stage).direction === "rtl";
  const isSmall = matchMedia(smallScreen).matches;
  const papers = Object.fromEntries(
    paperNames.flatMap((name): [PaperName, PaperView][] => {
      const sheet = stage.querySelector(`[data-paper="${name}"]`);
      const text = sheet?.querySelector<HTMLElement>(".aa-text");
      if (!sheet || !text) return [];
      const box = boxOf(sheet);
      const top = box.y + text.offsetTop;
      return [
        [
          name,
          {
            box,
            middle: {
              x:
                box.x +
                text.offsetLeft +
                text.offsetWidth * (isRtl ? 0.56 : 0.44),
              y: top + text.offsetHeight * 0.45,
            },
            lines: [...text.querySelectorAll("li")].map(
              (line) => top + line.offsetTop + line.offsetHeight / 2,
            ),
          },
        ],
      ];
    }),
  );
  const desk = boxOf(table);
  // In a low window the papers are small on a wide desk, and so is the lamp.
  const paperWidth = papers.delivery?.box.width ?? desk.width;
  const scale = isSmall
    ? clamp(desk.width * 0.31, 112, 150)
    : clamp(Math.min(desk.width * 0.178, paperWidth * 0.68), 140, 230);
  const seen = { width: origin.width, isRtl, isSmall, desk, papers, scale };
  return {
    ...seen,
    words: wordsOn(stage, origin, isSmall),
    ...lampOn(seen),
  };
}

type Seen = Omit<View, "words" | "sizes" | "rig">;

/** So far in from the side where lines end. */
export const fromEnd = ({ isRtl, width }: Seen, far: number): number =>
  isRtl ? far : width - far;

/** The lamp's parts. Its arms are as long as the first answer needs. */
function lampOn(seen: Seen): Pick<View, "sizes" | "rig"> {
  const { isRtl, isSmall, desk, papers, scale } = seen;
  const { base, arm, forearm, head } = lampPictures;
  const headSize = sizeOf(head.webp, scale, [head.joint, head.eye]);
  const at = isSmall
    ? { x: fromEnd(seen, desk.width * -0.2), y: desk.y - scale * 0.9 }
    : {
        x: fromEnd(seen, scale * 0.29),
        y: desk.y + scale * (desk.y > 60 ? -0.02 : 0.1),
      };
  const wish = wishFor(seen, "delivery", 1, false);
  const [eye = wish.at] = wish.eyes;
  const lengths = (): [number, number] => {
    if (isSmall) {
      const long = Math.max(scale * 2.05, distance(eye, at) * 0.56);
      return [long, long];
    }
    // The arm goes down beside the papers, and the forearm lies in the lane
    // between the two rows.
    const over = papers.returns?.box;
    const under = papers.rules?.box;
    const lane =
      over && under ? (over.y + over.height + under.y) / 2 + 3 : eye.y;
    const down = lane - at.y;
    const long = Math.abs(down) * 1.022;
    const aside = Math.sqrt(long ** 2 - down ** 2) * (isRtl ? 1 : -1);
    const look = Math.atan2(wish.at.y - eye.y, wish.at.x - eye.x);
    const neck = {
      x: eye.x - headSize.length * Math.cos(look),
      y: eye.y - headSize.length * Math.sin(look),
    };
    return [long, distance(neck, { x: at.x + aside, y: lane })];
  };
  const [long, short] = lengths();
  const sizes = {
    base: sizeOf(base.webp, scale * base.scale, [base.pivot]),
    arm: sizeOf(arm.webp, scale * arm.scale, arm.ends, long),
    forearm: sizeOf(forearm.webp, scale * forearm.scale, forearm.ends, short),
    head: headSize,
  };
  return {
    sizes,
    rig: {
      base: at,
      arm: sizes.arm.length,
      forearm: sizes.forearm.length,
      head: headSize.length,
      bend: isRtl ? 1 : -1,
      throwLength: scale * 1.25,
    },
  };
}

/**
 * Where the lamp would like to stand: at a corner of the paper, on the side of
 * the lane between the rows. Over a paper that is gone, on the lower part of
 * its empty place.
 */
export function wishFor(
  { isRtl, isSmall, desk, papers }: Seen,
  paper: PaperName,
  line: number | undefined,
  isAway: boolean,
): Wish {
  const view = papers[paper];
  if (!view) return { eyes: [], at: { x: desk.x, y: desk.y } };
  const { box, middle, lines } = view;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (isAway)
    return {
      eyes: [{ x: center.x, y: box.y + box.height * (isSmall ? 0.7 : 0.71) }],
      at: { x: center.x, y: box.y + box.height * 0.36 },
      isTight: true,
    };
  const at = {
    x: middle.x,
    y: line === undefined ? middle.y : (lines[line] ?? middle.y),
  };
  /** It follows the lines a little, up and down. */
  const lean = (at.y - center.y) * 0.12;
  const far = isRtl ? box.x : box.x + box.width;
  const near = isRtl ? box.x + box.width : box.x;
  const inward = box.width * (isRtl ? 1 : -1);
  if (isSmall)
    return {
      eyes: [{ x: far + inward * 0.04, y: box.y + box.height * 0.02 + lean }],
      at,
    };
  if (paper === livePaper)
    return {
      eyes: [{ x: far - inward * 0.07, y: box.y + box.height * 0.42 + lean }],
      at,
    };
  const isUpper = center.y < desk.y + desk.height / 2;
  const y = box.y + box.height * (isUpper ? 1.035 : -0.07) + lean;
  return {
    eyes: [
      { x: far + inward * 0.03, y },
      { x: near - inward * 0.03, y },
    ],
    at,
  };
}

/** What the lamp must not cover, given the papers that are away. */
export function roomIn(
  { words, isSmall, scale, sizes, width }: View,
  paper: PaperName,
  isAway: (paper: PaperName) => boolean,
): Room {
  const half = (part: "arm" | "forearm") => {
    const [, top, , bottom] = lampPictures[part].box;
    return ((bottom - top) * sizes[part].height) / 2 + 3;
  };
  return {
    words: words.filter(
      (word) =>
        word.paper === null ||
        (isAway(word.paper) === word.isUnder &&
          (!isSmall || word.paper === paper)),
    ),
    head: scale * 0.352 + 3,
    arm: half("arm"),
    forearm: half("forearm"),
    width,
    isElbowIn: !isSmall,
  };
}
