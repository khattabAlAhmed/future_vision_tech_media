import { readLevel } from "@/components/motion/motion-store";

import { createGlass } from "./glass";
import { dusks, flameOf } from "./lamps";
import {
  inOrder,
  monthOf,
  openPost,
  postOn,
  type MonthState,
} from "./month-state";
import {
  closePictures,
  houses,
  lights,
  postPictures,
  type PostName,
} from "./pictures";
import { dayCount, kinds, type Post } from "./plan";
import { clamp, isPhone, oneColumn, wait, whenQuiet } from "./screen";
import { watchHand, type Point } from "./stage-hand";
import { openTheatre } from "./theatre";

// Moves the stage after what the visitor chose (spec 0023.8, AC-H2 to AC-H8):
// the lamps of the month, the way to a window and back, and the big window
// with its shutters. The state says where things are; this only takes them
// there, with the Web Animations API, and at `still` it puts them there.

export interface Stage {
  /** Goes from what it showed to this. */
  show: (state: MonthState) => void;
  /** The pointer or the focus is on a window, or on none. */
  point: (day: number | null) => void;
  stop: () => void;
}

export interface StageEvents {
  onMove: (from: number, to: number) => void;
  onRefuse: (day: number) => void;
}

const soft = "cubic-bezier(.55,0,.12,1)";
/** How far the shutters turn: closed, ajar while a post changes, and open. */
const turns = { closed: 0, ajar: 28, open: 114 } as const;
type Turn = keyof typeof turns;
/** How dark the room behind them is. */
const darkness: Record<Turn, number> = { closed: 0.8, ajar: 0.35, open: 0 };
/** Light on the glass while the shutters are closed. */
const faint = 0.45;
/** The entrance is for a visitor who has just come in. The styles wait as long. */
const entrance = 4500;

const isFull = () => readLevel() === "full";
const isStill = () => readLevel() === "still";
const closeUp = () => (isPhone() ? 2.3 : 2.9);

/** Moves an element from where it is now. */
function glide(
  element: HTMLElement,
  transform: string,
  duration: number,
  easing = soft,
): void {
  const from = getComputedStyle(element).transform;
  for (const running of element.getAnimations()) running.cancel();
  element.style.transform = transform;
  if (duration)
    element.animate([{ transform: from }, { transform }], { duration, easing });
}

function shake(element: Element | undefined): void {
  if (!isFull()) return;
  const places = [0, -5, 4, -3, 2, 0].map((x) => ({ translate: `${x}px 0` }));
  element?.animate(places, 300);
}

/** AVIF, or WebP where that cannot be read, asked for at once. */
function pictureOf(name: PostName) {
  const { avif, webp } = postPictures[name];
  const picture = document.createElement("picture");
  const source = document.createElement("source");
  const image = document.createElement("img");
  source.type = "image/avif";
  source.srcset = avif.src;
  image.alt = "";
  picture.append(source, image);
  image.src = webp.src;
  return { picture, ready: image.decode().catch(() => {}) };
}

export function startStage(
  root: HTMLElement,
  first: MonthState,
  isMirrored: boolean,
  { onMove, onRefuse }: StageEvents,
): Stage {
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(name)!;
  const scene = find(".sm-scene");
  const camera = find(".sm-cam");
  const house = find(".sm-house");
  const buttons = [...house.querySelectorAll<HTMLElement>("button")];
  const big = find(".sm-big");
  const view = find(".sm-seen");
  const deep = find(".sm-deep");
  const unlit = find(".sm-unlit");
  const tint = find<HTMLCanvasElement>(".sm-tint");
  const leaves = [...root.querySelectorAll<HTMLElement>(".sm-leaf")];
  const card = find(".sm-post");
  /** Out of reach while a window is open. */
  const behind = [
    ...root.querySelectorAll<HTMLElement>(".sm-intro, .sm-pick, .sm-kinds"),
    house,
  ];
  const glass = createGlass(tint);
  const loaded = new Map<PostName, ReturnType<typeof pictureOf>>();
  let shown = first;
  let turn: Turn = "closed";
  /** Counts the movements, so that an older one gives up when a newer begins. */
  let run = 0;
  /** How long the light of a post is still on its way to its window. */
  let landing = 0;
  let isStopped = false;

  /* --------------------------------------------------------- the house */

  const began = performance.now();
  const comesIn = isFull();
  let isIn = false;
  let callOff = () => {};
  const theatre = openTheatre(scene, {
    dusk: dusks.stage,
    isMirrored,
    onAwake(isAwake) {
      callOff();
      // A weak device or a slow line waits for the first press.
      if (isAwake && readLevel() !== "light")
        callOff = whenQuiet(theatre.bring);
    },
    onLive(isLive) {
      if (!isIn) {
        isIn = true;
        const isDawn =
          isLive && comesIn && performance.now() - began < entrance;
        theatre.month(monthOf(shown), isDawn ? "dawn" : "swift");
        void wait(500).then(warm);
      }
      root.dataset.lit = "";
    },
  });
  if (!comesIn) theatre.month(monthOf(shown), "swift");

  /* ----------------------------------------------- what a window needs */

  function load({ picture }: Post) {
    const known = loaded.get(picture);
    if (known) return known;
    const coming = pictureOf(picture);
    loaded.set(picture, coming);
    return coming;
  }
  /** Waits for a post's picture, but not for ever. */
  const ready = (post: Post) => Promise.race([load(post).ready, wait(1500)]);

  function dress(post: Post): void {
    view.replaceChildren(load(post).picture);
    glass.show(post.kind);
  }

  /** So that the first press finds the big window and its light ready. */
  async function warm(): Promise<void> {
    if (isStopped || readLevel() === "light") return;
    for (const image of big.querySelectorAll("img")) image.loading = "eager";
    const { window: wall, shutters } = closePictures;
    await Promise.allSettled(
      [wall, shutters.start, shutters.end].map(({ src }) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }),
    );
    for (const kind of kinds) {
      await new Promise<void>((done) => whenQuiet(done));
      if (isStopped) return;
      await glass.prepare(kind);
    }
    if (!isFull() || isStopped) return;
    const [next] = inOrder(monthOf(shown));
    if (next && !openPost(shown)) dress(next);
    big.dataset.warm = "";
  }

  /* --------------------------------------------- the camera and the wall */

  /** Where a window stands in the scene, in pixels: its middle and height. */
  function spotOf(day: number): Point & { height: number } {
    const { windows } = houses[isPhone() ? "phone" : "wide"];
    const [left, top, width, height] = windows[day - 1]?.box ?? [0, 0, 0, 0];
    const x = left + width / 2;
    return {
      x: house.offsetLeft + (isMirrored ? 1 - x : x) * house.offsetWidth,
      y: house.offsetTop + (top + height / 2) * house.offsetHeight,
      height: height * house.offsetHeight,
    };
  }
  /** Where the big window rests. */
  const rest = () => ({
    x: big.offsetLeft + big.offsetWidth / 2,
    y: big.offsetTop + big.offsetHeight / 2,
    height: big.offsetHeight,
  });
  /** Looks at a window from near, and never past the edge of the picture. */
  function lookAt(day: number, zoom: number, at: Point): string {
    const spot = spotOf(day);
    const { clientWidth: width, clientHeight: height } = scene;
    const x = clamp(at.x - zoom * spot.x, width - zoom * width, 0);
    const y = clamp(at.y - zoom * spot.y, height - zoom * height, 0);
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${zoom})`;
  }
  /** The big window as small as the one in the house, and over it. */
  function overWindow(day: number): string {
    const [from, to] = [spotOf(day), rest()];
    const size = ((from.height / to.height) * 1.02).toFixed(4);
    return `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${size})`;
  }

  /** Both shutters turn on their outer edge, the second a hair later. */
  function turnTo(
    next: Turn,
    duration: number,
    easing = "cubic-bezier(.35,0,.2,1)",
  ): void {
    const [from, to] = [turns[turn], turns[next]];
    const isOpening = next === "open";
    turn = next;
    leaves.forEach((leaf, i) => {
      const at = (degrees: number) => `rotateY(${i ? degrees : -degrees}deg)`;
      for (const running of leaf.getAnimations()) running.cancel();
      leaf.style.transform = at(to);
      leaf.style.setProperty("--sm-in", String(to / turns.open));
      if (!duration) return;
      leaf.animate(
        [
          { transform: at(from) },
          ...(isOpening ? [{ transform: at(to + 7), offset: 0.76 }] : []),
          { transform: at(to) },
        ],
        { duration, easing, delay: i * 70, fill: "backwards" },
      );
    });
    const was = getComputedStyle(unlit).opacity;
    for (const running of unlit.getAnimations()) running.cancel();
    unlit.style.opacity = String(darkness[next]);
    if (duration)
      unlit.animate([{ opacity: was }, { opacity: darkness[next] }], duration);
  }

  const setBehind = (is: boolean) => {
    for (const part of behind) part.inert = is;
  };
  const appear = (element: Element, duration: number, from = 0) =>
    element.animate([{ opacity: from }, { opacity: 1 }], duration);

  async function open(post: Post): Promise<void> {
    const own = ++run;
    const { day } = post;
    dress(post);
    for (const running of card.getAnimations()) running.cancel();
    card.hidden = false;
    root.dataset.open = "";
    big.dataset.on = "";
    setBehind(true);
    card.focus({ preventScroll: true });
    if (matchMedia(oneColumn).matches) {
      const header = parseFloat(getComputedStyle(scene).scrollMarginTop);
      scrollBy({
        top: scene.getBoundingClientRect().top - header,
        behavior: isFull() ? "smooth" : "instant",
      });
    }
    if (!isFull()) {
      turnTo("open", 0);
      glide(big, "none", 0);
      tint.style.opacity = "1";
      if (!isStill()) appear(big, 200);
      return;
    }
    theatre.hold(true);
    turnTo("closed", 0);
    tint.style.opacity = String(faint);
    for (const running of big.getAnimations()) running.cancel();
    big.style.transform = overWindow(day);
    glide(camera, lookAt(day, closeUp(), rest()), 760);
    glide(big, "none", 760);
    big.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 170,
      easing: "ease-out",
    });
    card.animate(
      [
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 380, delay: 380, fill: "backwards", easing: "ease-out" },
    );
    await Promise.all([wait(590), ready(post)]);
    if (run !== own) return;
    turnTo("open", 620);
    tint.style.opacity = "1";
    appear(tint, 620, faint);
    await wait(300);
    if (run === own) theatre.hold(false);
  }

  /**
   * From one post to another: the shutters close half, the picture changes
   * behind them, and the wall passes by.
   */
  async function change(post: Post): Promise<void> {
    const own = ++run;
    if (!isFull()) {
      await ready(post);
      if (run !== own) return;
      dress(post);
      if (!isStill()) appear(deep, 180, 0.2);
      return;
    }
    theatre.hold(true);
    glide(
      camera,
      lookAt(post.day, closeUp(), rest()),
      560,
      "cubic-bezier(.45,0,.2,1)",
    );
    turnTo("ajar", 200, "cubic-bezier(.5,0,.6,1)");
    await Promise.all([wait(230), ready(post)]);
    if (run !== own) return;
    dress(post);
    turnTo("open", 360);
    await wait(330);
    if (run === own) theatre.hold(false);
  }

  /** The open window goes with its post to another day. */
  function follow(day: number, way: number): void {
    run++;
    theatre.hold(false);
    if (!isFull()) return;
    const aside = way * (isMirrored ? -14 : 14);
    card.querySelector(".sm-day")?.animate(
      [
        { opacity: 0.1, transform: `translateX(${aside}px)` },
        { opacity: 1, transform: "none" },
      ],
      320,
    );
    glide(camera, lookAt(day, closeUp(), rest()), 520);
  }

  async function close(day: number): Promise<void> {
    const own = ++run;
    const hadFocus =
      card.contains(document.activeElement) ||
      document.activeElement === document.body;
    delete root.dataset.open;
    setBehind(false);
    if (hadFocus) buttons[day - 1]?.focus({ preventScroll: true });
    const gone = () => {
      delete big.dataset.on;
      card.hidden = true;
      theatre.hold(false);
    };
    const fade = [{ opacity: 1 }, { opacity: 0 }];
    if (!isFull()) {
      glide(camera, "none", 0);
      if (isStill()) return gone();
      big.animate(fade, { duration: 160, fill: "forwards" });
      const fading = card.animate(fade, { duration: 160, fill: "forwards" });
      await wait(160);
      if (run === own) gone();
      fading.cancel();
      return;
    }
    theatre.hold(true);
    turnTo("closed", 260, "cubic-bezier(.5,0,.7,1)");
    tint.style.opacity = String(faint);
    card.animate(fade, { duration: 200, fill: "forwards" });
    await wait(210);
    if (run !== own) return;
    glide(camera, "none", 640);
    glide(big, overWindow(day), 640);
    big.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.74 }, { opacity: 0 }],
      640,
    );
    await wait(625);
    if (run === own) gone();
  }

  /* --------------------------------------------------- what is chosen */

  function light(was: MonthState): void {
    const [before, month] = [monthOf(was), monthOf(shown)];
    if (shown.goal !== was.goal) theatre.month(month, "night");
    else if (month !== before)
      for (let day = 1; day <= dayCount; day++) {
        const post = postOn(month, day);
        if (post?.id !== postOn(before, day)?.id)
          theatre.one(day, post, post ? landing : 0);
      }
    landing = 0;
    if (month !== before || shown.kind !== was.kind)
      theatre.dim((day) =>
        !shown.kind || postOn(month, day)?.kind === shown.kind ? 1 : 0.2,
      );
  }

  function show(next: MonthState): void {
    if (next === shown) return;
    const was = shown;
    shown = next;
    const [before, post] = [openPost(was), openPost(next)];
    const { near, said } = next;
    if (near !== null || next.goal !== was.goal || next.kind !== was.kind)
      theatre.bring();
    light(was);
    if (said !== was.said && said.line === "fixed")
      shake(post ? big : buttons[said.day - 1]);

    if (post && !before) void open(post);
    else if (post && before && post.id !== before.id) void change(post);
    else if (post && before && post.day !== before.day)
      follow(post.day, post.day - before.day);
    else if (before && !post) void close(before.day);
    // A dark window: only a few steps nearer.
    else if (near !== null && near !== was.near && isFull())
      glide(
        camera,
        lookAt(near, 1.16, spotOf(near)),
        520,
        "cubic-bezier(.35,0,.15,1)",
      );
    else if (near === null && was.near !== null)
      glide(camera, "none", isFull() ? 420 : 0);
  }

  const stopHand = watchHand(scene, buttons, {
    spotOf,
    canTake: (day) => postOn(monthOf(shown), day) !== null,
    onLift(day) {
      const post = postOn(monthOf(shown), day);
      if (!post || post.isFixed) {
        onRefuse(day);
        return null;
      }
      theatre.bring();
      theatre.lift(day);
      const carried = document.createElement("i");
      carried.className = "sm-carry";
      carried.append(document.createElement("i"));
      carried.style.setProperty("--sm-c", `rgb(${lights[post.kind].color})`);
      carried.style.setProperty("--sm-thumb", String(flameOf(post).thumb));
      return carried;
    },
    onDrop(from, over) {
      if (!over || over === from) return from;
      if (!postOn(monthOf(shown), over)?.isFixed) return over;
      onRefuse(over);
      return from;
    },
    onLand(from, to, after) {
      if (from === to) {
        theatre.one(from, postOn(monthOf(shown), from), after);
        return;
      }
      landing = after;
      onMove(from, to);
    },
  });

  /* The picture behind the window moves a little against the pointer. */
  const lean = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !isFull() || !openPost(shown)) return;
    const { left, top, width, height } = big.getBoundingClientRect();
    const x = clamp((event.clientX - left) / width - 0.5, -1, 1);
    const y = clamp((event.clientY - top) / height - 0.5, -1, 1);
    view.style.setProperty("--sm-mx", x.toFixed(3));
    view.style.setProperty("--sm-my", y.toFixed(3));
  };
  root.addEventListener("pointermove", lean);
  const sizes = new ResizeObserver(() => {
    if (!isFull() || shown.near === null) return;
    const zoom = openPost(shown) ? closeUp() : 1.16;
    const at = openPost(shown) ? rest() : spotOf(shown.near);
    const place = lookAt(shown.near, zoom, at);
    // It also tells the first size, in the middle of a movement.
    if (camera.style.transform !== place) glide(camera, place, 0);
  });
  sizes.observe(scene);

  return {
    show,
    point(day) {
      theatre.raise(day);
      const post = day && postOn(monthOf(shown), day);
      if (post && root.dataset.lit !== undefined) load(post);
    },
    stop() {
      isStopped = true;
      run++;
      callOff();
      stopHand();
      theatre.stop();
      sizes.disconnect();
      root.removeEventListener("pointermove", lean);
      setBehind(false);
      card.hidden = true;
      delete root.dataset.open;
      delete root.dataset.lit;
      delete big.dataset.on;
      delete big.dataset.warm;
      camera.style.transform = "";
      big.style.transform = "";
    },
  };
}
