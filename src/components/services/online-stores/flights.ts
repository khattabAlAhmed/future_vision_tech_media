import { listOf, type Counts } from "./goods";
import type { GoodName } from "./pictures";

// What travels across the counter (spec 0023.2, AC-S2, AC-S3). React draws the
// page as it is after a press. This file then hides what has just arrived
// (`data-air`), flies a copy of it there from where it was, and shows it when
// the copy lands. The copies live in a layer that React leaves alone.

export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Its middle. */
  cx: number;
  cy: number;
}

/** A copy in the air, and the frame that puts its middle somewhere. */
export interface Flyer {
  element: HTMLElement;
  put: (
    cx: number,
    cy: number,
    scale?: number,
    turn?: number,
    scaleY?: number,
  ) => { transform: string };
}

export type Flights = ReturnType<typeof createFlights>;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Each lands with a small give, as a thing with weight does. */
const landing = (by: number): Keyframe[] => [
  { transform: `scale(${1 + by * 0.6}, ${1 - by})` },
  { transform: `scale(${1 - by * 0.25}, ${1 + by * 0.35})`, offset: 0.5 },
  { transform: "none" },
];

export function createFlights(counter: HTMLElement) {
  const find = (query: string) => counter.querySelector<HTMLElement>(query);
  const all = (query: string) => [
    ...counter.querySelectorAll<HTMLElement>(query),
  ];
  const layer = find(".os-fly") ?? counter;
  const air = new Set<Animation>();
  /** What must be true at once when something else cuts a flight short. */
  const landings = new Set<() => void>();

  const isStacked = () => matchMedia("(width <= 56.25rem)").matches;
  const isRtl = () => getComputedStyle(counter).direction === "rtl";

  function boxOf(element: Element): Spot {
    const { left, top, width: w, height: h } = element.getBoundingClientRect();
    const own = counter.getBoundingClientRect();
    const [x, y] = [left - own.left, top - own.top];
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  async function move(
    element: Element,
    frames: Keyframe[],
    duration: number,
    options: KeyframeAnimationOptions = {},
  ): Promise<void> {
    const animation = element.animate(frames, {
      duration,
      fill: "both",
      ...options,
    });
    air.add(animation);
    await animation.finished;
    air.delete(animation);
  }

  /** A flight that was cut short has already landed, so that is no error. */
  function run(flight: () => Promise<unknown>): void {
    flight().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        throw error;
    });
  }

  const rest = (ms: number) =>
    move(layer, [{ opacity: 1 }, { opacity: 1 }], ms, { fill: "none" });

  const hide = (element: Element) => element.setAttribute("data-air", "");
  const show = (element: Element) => element.removeAttribute("data-air");

  /** Everything in the air lands at once. */
  function settle(): void {
    for (const animation of air) animation.cancel();
    air.clear();
    for (const land of landings) land();
    landings.clear();
    layer.replaceChildren();
    for (const element of all("[data-air]")) show(element);
  }

  function lift(element: HTMLElement, at = boxOf(element)): Flyer {
    const copy = element.cloneNode(true) as HTMLElement;
    show(copy);
    copy.inert = true;
    copy.style.width = `${at.w}px`;
    copy.style.height = `${at.h}px`;
    // It is there already, so it must not appear a frame late.
    for (const image of copy.querySelectorAll("img")) {
      image.loading = "eager";
      image.decoding = "sync";
    }
    layer.append(copy);
    return {
      element: copy,
      put: (cx, cy, scale = 1, turn = 0, scaleY = scale) => ({
        transform: `translate(${(cx - at.w / 2).toFixed(1)}px, ${(cy - at.h / 2).toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)}, ${scaleY.toFixed(3)})`,
      }),
    };
  }

  function land(element: HTMLElement, by = 0.07): Promise<void> {
    element.style.transformOrigin = "50% 100%";
    return move(element, landing(by), 230, {
      fill: "none",
      easing: "ease-out",
    });
  }

  /** Thrown from one place to another, the way a hand throws. */
  function hop(
    { element, put }: Flyer,
    from: Spot,
    to: Spot,
    high: number,
  ): Promise<void> {
    const side = to.cx > from.cx ? 1 : -1;
    const frames = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return put(
        mix(from.cx, to.cx, t),
        mix(from.cy, to.cy, t) - high * 4 * t * (1 - t),
        mix(1, to.h / from.h, t),
        side * 8.4 * Math.sin(t * Math.PI * 2),
      );
    });
    return move(element, frames, 540);
  }

  /** The middle of the hatch between the two sides. */
  function hatch(): { x: number; y: number } {
    const lip = find(".os-lip");
    const { cx, cy } = boxOf(lip ?? counter);
    return { x: cx, y: cy };
  }

  /** The quiet way, at `light`: what changed comes up in its place. */
  function fade(...queries: string[]): void {
    for (const element of queries.flatMap(all))
      run(() =>
        move(element, [{ opacity: 0 }, { opacity: 1 }], 220, { fill: "none" }),
      );
  }

  /** What was added drops from its picture into the basket. */
  function toss(good: GoodName): void {
    const shot = find(`.os-good[data-good="${good}"] .os-shot`);
    const piece = find(`.os-group[data-good="${good}"] .os-pc`);
    const image = shot?.querySelector("img");
    const lines = find(".os-lines");
    if (!shot || !piece || !image || !lines) return;
    const from = boxOf(shot);
    const list = boxOf(lines);
    const k = Number(piece.style.getPropertyValue("--k")) || 1;
    const ratio = Number(piece.style.getPropertyValue("--ar")) || 1;
    const h = 84 * k;
    const size = { x: 0, y: 0, w: h * ratio, h, cx: 0, cy: 0 };
    const { element, put } = lift(piece, size);
    const to = {
      x: isRtl() ? list.x + list.w - 70 : list.x + 70,
      y: list.y + 26,
    };
    const frames = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      return {
        ...put(
          mix(from.cx, to.x, t),
          mix(from.cy + from.h * 0.12, to.y, t * t) -
            26 * Math.sin(Math.PI * t),
          mix(0.95, 0.42, t),
        ),
        opacity: t > 0.8 ? (1 - t) * 5 : Math.min(1, t * 5),
      };
    });
    run(() => land(image, 0.035));
    run(async () => {
      await move(element, frames, 420);
      element.remove();
    });
  }

  /**
   * The order goes through the hatch as a slip, and then its products come
   * down from the shelf. `letGo` takes one off the shelf as it leaves.
   */
  function place(
    from: Spot,
    items: Counts,
    letGo: (good: GoodName) => void,
  ): void {
    const paper = find(".os-hang .os-paper");
    if (!paper) return;
    const spots = all(".os-bench .os-pc");
    const to = boxOf(paper);
    const gate = hatch();
    for (const element of [paper, ...spots]) hide(element);
    fade(".os-track");
    const { element, put } = lift(paper, to);
    const small = 0.5;
    const isLow = isStacked();
    const toHatch = [
      { ...put(from.cx, from.cy + 14, small * 0.8, -3), opacity: 0 },
      {
        ...put(from.cx, isLow ? from.cy : gate.y, small, -3),
        opacity: 1,
        offset: 0.35,
      },
      { ...put(gate.x, gate.y, small), opacity: 1 },
    ];
    const out = isLow
      ? put(gate.x, gate.y + 74, small)
      : put(mix(gate.x, to.cx, 0.42), gate.y, small);

    async function bring(good: GoodName, index: number, gap: number) {
      if (index > 0) await rest(gap * index);
      const spot = spots[index];
      const source = all(`.os-group[data-good="${good}"] .os-pc`).at(-1);
      if (!spot || !source) return;
      const [a, b] = [boxOf(source), boxOf(spot)];
      const flyer = lift(source, a);
      flyer.element.style.zIndex = getComputedStyle(spot).zIndex;
      letGo(good);
      await hop(flyer, a, b, 46 + Math.abs(b.cy - a.cy) * 0.12);
      flyer.element.remove();
      show(spot);
      await land(spot);
    }

    run(async () => {
      await move(element, toHatch, 480, {
        easing: "cubic-bezier(0.45, 0.05, 0.7, 0.6)",
      });
      await move(
        element,
        [
          put(gate.x, gate.y, small),
          { ...out, offset: 0.36 },
          put(to.cx, to.cy),
        ],
        560,
        { easing: "cubic-bezier(0.2, 0.6, 0.25, 1)" },
      );
      show(paper);
      element.remove();
      const goods = listOf(items);
      const gap = Math.min(110, 760 / goods.length);
      await Promise.all(goods.map((good, index) => bring(good, index, gap)));
    });
  }

  /** What stands on the bench now, before the next press changes it. */
  function liftBench(): { flyer: Flyer; at: Spot }[] {
    return all(".os-bench .os-pc")
      .map((element) => ({ element, at: boxOf(element) }))
      .map(({ element, at }) => ({ flyer: lift(element, at), at }));
  }

  /** The products go together, and the parcel closes over them. */
  function pack(old: ReturnType<typeof liftBench>, onClosed: () => void): void {
    const parcel = find(".os-bench .os-pc");
    if (!parcel) return onClosed();
    const to = boxOf(parcel);
    const floor = to.y + to.h;
    hide(parcel);
    const { element, put } = lift(parcel, to);
    element.style.opacity = "0";
    element.style.zIndex = "9";
    for (const [i, { flyer, at }] of old.entries()) {
      flyer.element.style.zIndex = `${3 - i}`;
      run(() =>
        move(
          flyer.element,
          [
            flyer.put(at.cx, at.cy),
            flyer.put(mix(at.cx, to.cx, 0.72), floor - at.h / 2 - 34, 0.9, 6),
            flyer.put(to.cx + (at.cx - to.cx) * 0.12, floor - at.h * 0.4, 0.8),
          ],
          380,
          { easing: "ease-in-out" },
        ),
      );
    }
    run(async () => {
      await rest(230);
      element.style.opacity = "1";
      await move(
        element,
        [
          { ...put(to.cx, to.cy - 96, 1, -4), opacity: 0 },
          { ...put(to.cx, to.cy - 74, 1, -3), opacity: 1, offset: 0.3 },
          { ...put(to.cx, to.cy), opacity: 1 },
        ],
        300,
        { easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      );
      layer.replaceChildren();
      show(parcel);
      onClosed();
      await land(parcel, 0.09);
    });
  }

  /** The parcel as it stands on the bench, before it is sent. */
  function liftParcel(): { flyer: Flyer; at: Spot } | null {
    const parcel = find(".os-bench .os-parcel");
    if (!parcel) return null;
    const at = boxOf(parcel);
    return { flyer: lift(parcel, at), at };
  }

  /**
   * The parcel goes through the hatch to the customer. `onThrough` shows it
   * there; it goes on into the hatch when the customer looks at another order.
   */
  function send(
    { flyer: { element, put }, at }: NonNullable<ReturnType<typeof liftParcel>>,
    isFollowed: boolean,
    onThrough: () => void,
  ): void {
    const gate = hatch();
    const isLow = isStacked();
    const level = isLow ? gate.y : at.cy;
    run(async () => {
      if (isLow) {
        const under = put(gate.x, gate.y + 70);
        await move(element, [put(at.cx, at.cy), under], 300, {
          easing: "ease-in",
        });
        await move(element, [under, put(gate.x, gate.y)], 160);
      } else {
        // It draws back a little first, as a hand would.
        const back = put(at.cx + (at.cx - gate.x) * 0.06, at.cy);
        await move(
          element,
          [put(at.cx, at.cy), { ...back, offset: 0.22 }, put(gate.x, at.cy)],
          460,
          { easing: "cubic-bezier(0.5, 0, 0.8, 0.7)" },
        );
      }
      onThrough();
      const spot = isFollowed ? find(".os-spot .os-pc") : null;
      if (!spot) {
        const [x, y] = isLow ? [0, -110] : [(gate.x - at.cx) * 0.8, 0];
        await move(
          element,
          [
            { ...put(gate.x, level), opacity: 1 },
            { ...put(gate.x + x, level + y), opacity: 0 },
          ],
          420,
          { easing: "ease-out" },
        );
        element.remove();
        return;
      }
      const to = boxOf(spot);
      hide(spot);
      await move(
        element,
        [
          put(gate.x, level),
          {
            ...put(mix(gate.x, to.cx, 0.6), mix(level, to.cy, isLow ? 0.6 : 0)),
            offset: 0.5,
          },
          put(to.cx, to.cy, to.h / at.h),
        ],
        560,
        { easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      );
      element.remove();
      show(spot);
      await land(spot, 0.05);
    });
  }

  /** The slip as it hangs, before the order is closed. */
  function liftSlip(): { flyer: Flyer; at: Spot } | null {
    const paper = find(".os-hang .os-paper");
    if (!paper) return null;
    const at = boxOf(paper);
    return { flyer: lift(paper, at), at };
  }

  /** The slip folds and goes to the finished ones. */
  function file(
    { flyer: { element, put }, at }: NonNullable<ReturnType<typeof liftSlip>>,
    number: number,
  ): void {
    const tab = find(`[data-open="${number}"]`);
    const next = find(".os-hang .os-paper");
    if (next) hide(next);
    run(async () => {
      if (tab) {
        const to = boxOf(tab);
        hide(tab);
        element.style.transformOrigin = "50% 50%";
        await move(
          element,
          [
            put(at.cx, at.cy),
            { ...put(at.cx, at.cy - at.h * 0.24, 0.96, 0, 0.42), offset: 0.4 },
            put(to.cx, to.cy, to.w / at.w, 0, to.h / at.h),
          ],
          620,
          { easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
        );
        show(tab);
        run(async () => {
          await move(element, [{ opacity: 1 }, { opacity: 0 }], 160);
          element.remove();
        });
      } else element.remove();
      if (next) {
        show(next);
        fade(".os-hang .os-paper");
      }
    });
  }

  /** The sales run up to what React has already written there. */
  function countUp(
    market: string,
    from: number,
    to: number,
    format: (value: number) => string,
  ): void {
    const number = find(`.os-sales [data-money="${market}"]`);
    if (!number) return;
    const began = performance.now();
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      number.textContent = format(to);
    };
    const step = (now: number) => {
      const t = Math.min(Math.max((now - began) / 800, 0), 1);
      if (t === 1) {
        landings.delete(finish);
        return finish();
      }
      number.textContent = format(Math.round(mix(from, to, 1 - (1 - t) ** 3)));
      frame = requestAnimationFrame(step);
    };
    landings.add(finish);
    step(began);
  }

  /** The shelf fills again, one after the other. */
  function refill(good: GoodName, had: number): void {
    const fresh = all(`.os-group[data-good="${good}"] .os-pc`).slice(had);
    for (const [i, element] of fresh.entries()) {
      hide(element);
      run(async () => {
        await rest(1 + i * 60);
        show(element);
        await move(
          element,
          [
            { transform: "translateY(-54px)", opacity: 0 },
            { transform: "translateY(-34px)", opacity: 1, offset: 0.3 },
            { transform: "none", opacity: 1 },
          ],
          260,
          { fill: "none", easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
        );
        await land(element);
      });
    }
  }

  const headerRoom = () =>
    (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
      0) + 6;

  /**
   * The smooth scroll of the site takes the page's place anew a frame after
   * the focus moves (full/lenis.ts), so a glide starts after that.
   */
  function scroll(isSmooth: boolean, go: (behavior: ScrollBehavior) => void) {
    if (!isSmooth) return go("instant");
    requestAnimationFrame(() => requestAnimationFrame(() => go("smooth")));
  }

  /**
   * The first of these that can take the focus gets it. That never moves the
   * page for a finger or a mouse; from the keyboard it is brought into view,
   * unless the page is on its way somewhere already.
   */
  function focus(
    queries: readonly string[],
    how: "smooth" | "instant" | "stay",
  ): void {
    const taken = queries.flatMap(all).find((element) => {
      element.focus({ preventScroll: true });
      return element === document.activeElement;
    });
    if (how === "stay" || !taken?.matches(":focus-visible")) return;
    const { top, bottom } = taken.getBoundingClientRect();
    if (top < headerRoom() || bottom > innerHeight - 70)
      scroll(how === "smooth", (behavior) =>
        taken.scrollIntoView({ block: "center", behavior }),
      );
  }

  /** After an order is placed: both ends of its way, as far as they fit. */
  function toHatch(isSmooth: boolean): void {
    const topOf = (query: string) =>
      find(query)?.getBoundingClientRect().top ?? 0;
    const room = headerRoom();
    if (!isStacked()) {
      const strip = find(".os-strip")?.getBoundingClientRect().bottom ?? 0;
      const by = Math.min(
        strip - innerHeight,
        counter.getBoundingClientRect().top - room + 6,
      );
      if (by > 1)
        scroll(isSmooth, (behavior) => scrollBy({ top: by, behavior }));
      return;
    }
    // The hatch comes to a third of the window, but the sheet is always seen
    // from its title. A low window starts at that title.
    const title = topOf(".os-sheet") - room;
    const by =
      innerHeight < 800
        ? title
        : Math.min(title, topOf(".os-lip") - innerHeight / 3);
    scroll(isSmooth, (behavior) => scrollBy({ top: by, behavior }));
  }

  const boxOfOne = (query: string) => boxOf(find(query) ?? counter);

  return {
    settle,
    fade,
    toss,
    place,
    liftBench,
    pack,
    liftParcel,
    send,
    liftSlip,
    file,
    countUp,
    refill,
    focus,
    toHatch,
    boxOfOne,
  };
}
