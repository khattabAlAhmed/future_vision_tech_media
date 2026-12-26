import type { Point } from "../shared/pictures";
import type { PartName } from "./machine-state";
import { consolePictures, type Machine } from "./pictures";
import { lengthOf } from "./rails";

// What moves in the machine (spec 0023.5). React draws the machine as it is
// after a press, and this file shows how it came about. What leaves is a copy
// that React does not know of. Everything here can be cut short with settle(),
// and then the page is simply what React drew.

export type Run = ReturnType<typeof createRun>;

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

const eases = {
  fall: "cubic-bezier(0.5, 0, 0.85, 0.6)",
  glide: "cubic-bezier(0.3, 0.8, 0.3, 1)",
  spring: "cubic-bezier(0.2, 0.8, 0.3, 1.1)",
  bead: "cubic-bezier(0.35, 0.1, 0.5, 1)",
} as const;

/** The feed of the sheet: how much of it is out, step by step. */
const feedSteps = [
  [0, 0],
  [0.18, 0.1],
  [0.18, 0.13],
  [0.4, 0.24],
  [0.4, 0.27],
  [0.64, 0.39],
  [0.64, 0.42],
  [0.86, 0.54],
  [0.86, 0.57],
  [1, 0.66],
  [1, 0.7],
] as const;

export function createRun(root: HTMLElement) {
  const find = (query: string, from: Element = root) =>
    from.querySelector<HTMLElement>(query);
  const all = (query: string, from: Element = root) => [
    ...from.querySelectorAll<HTMLElement>(query),
  ];
  const bayOf = (part: PartName) => find(`.cs-bay[data-part="${part}"]`);
  const going = new Set<Animation>();
  const copies = new Set<HTMLElement>();
  const isRtl = getComputedStyle(root).direction === "rtl";

  async function move(
    element: Element,
    frames: Keyframe[],
    duration: number,
    options: KeyframeAnimationOptions = {},
  ): Promise<Animation> {
    const animation = element.animate(frames, {
      duration,
      fill: "both",
      ...options,
    });
    going.add(animation);
    try {
      return await animation.finished;
    } finally {
      going.delete(animation);
    }
  }

  /** A movement that was cut short has already landed, so that is no error. */
  function run(movement: () => Promise<unknown>): void {
    movement().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        throw error;
    });
  }

  /** A movement that ends where the element already stands. */
  const once = (
    element: Element | null,
    frames: Keyframe[],
    duration: number,
    options?: KeyframeAnimationOptions,
  ) => {
    if (element)
      run(() => move(element, frames, duration, { fill: "none", ...options }));
  };

  /** A copy for the eye alone, put back on the page by its movement. */
  function copyOf(element: HTMLElement): HTMLElement {
    const copy = element.cloneNode(true) as HTMLElement;
    copy.inert = true;
    copy.setAttribute("aria-hidden", "true");
    for (const named of copy.querySelectorAll("[id]"))
      named.removeAttribute("id");
    copies.add(copy);
    return copy;
  }
  function drop(copy: HTMLElement): void {
    copy.remove();
    copies.delete(copy);
  }

  const marks = ["data-up", "data-in", "data-away"] as const;

  /** Everything that moves arrives at once. */
  function settle(): void {
    for (const animation of going) animation.cancel();
    going.clear();
    for (const copy of copies) copy.remove();
    copies.clear();
    for (const mark of marks)
      for (const element of all(`[${mark}]`)) element.removeAttribute(mark);
  }

  /** Over its neighbours for as long as the movement takes. */
  function above(bay: HTMLElement, movement: () => Promise<unknown>): void {
    run(async () => {
      bay.setAttribute("data-up", "");
      await movement();
      bay.removeAttribute("data-up");
    });
  }

  function fade(...elements: (Element | null)[]): void {
    for (const element of elements)
      once(element, [{ opacity: 0 }, { opacity: 1 }], 220);
  }
  const screensIn = (parts: readonly PartName[]) =>
    parts.map((part) => find(`[data-screen="${part}"] .cs-in`));

  /** A part comes toward the machine, sinks in, and its screen wakes. */
  function dropIn(part: PartName): void {
    const bay = bayOf(part);
    const element = bay && find(".cs-part", bay);
    if (!element) return;
    above(bay, () =>
      move(
        element,
        [
          { transform: "translateY(-46%) scale(1.3)", opacity: 0 },
          {
            transform: "translateY(-38%) scale(1.26)",
            opacity: 1,
            offset: 0.16,
            easing: eases.fall,
          },
          { transform: "scale(1.02)", offset: 0.58, easing: "ease-out" },
          { transform: "scale(0.97)", offset: 0.74, easing: "ease-in-out" },
          { transform: "scale(1.004)", offset: 0.88 },
          { transform: "none", opacity: 1 },
        ],
        520,
        { fill: "none" },
      ),
    );
    once(
      find(".cs-sleep", element),
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.62 },
        { opacity: 0.25, offset: 0.7 },
        { opacity: 0.8, offset: 0.76 },
        { opacity: 0 },
      ],
      700,
    );
  }

  /** Call it before the part goes; what it returns lifts a copy out. */
  function liftOut(part: PartName): () => void {
    const bay = bayOf(part);
    const element = bay && find(".cs-part", bay);
    if (!element) return () => {};
    const copy = copyOf(element);
    return () => {
      bay.append(copy);
      above(bay, async () => {
        await move(
          copy,
          [
            { transform: "none", opacity: 1 },
            {
              transform: "scale(1.05)",
              opacity: 1,
              offset: 0.35,
              easing: "cubic-bezier(0.4, 0, 0.9, 0.6)",
            },
            { transform: "translateY(-42%) scale(1.32)", opacity: 0 },
          ],
          340,
        );
        drop(copy);
      });
    };
  }

  /**
   * Call it before the field changes. What it returns wipes a dark blade over
   * each screen, with the old content before it and the new one behind.
   */
  function wipe(): () => void {
    const screens = all(".cs-bay .cs-screen").flatMap((screen) => {
      const [content, blade] = [
        find(".cs-in", screen),
        find(".cs-sleep", screen),
      ];
      return content && blade
        ? [{ content, blade, copy: copyOf(content) }]
        : [];
    });
    const from = isRtl ? 101 : -101;
    const over = { opacity: 1, transform: "none" };
    return () =>
      screens.forEach(({ content, blade, copy }, i) => {
        blade.before(copy);
        content.setAttribute("data-away", "");
        run(async () => {
          const cover = await move(
            blade,
            [{ opacity: 1, transform: `translateX(${from}%)` }, over],
            170,
            { delay: i * 40, easing: "ease-in" },
          );
          drop(copy);
          content.removeAttribute("data-away");
          cover.cancel();
          await move(
            blade,
            [over, { opacity: 1, transform: `translateX(${-from}%)` }],
            190,
            { easing: "ease-out", fill: "none" },
          );
        });
      });
  }

  /** The shutters that move with this change go one after another. */
  function shutters(change: () => void): void {
    const bays = all(".cs-bay");
    const were = bays.map((bay) => bay.hasAttribute("data-closed"));
    change();
    bays
      .filter((bay, i) => bay.hasAttribute("data-closed") !== were[i])
      .forEach((bay, i) => bay.style.setProperty("--i", `${i}`));
  }

  // ------------------------------------------------------------ an entry

  const digitOf = (wheel: HTMLElement) =>
    Number(wheel.style.getPropertyValue("--d"));

  /** The wheels only turn forward: after nine comes the next zero. */
  function roll(wheel: HTMLElement, from: number): void {
    const to = digitOf(wheel);
    if (from === to) return;
    const face = (digit: number) => ({
      transform: `translateY(${(-digit * 100) / 11}%)`,
    });
    once(wheel, [face(from), face(to < from ? 10 : to)], 420, {
      easing: "cubic-bezier(0.4, 0, 0.2, 1.2)",
    });
  }

  const comes: Partial<Record<PartName, Keyframe[]>> = {
    book: [
      { transform: "translateY(110%)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    people: [
      { transform: "translateY(105%)" },
      { transform: "translateY(-9%)", offset: 0.65 },
      { transform: "none" },
    ],
    tasks: [
      { transform: `translateX(${isRtl ? 60 : -60}%)`, opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
  };

  /**
   * One part takes the entry. `change` draws it. Rows that stay glide to
   * their new places, the new one comes in, and the wheels of a counter turn.
   */
  function take(part: PartName, change: () => void): void {
    const bay = bayOf(part);
    if (!bay) return change();
    const tops = new Map(
      all(".cs-in li", bay).map((row) => [
        row,
        row.getBoundingClientRect().top,
      ]),
    );
    const digits = new Map(
      all(".cs-drum b", bay).map((wheel) => [wheel, digitOf(wheel)]),
    );
    const line = find(".cs-wire span", bay);
    const oldLine = line && copyOf(line);
    change();

    const come = comes[part];
    if (come)
      for (const row of all(".cs-in li", bay)) {
        const was = tops.get(row);
        const by = (was ?? 0) - row.getBoundingClientRect().top;
        if (was === undefined) once(row, come, 300, { easing: eases.spring });
        else if (Math.abs(by) > 1)
          once(
            row,
            [{ transform: `translateY(${by}px)` }, { transform: "none" }],
            260,
            { easing: eases.glide },
          );
      }
    for (const [wheel, digit] of digits)
      if (wheel.isConnected) roll(wheel, digit);
    if (line && oldLine) {
      line.after(oldLine);
      const easing = "cubic-bezier(0.3, 0.9, 0.3, 1)";
      const at = (y: number) => ({ transform: `translateY(${y}%)` });
      once(line, [at(100), at(0)], 320, { easing });
      run(async () => {
        await move(oldLine, [at(0), at(-100)], 320, { easing });
        drop(oldLine);
      });
    }
    // Nothing was taken from the shelf, so the tubes only nod.
    if (part === "stock" && root.dataset.uses === "0")
      for (const level of all(".cs-glass i", bay))
        once(
          level,
          [
            { translate: "0 0" },
            { translate: "0 -5%", offset: 0.3 },
            { translate: "0 3%", offset: 0.65 },
            { translate: "0 0" },
          ],
          420,
        );
    once(
      find(".cs-total b", bay),
      [{ transform: "scale(1.35)" }, { transform: "none" }],
      320,
    );
    once(
      find(".cs-glow", bay),
      [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }],
      460,
    );
  }

  /** The middle of the button, from 0 to 1 of the machine. */
  function buttonAt(): Point {
    const own = root.getBoundingClientRect();
    const button = find(".cs-go i")?.getBoundingClientRect() ?? own;
    return [
      (button.left + button.width / 2 - own.left) / own.width,
      (button.top + button.height / 2 - own.top) / own.height,
    ];
  }

  /** The bead of light and its tail along one way. */
  function travel(way: readonly Point[], duration: number) {
    const width = root.clientWidth;
    const whole = lengthOf(way) || 1;
    const frames = way.map(([x, y], i) => ({
      transform: `translate(${(x * width).toFixed(1)}px, ${(y * width).toFixed(1)}px)`,
      opacity: 1,
      offset: clamp(lengthOf(way.slice(0, i + 1)) / whole, 0, 1),
    }));
    const [bead, ...tail] = all(".cs-bead");
    tail.forEach((one, i) =>
      run(() => move(one, frames, duration, { delay: (i + 1) * 34 })),
    );
    return bead
      ? move(bead, frames, duration, { easing: eases.bead })
      : Promise.resolve();
  }

  /** The button goes down, and stays down for a moment. */
  function press(): void {
    const button = find(".cs-go");
    if (!button) return;
    button.setAttribute("data-in", "");
    run(async () => {
      await move(button, [{ opacity: 1 }, { opacity: 1 }], 190);
      button.removeAttribute("data-in");
    });
  }

  /** The light goes from part to part; each one takes the entry in turn. */
  function enter(
    stops: readonly { part: PartName; way: readonly Point[] }[],
    onArrive: (part: PartName) => void,
  ): void {
    // A long way is not as slow as it is long.
    const share = (way: readonly Point[]) =>
      (lengthOf(way) * root.clientWidth) ** 0.6;
    const whole = stops.reduce((sum, { way }) => sum + share(way), 0) || 1;
    const time = 330 + stops.length * 215;
    run(async () => {
      for (const { part, way } of stops) {
        await travel(way, Math.max(120, (time * share(way)) / whole));
        take(part, () => onArrive(part));
      }
      for (const bead of all(".cs-bead")) {
        const { transform } = getComputedStyle(bead);
        run(async () => {
          await move(
            bead,
            [
              { opacity: 1, transform },
              { opacity: 0, transform },
            ],
            160,
          );
          for (const old of bead.getAnimations()) old.cancel();
        });
      }
    });
  }

  // ------------------------------------------------------------ the sheet

  /** Puts the sheet over the slot, and tells where it comes out. */
  function placePaper(machine: Machine, isTall: boolean) {
    const feed = find(".cs-feed");
    const slot = find(".cs-print img");
    if (!feed || !slot) return { x: 0, scale: 1 };
    const { start, end, top } = consolePictures.slot.mouth;
    const own = root.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    const foot = box.top - own.top + box.height * top;
    const middle = box.left - own.left + (box.width * (start + end)) / 2;
    const width = isTall
      ? Math.min(own.width * 0.88, 360)
      : clamp(own.width * 0.31, 250, 330);
    const edge = own.width * (1 - machine.box[2]) + own.width * 0.012;
    const left = isTall
      ? (own.width - width) / 2
      : clamp(middle - width / 2, edge, own.width - edge - width);
    Object.assign(feed.style, {
      height: `${foot + 80}px`,
      width: `${width}px`,
      left: `${left}px`,
    });
    return {
      x: middle - left - width / 2,
      scale: (box.width * (end - start)) / width,
    };
  }

  type Mouth = ReturnType<typeof placePaper>;

  /** The sheet in the slot, with this much of it out. */
  const outBy =
    ({ x, scale }: Mouth, height: number) =>
    (out: number) => ({
      transform:
        `translate(${x.toFixed(1)}px, ${((1 - out) * height * scale).toFixed(1)}px) ` +
        `scale(${scale.toFixed(3)})`,
    });

  /** It comes out at the width of the slot, and then lifts toward the eye. */
  function feedPaper(mouth: Mouth): void {
    const lift = find(".cs-lift");
    if (!lift) return;
    const at = outBy(mouth, lift.offsetHeight);
    const last = feedSteps.length - 1;
    once(
      lift,
      [
        ...feedSteps.map(([out, offset], i) => ({
          ...at(out),
          offset,
          easing: i === last ? "cubic-bezier(0.3, 0, 0.2, 1.15)" : "ease-out",
        })),
        { transform: "none" },
      ],
      1250,
    );
    once(
      find(".cs-shade"),
      [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }],
      1250,
    );
  }

  /** Call it before the sheet goes; what it returns draws a copy back in. */
  function drawIn(mouth: Mouth): () => void {
    const [feed, lift] = [find(".cs-feed"), find(".cs-lift")];
    if (!feed || !lift) return () => {};
    const at = outBy(mouth, lift.offsetHeight);
    const copy = copyOf(lift);
    return () => {
      feed.append(copy);
      once(
        find(".cs-shade", copy),
        [{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }],
        460,
        { fill: "forwards" },
      );
      run(async () => {
        await move(
          copy,
          [
            { transform: "none", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
            {
              ...at(1),
              offset: 0.4,
              easing: "cubic-bezier(0.5, 0, 0.9, 0.7)",
            },
            at(0),
          ],
          460,
        );
        drop(copy);
      });
    };
  }

  /** The whole sheet comes into view, whatever part was on the screen. */
  function showPaper(isSmooth: boolean): void {
    const paper = find(".cs-paper");
    if (!paper) return;
    paper.focus({ preventScroll: true });
    const { top, bottom } = paper.getBoundingClientRect();
    const header =
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
      0;
    const by = Math.min(
      Math.max(0, bottom - (innerHeight - 12)),
      top - header - 10,
    );
    if (Math.abs(by) < 1) return;
    const go = (behavior: ScrollBehavior) => scrollBy({ top: by, behavior });
    if (!isSmooth) return go("instant");
    // The site's smooth scroll takes the page's place anew a frame after the
    // focus moves (full/lenis.ts), so a glide starts after that.
    requestAnimationFrame(() => requestAnimationFrame(() => go("smooth")));
  }

  /** Tells whether there was something to focus. */
  function focus(query: string): boolean {
    const element = find(query);
    element?.focus({ preventScroll: true });
    return element !== null;
  }

  return {
    settle,
    fade,
    screensIn,
    partIn: (part: PartName) => find(`.cs-bay[data-part="${part}"] .cs-part`),
    paper: () => find(".cs-lift"),
    dropIn,
    liftOut,
    wipe,
    shutters,
    buttonAt,
    press,
    enter,
    placePaper,
    feedPaper,
    drawIn,
    showPaper,
    focus,
  };
}
