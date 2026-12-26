import type { Spot } from "./lamp";

// The cord of the switchboard (spec 0023.4, AC-A8): a chain of small links that
// hangs between two plugs under its own weight and is too stiff to fold. Each
// plug leans the way the cord pulls it. Pure: every function gives new values
// and leaves the old ones. board-engine.ts measures the holes, moves the cord
// by time, and draws it.

export const endNames = ["channel", "system"] as const;
export type EndName = (typeof endNames)[number];

export interface Plug extends Spot {
  /** The way it points out of its hole, in radians. */
  angle: number;
  /** How deep it is in the hole, from 0 to 1. */
  depth: number;
  /** How far down from level it leans, and to which side. */
  lean: number;
  side: 1 | -1;
}

/** The board on this screen. */
export interface BoardSize {
  width: number;
  height: number;
  /** The channels stand over the systems, and not beside them. */
  isTall: boolean;
  isRtl: boolean;
  /** From the tip of a plug to where the cord leaves it. */
  plug: number;
}

/** A link, and where it was one step ago: the difference is its speed. */
interface Link extends Spot {
  ox: number;
  oy: number;
}

export type Plugs = Readonly<Record<EndName, Plug>>;

export interface Cord {
  links: readonly Link[];
  /** The length of one link. */
  reach: number;
  plugs: Plugs;
}

export const linkCount = 30;
/** The time one step stands for, in milliseconds. */
export const stepLength = 8;
/** How much of a plug is inside the hole. */
export const sunk = 0.3;

const last = linkCount - 1;
const gravity = 0.42;
const drag = 0.985;
/** How often the links pull each other straight in one step. */
const pulls = 16;
/** How much each link follows the two beside it: the stiffness. */
const bend = 0.3;
/** Steps enough for any cord to come to rest. */
const settling = 700;

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);
const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/** How far down a plug may lean, so the cord has its way free of the names. */
const leansOf = (end: EndName, { isTall }: BoardSize): [number, number] =>
  !isTall ? [-0.15, 1.15] : end === "channel" ? [0.6, 1.1] : [1.25, 1.55];

const angleOf = ({ side, lean }: Pick<Plug, "side" | "lean">) =>
  side > 0 ? lean : Math.PI - lean;

/** A plug in a hole. It leans to the other side of the board. */
export function plugIn(
  end: EndName,
  hole: Spot,
  size: BoardSize,
  lean = size.isTall ? leansOf(end, size)[0] : 0.6,
): Plug {
  const isAtStart = size.isTall
    ? hole.x < size.width / 2
    : (end === "channel") !== size.isRtl;
  const side = isAtStart ? 1 : -1;
  return {
    x: hole.x,
    y: hole.y,
    angle: angleOf({ side, lean }),
    depth: 1,
    lean,
    side,
  };
}

/** Where the cord leaves a plug. */
export function cordEnd(
  { x, y, angle, depth }: Plug,
  { plug }: BoardSize,
): Spot {
  const far = plug * (1 - sunk * depth);
  return { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far };
}

/** A plug that sits in its hole slowly turns the way the cord pulls it. */
function follow(
  end: EndName,
  plug: Plug,
  first: Spot | undefined,
  next: Spot | undefined,
  size: BoardSize,
): Plug {
  if (!first || !next) return plug;
  const pulled = Math.atan2(next.y - first.y, (next.x - first.x) * plug.side);
  const wanted = clamp(pulled, ...leansOf(end, size));
  const lean = plug.lean + (wanted - plug.lean) * 0.03;
  return { ...plug, lean, angle: angleOf({ side: plug.side, lean }) };
}

/** How long a link should be: the cord hangs deep where the board has room. */
function wantedReach(from: Spot, to: Spot, { height, isTall }: BoardSize) {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const under = height + (isTall ? 40 : 26) - Math.max(from.y, to.y);
  const room = Math.max(24, under);
  const slack = isTall
    ? Math.min(96, room * 1.7)
    : Math.min(150, (8 * room * room) / (3 * far));
  return (far * 1.02 + slack) / last;
}

/** The cord a moment later. `loose` are the plugs a hand or a carry moves. */
export function stepCord(
  { links: before, reach: was, plugs: held }: Cord,
  size: BoardSize,
  loose: readonly EndName[] = [],
): Cord {
  const turn = (end: EndName, first?: Spot, next?: Spot) =>
    loose.includes(end) ? held[end] : follow(end, held[end], first, next, size);
  const plugs = {
    channel: turn("channel", before[0], before[2]),
    system: turn("system", before[last], before[last - 2]),
  };
  const from = cordEnd(plugs.channel, size);
  const to = cordEnd(plugs.system, size);
  const wanted = wantedReach(from, to, size);
  const reach = was ? was + clamp(wanted - was, -0.12, 0.12) : wanted;
  const middle = size.width / 2;

  const links = before.map(({ x, y, ox, oy }) => ({
    // Down the free way in the middle, where the board is tall.
    x:
      x +
      (x - ox) * drag +
      (size.isTall ? clamp((middle - x) * 0.004, -0.14, 0.14) : 0),
    y: y + (y - oy) * drag + gravity,
    ox: x,
    oy: y,
  }));
  /** The cord goes on in the plug's own direction. */
  const lead = (link: Link | undefined, end: Spot, angle: number) => {
    if (!link) return;
    link.x = mix(link.x, end.x + Math.cos(angle) * reach * 0.98, 0.6);
    link.y = mix(link.y, end.y + Math.sin(angle) * reach * 0.98, 0.6);
  };
  const holdEnds = () => {
    Object.assign(links[0] ?? {}, from);
    Object.assign(links[last] ?? {}, to);
  };
  for (let pull = 0; pull < pulls; pull++) {
    holdEnds();
    lead(links[1], from, plugs.channel.angle);
    lead(links[last - 1], to, plugs.system.angle);
    for (let i = 1; i < last; i++) {
      const [a, link, b] = [links[i - 1], links[i], links[i + 1]];
      if (!a || !link || !b) continue;
      const dx = ((a.x + b.x) / 2 - link.x) * bend;
      const dy = ((a.y + b.y) / 2 - link.y) * bend;
      link.x += dx;
      link.y += dy;
      if (i > 1) {
        a.x -= dx / 2;
        a.y -= dy / 2;
      }
      if (i < last - 1) {
        b.x -= dx / 2;
        b.y -= dy / 2;
      }
    }
    for (let i = 0; i < last; i++) {
      const [a, b] = [links[i], links[i + 1]];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const far = Math.hypot(dx, dy) || 1;
      const share = (far - reach) / far / 2;
      if (i > 0) {
        a.x += dx * share;
        a.y += dy * share;
      }
      if (i < last - 1) {
        b.x -= dx * share;
        b.y -= dy * share;
      }
    }
  }
  return { links, reach, plugs };
}

/** A cord at rest between two plugs. */
export function hangCord(plugs: Plugs, size: BoardSize): Cord {
  const from = cordEnd(plugs.channel, size);
  const to = cordEnd(plugs.system, size);
  const aside = size.isTall ? (size.width / 2 - (from.x + to.x) / 2) * 1.4 : 0;
  const links = Array.from({ length: linkCount }, (_, i) => {
    const bow = Math.sin((i / last) * Math.PI);
    const x = mix(from.x, to.x, i / last) + aside * bow;
    const y = mix(from.y, to.y, i / last) + bow * 60;
    return { x, y, ox: x, oy: y };
  });
  let cord: Cord = { links, reach: 0, plugs };
  for (let i = 0; i < settling; i++) cord = stepCord(cord, size);
  return {
    ...cord,
    links: cord.links.map(({ x, y }) => ({ x, y, ox: x, oy: y })),
  };
}

/** The largest movement of any link in its last step. */
export const stirOf = ({ links }: Cord): number =>
  Math.max(
    ...links.map(({ x, y, ox, oy }) => Math.abs(x - ox) + Math.abs(y - oy)),
  );

/** How long a plug takes from one hole to another, in milliseconds. */
export const carryLength = (from: Spot, to: Spot): number =>
  clamp(320 + Math.hypot(to.x - from.x, to.y - from.y) * 0.8, 360, 620);

/** A plug on its way: out of one hole, over in a bow, and into the other. */
export function carried(from: Plug, to: Plug, share: number): Plug {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const along = clamp((share - 0.14) / 0.66, 0, 1);
  const eased = along * along * (3 - 2 * along);
  const out = Math.sin(clamp(share / 0.94, 0, 1) * Math.PI) * (26 + far * 0.12);
  return {
    ...to,
    x: mix(from.x, to.x, eased) + Math.cos(to.angle) * out,
    y:
      mix(from.y, to.y, eased) +
      Math.sin(to.angle) * out -
      Math.sin(eased * Math.PI) * 10,
    angle:
      mix(from.angle, to.angle, eased) + Math.sin(eased * Math.PI * 2) * 0.1,
    depth:
      share < 0.2
        ? from.depth * (1 - share / 0.2)
        : Math.max(0, (share - 0.84) / 0.16),
  };
}

/** A point on the cord, with the direction the cord has there. */
export interface CordPoint extends Spot {
  u: number;
  v: number;
}

/** The smooth curve through four points, between the two in the middle. */
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 *
  (2 * b +
    (c - a) * t +
    (2 * a - 5 * b + 4 * c - d) * t * t +
    (3 * b - a - 3 * c + d) * t ** 3);

/** Even points along the cord, from one plug to the other. */
export function pointsOn({ links, reach, plugs }: Cord, gap: number) {
  /** The cord inside a plug, so the curve leaves it in its direction. */
  const inside = (link: Spot | undefined, angle: number): Spot => ({
    x: (link?.x ?? 0) - Math.cos(angle) * reach,
    y: (link?.y ?? 0) - Math.sin(angle) * reach,
  });
  const spots: Spot[] = [];
  let left = 0;
  links.forEach((b, i) => {
    const c = links[i + 1];
    if (!c) {
      spots.push({ x: b.x, y: b.y });
      return;
    }
    const a = links[i - 1] ?? inside(b, plugs.channel.angle);
    const d = links[i + 2] ?? inside(c, plugs.system.angle);
    const far = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    for (; left < far; left += gap) {
      const t = left / far;
      spots.push({
        x: curve(a.x, b.x, c.x, d.x, t),
        y: curve(a.y, b.y, c.y, d.y, t),
      });
    }
    left -= far;
  });
  return spots.map((spot, i): CordPoint => {
    const a = spots[i - 1] ?? spot;
    const b = spots[i + 1] ?? spot;
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { ...spot, u: (b.x - a.x) / far, v: (b.y - a.y) / far };
  });
}
