// The wire between the phone and the center (spec 0023.3): a chain of small
// links that hangs, can be cut in the middle, and joins again. Every function
// gives a new cord and leaves the old one as it was. wire-engine.ts measures
// where it hangs, moves it by time, and draws it.

export interface Spot {
  x: number;
  y: number;
}

export interface Rect extends Spot {
  width: number;
  height: number;
}

/** A link, and where it was one step ago: the difference is its speed. */
interface Link extends Spot {
  ox: number;
  oy: number;
}

export interface Cord {
  links: readonly Link[];
  /** The two ends, which never move by themselves. */
  from: Spot;
  to: Spot;
  /** The length of one link. */
  reach: number;
  /** No link falls below this. */
  floor: number;
  /** 1 while it is whole, 0 while it is cut. */
  join: number;
}

export const linkCount = 26;
/** The gap between this link and the next is where it is cut. */
export const cutAfter = 12;
/** The time one step stands for, in milliseconds. */
export const stepLength = 8;

const last = linkCount - 1;
const gravity = 0.34;
const drag = 0.984;
/** How often the links pull each other straight in one step. */
const pulls = 14;
/** How fast a cut closes, per step. */
const joining = 0.03;
/** Steps enough for any cord to come to rest. */
const settling = 500;

const between = (a: Spot, b: Spot, share: number): Spot => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});

export function stepCord(cord: Cord, isJoined = cord.join > 0): Cord {
  const join = isJoined ? Math.min(1, cord.join + joining) : 0;
  const links = cord.links.map((link) => ({
    x: link.x + (link.x - link.ox) * drag,
    y: Math.min(cord.floor, link.y + (link.y - link.oy) * drag + gravity),
    ox: link.x,
    oy: link.y,
  }));
  const holdEnds = () => {
    Object.assign(links[0] ?? {}, cord.from);
    Object.assign(links[last] ?? {}, cord.to);
  };
  for (let pull = 0; pull < pulls; pull++) {
    holdEnds();
    links.forEach((link, i) => {
      const next = links[i + 1];
      const hold = i === cutAfter ? join : 1;
      if (!next || hold === 0) return;
      const dx = next.x - link.x;
      const dy = next.y - link.y;
      const length = Math.hypot(dx, dy) || 1;
      // While it closes, the cut may be longer than a link.
      const wanted =
        hold < 1 ? Math.max(cord.reach, length * (1 - hold)) : cord.reach;
      const share = ((length - wanted) / length / 2) * hold;
      link.x += dx * share;
      link.y += dy * share;
      next.x -= dx * share;
      next.y -= dy * share;
    });
  }
  holdEnds();
  return { ...cord, links, join };
}

/** A cord at rest between two ends, whole or cut. */
export function hangCord(
  from: Spot,
  to: Spot,
  floor: number,
  isJoined: boolean,
): Cord {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const links = Array.from({ length: linkCount }, (_, i) => {
    const { x, y } = between(from, to, i / last);
    const sag = Math.sin((i / last) * Math.PI) * distance * 0.12;
    return { x, y: y + sag, ox: x, oy: y + sag };
  });
  let cord: Cord = {
    links,
    from,
    to,
    reach: (distance * 1.12 + 14) / last,
    floor,
    join: isJoined ? 1 : 0,
  };
  for (let i = 0; i < settling; i++) cord = stepCord(cord, isJoined);
  return cord;
}

/** Cut, with a small spring apart so it is seen to break. */
export function cutCord(cord: Cord): Cord {
  const side = Math.sign(cord.to.x - cord.from.x) || 1;
  const links = cord.links.map((link, i) =>
    i < cutAfter - 1 || i > cutAfter + 2
      ? link
      : {
          ...link,
          ox: link.ox + (i <= cutAfter ? -1 : 1) * 2.4 * side,
          oy: link.oy + 3,
        },
  );
  return { ...cord, links, join: 0 };
}

/** How near a hand has to pass to move the cord. */
const touch = 26;

/** Moved by a hand that passes at `at`, or null when it is not near. */
export function pluckCord(cord: Cord, at: Spot, move: Spot): Cord | null {
  let isTouched = false;
  const links = cord.links.map((link, i) => {
    const distance = Math.hypot(link.x - at.x, link.y - at.y);
    if (distance >= touch || i === 0 || i === last) return link;
    isTouched = true;
    const share = 0.22 * (1 - distance / touch);
    return {
      ...link,
      ox: link.ox - move.x * share,
      oy: link.oy - move.y * share,
    };
  });
  return isTouched ? { ...cord, links } : null;
}

/** The largest movement of any link in its last step. */
export const stirOf = ({ links }: Cord): number =>
  Math.max(
    ...links.map(({ x, y, ox, oy }) => Math.abs(x - ox) + Math.abs(y - oy)),
  );

const at = ({ x, y }: Spot) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** One smooth line through the points, as an SVG path. */
export const linePath = (points: readonly Spot[]): string =>
  points
    .map((point, i) => {
      const next = points[i + 1];
      if (i === 0) return `M${at(point)}`;
      return next
        ? `Q${at(point)} ${at(between(point, next, 0.5))}`
        : `L${at(point)}`;
    })
    .join("");

/** The whole cord, or its two halves. */
export const cordPath = ({ links, join }: Cord): string =>
  join === 1
    ? linePath(links)
    : linePath(links.slice(0, cutAfter + 1)) +
      linePath(links.slice(cutAfter + 1));

/** Where a light that has gone `share` of the way is, and its short tail. */
export function lightOn({ links }: Cord, share: number) {
  const along = Math.min(1, Math.max(0, share)) * last;
  const i = Math.min(last - 1, Math.floor(along));
  const [link, next] = [links[i], links[i + 1]];
  if (!link || !next) return null;
  const spot = between(link, next, along - i);
  return {
    spot,
    tail: linePath([...links.slice(Math.max(0, i - 4), i + 1), spot]),
  };
}

/** How much room a cord needs between the phone and the sheet. */
const sideRoom = 90;

/**
 * Where the cord leaves the phone, and the brass plug there: from its side,
 * from its top when the lamp stands above it, or lower on the side when the
 * center's sheet is close.
 */
export function plugFor(
  phone: Rect,
  lamp: Spot,
  sheet: Rect,
): { from: Spot; plug: Rect } {
  const end = phone.x + phone.width;
  const isBefore = lamp.x < phone.x + phone.width / 2;
  if (lamp.y < phone.y - 24) {
    const x = phone.x + phone.width * (isBefore ? 0.7 : 0.3);
    return {
      from: { x, y: phone.y - 13 },
      plug: { x: x - 8, y: phone.y - 15, width: 16, height: 20 },
    };
  }
  const room = Math.max(sheet.x - end, phone.x - (sheet.x + sheet.width));
  const y = Math.max(
    phone.y + phone.height * 0.13,
    room < sideRoom ? sheet.y + sheet.height + 16 : 0,
  );
  return {
    from: { x: isBefore ? phone.x - 15 : end + 15, y },
    plug: {
      x: isBefore ? phone.x - 17 : end - 5,
      y: y - 8,
      width: 22,
      height: 16,
    },
  };
}
