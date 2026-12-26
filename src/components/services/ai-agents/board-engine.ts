import { readLevel, subscribeMotion } from "@/components/motion/motion-store";

import type { Join } from "./board-names";
import {
  carried,
  carryLength,
  endNames,
  hangCord,
  plugIn,
  pointsOn,
  stepCord,
  stepLength,
  stirOf,
  sunk,
  type BoardSize,
  type Cord,
  type CordPoint,
  type EndName,
  type Plug,
} from "./cord";
import type { Spot } from "./lamp";
import { boardPictures } from "./pictures";
import { watchAwake } from "./screen";

// Moves the cord of the switchboard (spec 0023.4, AC-A8). One loop writes on
// the plugs and on the canvas itself, and stops when the cord hangs still. Off
// the screen, in a hidden tab and below the full level a change is there at
// once. A drawing in space, so left and right are meant.

export interface BoardEngine {
  /** Puts the plug of one end into the hole it was given by name. */
  plugInto: (join: Join, end: EndName) => void;
  grab: (event: PointerEvent, end: EndName) => void;
  stop: () => void;
}

/** sections.css puts the channels over the systems at the same width. */
const tallBoard = "(width < 47.5rem)";
/** The canvas goes on under the board, where the cord may hang. */
const under = 90;
/** A cord this quiet for this many frames is at rest. */
const calm = { stir: 0.05, frames: 20 };
/** How near a hole a plug has to be dropped. */
const near = { wide: 74, tall: 52 };

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** The colours of the cord. sections.css holds them, as `--aa-cord-shadow`. */
function colorsOf(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const color = (name: string) =>
    style.getPropertyValue(`--aa-cord-${name}`).trim();
  return {
    shadow: color("shadow"),
    edge: color("edge"),
    body: color("body"),
    weave: color("weave"),
    low: color("low"),
    high: color("high"),
  };
}

/** The woven cord: its shadow, its amber, three rows of diamonds, its light. */
function paint(
  pen: CanvasRenderingContext2D,
  points: readonly CordPoint[],
  thick: number,
  colors: ReturnType<typeof colorsOf>,
) {
  const line = (width: number, color: string, dx = 0, dy = 0, alpha = 1) => {
    pen.beginPath();
    for (const { x, y } of points) pen.lineTo(x + dx, y + dy);
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.globalAlpha = alpha;
    pen.stroke();
    pen.globalAlpha = 1;
  };
  pen.lineJoin = "round";
  line(thick * 1.7, colors.shadow, 8, 13, 0.1);
  line(thick * 1.3, colors.shadow, 8, 13, 0.14);
  line(thick * 0.9, colors.shadow, 8, 13, 0.2);
  line(thick, colors.edge);
  line(thick - 1, colors.body);
  pen.beginPath();
  pen.fillStyle = colors.weave;
  const [long, wide] = [thick * 0.25, thick * 0.155];
  points.forEach(({ x, y, u, v }, i) => {
    if (i % 2 === 0) return;
    for (const row of [-0.33, 0, 0.33]) {
      const at = { x: x - v * row * thick, y: y + u * row * thick };
      pen.moveTo(at.x - u * long, at.y - v * long);
      pen.lineTo(at.x + v * wide, at.y - u * wide);
      pen.lineTo(at.x + u * long, at.y + v * long);
      pen.lineTo(at.x - v * wide, at.y + u * wide);
      pen.closePath();
    }
  });
  pen.fill();
  // Round: light from above and shade below, whatever way the cord runs.
  line(thick * 0.3, colors.low, 1.4, thick * 0.3, 0.34);
  line(thick * 0.14, colors.high, -0.8, thick * -0.26, 0.5);
}

export function startBoard(
  board: HTMLElement,
  first: Join,
  /** A plug was dropped into another hole of its side. */
  onDrop: (name: string) => void,
): BoardEngine | null {
  const canvas = board.querySelector("canvas");
  const pen = canvas?.getContext("2d");
  const bodies = {
    channel: board.querySelector<HTMLElement>('[data-end="channel"]'),
    system: board.querySelector<HTMLElement>('[data-end="system"]'),
  };
  if (!canvas || !pen) return null;
  const colors = colorsOf(canvas);
  const tall = matchMedia(tallBoard);
  let join = first;
  let size: BoardSize & { long: number; high: number } = {
    width: 0,
    height: 0,
    isTall: false,
    isRtl: false,
    plug: 0,
    long: 0,
    high: 0,
  };
  let cord: Cord | null = null;
  let moves: Partial<
    Record<EndName, { from: Plug; to: Plug; start: number; length: number }>
  > = {};
  let hand: { end: EndName; control: AbortController } | null = null;
  let isAwake = false;
  let isStopped = false;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let quiet = 0;

  /* --------------------------------------------------------- the measures */

  const holesOf = (end: EndName) => {
    const origin = board.getBoundingClientRect();
    const [x, y] = boardPictures.jack.hole;
    return [...board.querySelectorAll<HTMLElement>(`[data-jack=${end}]`)].map(
      (jack) => {
        const box = jack.getBoundingClientRect();
        return {
          name: jack.dataset.name ?? "",
          x: box.left - origin.left + box.width * x,
          y: box.top - origin.top + box.height * y,
        };
      },
    );
  };
  const seated = (end: EndName): Plug => {
    const hole = holesOf(end).find(({ name }) => name === join[end]);
    return plugIn(end, hole ?? { x: 0, y: 0 }, size, cord?.plugs[end].lean);
  };
  const measure = () => {
    const { clientWidth: width, clientHeight: height } = board;
    const { plug } = boardPictures;
    const long = tall.matches ? 100 : clamp(width * 0.115, 120, 152);
    const dots = Math.min(2, devicePixelRatio || 1);
    size = {
      width,
      height,
      isTall: tall.matches,
      isRtl: getComputedStyle(board).direction === "rtl",
      plug: (plug.cord[0] - plug.tip[0]) * long,
      long,
      high: (long * plug.webp.height) / plug.webp.width,
    };
    canvas.width = width * dots;
    canvas.height = (height + under) * dots;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height + under}px`;
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    for (const end of endNames) {
      const style = bodies[end]?.style;
      if (!style) continue;
      style.width = `${long}px`;
      style.height = `${size.high}px`;
      style.transformOrigin = `${plug.tip[0] * long}px ${plug.tip[1] * size.high}px`;
    }
  };

  /* ---------------------------------------------------------- the drawing */

  const draw = () => {
    if (!cord) return;
    const { long, high } = size;
    const { tip, cordThick } = boardPictures.plug;
    for (const end of endNames) {
      const body = bodies[end];
      if (!body) continue;
      const { x, y, angle, depth } = cord.plugs[end];
      const deep = size.plug * sunk * depth;
      const [u, v] = [Math.cos(angle), Math.sin(angle)];
      const left = x - tip[0] * long - u * deep;
      const top = y - tip[1] * high - v * deep;
      body.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) rotate(${angle.toFixed(4)}rad) scaleY(${u < 0 ? -1 : 1})`;
      // The part inside the hole is not seen.
      const cut = (100 * (deep + tip[0] * long)) / long;
      body.style.setProperty(
        "--aa-cut",
        depth > 0.02 ? `${cut.toFixed(1)}%` : "-20%",
      );
    }
    const thick = cordThick * high;
    pen.clearRect(0, 0, size.width, size.height + under);
    paint(pen, pointsOn(cord, thick * 0.27), thick, colors);
  };

  const sleep = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    owed = 0;
  };
  const hang = () => {
    sleep();
    hand?.control.abort();
    moves = {};
    measure();
    if (size.width === 0) return;
    cord = null;
    cord = hangCord(
      { channel: seated("channel"), system: seated("system") },
      size,
    );
    draw();
    board.toggleAttribute("data-ready", true);
  };

  /* --------------------------------------------------------- the movement */

  const put = (end: EndName, plug: Plug) => {
    if (cord) cord = { ...cord, plugs: { ...cord.plugs, [end]: plug } };
  };
  const step = (now: number) => {
    if (!cord) return;
    const passed = clamp(now - last, 0, 50);
    last = now;
    for (const end of endNames) {
      const move = moves[end];
      if (!move) continue;
      const share = clamp((now - move.start) / move.length, 0, 1);
      put(end, carried(move.from, move.to, share));
      if (share === 1) delete moves[end];
    }
    const loose = endNames.filter((end) => moves[end] || hand?.end === end);
    for (owed += passed; owed >= stepLength; owed -= stepLength)
      cord = stepCord(cord, size, loose);
    draw();
    const isStill = stirOf(cord) < calm.stir && loose.length === 0;
    quiet = isStill ? quiet + 1 : 0;
    frame = quiet > calm.frames ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
    quiet = 0;
    if (frame) return;
    last = performance.now();
    owed = 0;
    frame = requestAnimationFrame(step);
  };
  const carry = (end: EndName) => {
    if (!cord) return;
    const from = cord.plugs[end];
    const to = seated(end);
    moves[end] = {
      from,
      to,
      start: performance.now(),
      length: carryLength(from, to),
    };
    wake();
  };

  /* ------------------------------------------------------------ the start */

  const fit = () => {
    const { clientWidth, clientHeight } = board;
    if (clientWidth !== size.width || clientHeight !== size.height) hang();
  };
  const sizes = new ResizeObserver(fit);
  sizes.observe(board);
  /** Whatever still moves is there. */
  const settle = () => {
    if (frame || hand) hang();
  };
  const unwatch = watchAwake(board, (now) => {
    isAwake = now;
    if (!now) settle();
  });
  const unsubscribe = subscribeMotion(settle);
  void document.fonts.ready.then(() => {
    if (!isStopped) hang();
  });
  hang();

  return {
    plugInto: (next, end) => {
      join = next;
      const level = readLevel();
      if (level === "full" && isAwake) return carry(end);
      hang();
      if (level !== "light") return;
      for (const part of [bodies[end], canvas])
        part?.animate({ opacity: [0, 1] }, 220);
    },
    grab: (event, end) => {
      const body = bodies[end];
      if (event.button !== 0 || readLevel() !== "full" || !body || !cord)
        return;
      event.preventDefault();
      body.setPointerCapture(event.pointerId);
      hand?.control.abort();
      delete moves[end];
      const control = new AbortController();
      const { signal } = control;
      const spotOf = ({ clientX, clientY }: PointerEvent): Spot => {
        const { left, top } = board.getBoundingClientRect();
        return { x: clientX - left, y: clientY - top };
      };
      const start = spotOf(event);
      const { x, y } = cord.plugs[end];
      const from = { x: x - start.x, y: y - start.y };
      let isMoved = false;
      hand = { end, control };
      signal.addEventListener("abort", () => {
        hand = null;
      });
      const move = (moved: PointerEvent) => {
        if (!cord) return;
        const plug = cord.plugs[end];
        const at = spotOf(moved);
        const to = { x: at.x + from.x, y: at.y + from.y };
        if (!isMoved && Math.hypot(to.x - plug.x, to.y - plug.y) < 5) return;
        isMoved = true;
        const { angle } = plugIn(end, to, size, plug.lean);
        const rest = size.isTall ? seated(end).angle : angle;
        put(end, {
          ...plug,
          x: clamp(to.x, -10, size.width + 10),
          y: clamp(to.y, -20, size.height + 30),
          angle: rest + clamp((to.x - plug.x) * 0.012, -0.25, 0.25),
          depth: Math.max(0, plug.depth - 0.25),
        });
        wake();
      };
      const drop = () => {
        control.abort();
        if (!isMoved || !cord) return;
        const plug = cord.plugs[end];
        const far = (spot: Spot) =>
          Math.hypot(spot.x - plug.x, spot.y - plug.y);
        const [hole] = holesOf(end).sort((a, b) => far(a) - far(b));
        const reach = size.isTall ? near.tall : near.wide;
        if (hole && far(hole) < reach && hole.name !== join[end]) {
          join = { ...join, [end]: hole.name };
          onDrop(hole.name);
        }
        carry(end);
      };
      addEventListener("pointermove", move, { signal });
      addEventListener("pointerup", drop, { signal });
      addEventListener("pointercancel", drop, { signal });
    },
    stop: () => {
      isStopped = true;
      sleep();
      hand?.control.abort();
      sizes.disconnect();
      unwatch();
      unsubscribe();
      board.removeAttribute("data-ready");
    },
  };
}
