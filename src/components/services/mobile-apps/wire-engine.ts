import type { MotionLevel } from "@/lib/motion/level";

import {
  cordPath,
  cutCord,
  hangCord,
  lightOn,
  plugFor,
  pluckCord,
  stepCord,
  stepLength,
  stirOf,
  type Cord,
  type Rect,
} from "./cord";

// Moves the wire on the stage (spec 0023.3, AC-M3) and the light that carries
// a booking along it. One loop writes on the elements itself. It stops when
// the wire hangs still, off the screen and in a hidden tab, and below the
// full level nothing flies: a change is there at once.

export interface WireEngine {
  setLevel: (level: MotionLevel) => void;
  setJoined: (isJoined: boolean) => void;
  /** Whether the stage is on the screen of a tab in front. */
  setAwake: (isAwake: boolean) => void;
  /** Sends a light to the center after a pause. Returns how to stop it. */
  send: (pause: number, onArrive: () => void) => () => void;
  stop: () => void;
}

/** The light's whole way, in milliseconds. */
const flightLength = 720;
/** A cord this quiet for this many frames is at rest. */
const calm = { stir: 0.05, frames: 20 };
/** The ground the cord falls on, over the end of the scene. */
const groundRoom = 50;

export function startWire(root: HTMLElement): WireEngine {
  const find = <T extends Element>(name: string) =>
    root.querySelector<T>(`.${name}`);
  const scene = find<HTMLElement>("ma-scene");
  const phone = find("ma-phone");
  const sheet = find("ma-sheet");
  const plug = find<HTMLElement>("ma-plug");
  const lines = root.querySelectorAll(".ma-wire-line");
  const tail = find<SVGElement>("ma-wire-tail");
  const bead = find<SVGElement>("ma-bead");

  let level: MotionLevel = "light";
  let isJoined = true;
  let isAwake = false;
  let cord: Cord | null = null;
  let flight: { start: number; onArrive: () => void } | null = null;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let quiet = 0;
  let hand: { x: number; y: number } | null = null;
  const listeners = new AbortController();

  const draw = (now = 0) => {
    if (!cord) return;
    const path = cordPath(cord);
    lines.forEach((line) => line.setAttribute("d", path));
    const share = flight ? (now - flight.start) / flightLength : 0;
    const light = share > 0 ? lightOn(cord, share) : null;
    for (const part of [tail, bead])
      part?.toggleAttribute("data-on", light !== null);
    if (!light) return;
    tail?.setAttribute("d", light.tail);
    bead?.setAttribute("cx", light.spot.x.toFixed(1));
    bead?.setAttribute("cy", light.spot.y.toFixed(1));
  };

  /** Hangs the cord anew, at rest, where the phone and the lamp are now. */
  const hang = () => {
    // The lamp is a new element after every arrival.
    const lamp = find("ma-lamp");
    if (!scene || !phone || !sheet || !plug || !lamp) return;
    const origin = scene.getBoundingClientRect();
    if (origin.width === 0) return;
    const rectOf = (element: Element): Rect => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { x: left - origin.left, y: top - origin.top, width, height };
    };
    const { x, y, width, height } = rectOf(lamp);
    const to = { x: x + width / 2, y: y + height / 2 };
    const place = plugFor(rectOf(phone), to, rectOf(sheet));
    // A place in the drawing, so left and top are meant.
    Object.assign(plug.style, {
      left: `${place.plug.x}px`,
      top: `${place.plug.y}px`,
      width: `${place.plug.width}px`,
      height: `${place.plug.height}px`,
      visibility: "visible",
    });
    cord = hangCord(place.from, to, origin.height - groundRoom, isJoined);
    draw(performance.now());
  };

  const move = (now: number) => {
    frame = 0;
    if (!cord) return;
    const passed = Math.min(50, last ? now - last : 16);
    last = now;
    for (owed += passed; owed >= stepLength; owed -= stepLength)
      cord = stepCord(cord, isJoined);
    const landed = flight && now - flight.start >= flightLength ? flight : null;
    if (landed) flight = null;
    draw(now);
    landed?.onArrive();
    const isStill =
      stirOf(cord) < calm.stir && !flight && cord.join === (isJoined ? 1 : 0);
    quiet = isStill ? quiet + 1 : 0;
    if (quiet > calm.frames) last = 0;
    else run();
  };
  const run = () => {
    if (!frame && isAwake) frame = requestAnimationFrame(move);
  };
  const wake = () => {
    quiet = 0;
    run();
  };
  const sleep = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    owed = 0;
  };
  /** What still flies is there, and the cord is at rest. */
  const settle = () => {
    sleep();
    const landed = flight;
    flight = null;
    hang();
    landed?.onArrive();
  };
  const isMoving = () => level === "full" && isAwake && cord !== null;

  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || !isMoving() || !scene || !cord)
        return;
      const origin = scene.getBoundingClientRect();
      const at = { x: event.clientX - origin.x, y: event.clientY - origin.y };
      const before = hand ?? at;
      const reach = (far: number) => Math.min(22, Math.max(-22, far));
      hand = at;
      const moved = pluckCord(cord, at, {
        x: reach(at.x - before.x),
        y: reach(at.y - before.y),
      });
      if (!moved) return;
      cord = moved;
      wake();
    },
    { passive: true, signal: listeners.signal },
  );
  const sizes = new ResizeObserver(hang);
  if (scene) sizes.observe(scene);

  return {
    setLevel: (next) => {
      if (next === level) return;
      level = next;
      if (level !== "full") settle();
    },
    setJoined: (next) => {
      if (next === isJoined) return;
      isJoined = next;
      if (!isMoving() || !cord) {
        settle();
        return;
      }
      if (!isJoined) cord = cutCord(cord);
      wake();
    },
    setAwake: (next) => {
      if (next === isAwake) return;
      isAwake = next;
      if (!isAwake) settle();
    },
    send: (pause, onArrive) => {
      if (!isMoving()) {
        onArrive();
        return () => {};
      }
      const own = { start: performance.now() + pause, onArrive };
      flight = own;
      wake();
      return () => {
        if (flight !== own) return;
        flight = null;
        draw();
      };
    },
    stop: () => {
      listeners.abort();
      sizes.disconnect();
      sleep();
      flight = null;
      draw();
    },
  };
}
