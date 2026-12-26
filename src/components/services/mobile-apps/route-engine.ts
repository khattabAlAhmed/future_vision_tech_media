import { readLevel } from "@/components/motion/motion-store";

import {
  lineNames,
  routeLines,
  type LineName,
  type Point,
  type RoutePlaces,
} from "./route-lines";

// Draws the lines of the route map (spec 0023.3, AC-M8): measures the stops,
// again after every new size, and writes the paths. They draw themselves once
// when the map is first seen, and a light runs to the stop that is pointed at.

const seenAt = (isStanding: boolean) => (isStanding ? 0.08 : 0.3);

/** The line that leads to a stop, by the first letter of its name. */
const lineTo = (stop: string): LineName | null => {
  if (stop === "live" || stop.startsWith("a")) return "a";
  if (stop.startsWith("b")) return "b";
  return stop.startsWith("u") ? "afterA" : null;
};

export function startRoute(map: HTMLElement): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  const drawing = map.querySelector<SVGElement>("svg");
  const light = map.querySelector<SVGPathElement>(".ma-line-light");
  const stops = [...map.querySelectorAll<HTMLElement>("[data-stop]")];
  const lines = lineNames.flatMap((name) => {
    const path = map.querySelector<SVGPathElement>(`[data-line="${name}"]`);
    return path ? [{ name, path }] : [];
  });
  let isSeen = false;
  let running: Animation[] = [];
  let train: Animation | undefined;

  const middleOf = (stop: string): Point => {
    const ring = map.querySelector(`[data-stop="${stop}"] .ma-ring`);
    const from = map.getBoundingClientRect();
    const at = ring?.getBoundingClientRect() ?? from;
    return [
      at.left + at.width / 2 - from.left,
      at.top + at.height / 2 - from.top,
    ];
  };
  const topOf = (id: string) =>
    (map.querySelector(`#${id}`)?.getBoundingClientRect().top ?? 0) -
    map.getBoundingClientRect().top;
  const lastOf = (line: string) =>
    stops.findLast(({ dataset }) => dataset.stop?.startsWith(line))?.dataset
      .stop ?? "";

  const clear = () => {
    running.forEach((animation) => animation.cancel());
    running = [];
    drawing?.style.removeProperty("opacity");
    for (const { path } of lines) path.removeAttribute("style");
  };
  /** Not drawn yet, for the moment the map is first seen. */
  const hide = () => {
    const level = readLevel();
    if (level === "light") drawing?.style.setProperty("opacity", "0");
    if (level !== "full") return;
    for (const { path } of lines) {
      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length} ${length + 40}`;
      path.style.strokeDashoffset = `${length}`;
    }
  };

  const draw = () => {
    if (map.offsetWidth === 0) return;
    clear();
    const places: RoutePlaces = {
      dir: getComputedStyle(map).direction === "rtl" ? -1 : 1,
      start: middleOf("start"),
      live: middleOf("live"),
      firstA: middleOf("a0"),
      lastA: middleOf(lastOf("a")),
      firstB: middleOf("b0"),
      firstUpdate: middleOf("u0"),
      lastUpdate: middleOf(lastOf("u")),
      nameA: topOf("ma-store-a"),
      nameB: topOf("ma-store-b"),
      updates: topOf("ma-updates"),
    };
    const paths = routeLines(places);
    for (const { name, path } of lines) path.setAttribute("d", paths[name]);
    if (!isSeen) hide();
  };

  const show = () => {
    isSeen = true;
    const level = readLevel();
    if (level === "full")
      running = lines.map(({ name, path }) => {
        const isAfter = name.startsWith("after");
        const animation = path.animate(
          { strokeDashoffset: [path.style.strokeDashoffset, "0"] },
          {
            duration: isAfter ? 1500 : 1200,
            delay: isAfter ? 1050 : 150,
            easing: "cubic-bezier(.4,.15,.4,1)",
            fill: "both",
          },
        );
        animation.onfinish = () => {
          path.removeAttribute("style");
          animation.cancel();
        };
        return animation;
      });
    else {
      clear();
      if (level === "light")
        drawing?.animate({ opacity: [0, 1] }, { duration: 300 });
    }
  };

  /** A short light runs along the line and fills the ring as it arrives. */
  const run = (stop: HTMLElement) => {
    const name = stop.dataset.stop ?? "";
    const path = lines.find((line) => line.name === lineTo(name))?.path;
    train?.cancel();
    stop.style.setProperty("--ma-wait", "0s");
    if (!path || !light || readLevel() !== "full") return;
    const goal = middleOf(name);
    const whole = path.getTotalLength();
    const parts = 260;
    let nearest = { far: Infinity, at: 0 };
    for (let i = 0; i <= parts; i++) {
      const at = (whole * i) / parts;
      const { x, y } = path.getPointAtLength(at);
      const far = Math.hypot(x - goal[0], y - goal[1]);
      if (far < nearest.far - 0.01) nearest = { far, at };
    }
    const from = Math.max(0, nearest.at - 620);
    const duration = 200 + (nearest.at - from) * 0.55;
    const length = 84;
    const end = length - nearest.at + 10;
    light.setAttribute("d", path.getAttribute("d") ?? "");
    light.style.strokeDasharray = `${length} ${whole + length}`;
    stop.style.setProperty("--ma-wait", `${Math.round(duration - 60)}ms`);
    train = light.animate(
      [
        { strokeDashoffset: length - from, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { strokeDashoffset: end, opacity: 1, offset: 0.92 },
        { strokeDashoffset: end, opacity: 0 },
      ],
      { duration, easing: "cubic-bezier(.4,.1,.6,1)" },
    );
  };

  for (const stop of stops) {
    // Only code can answer a stop, so only code lets the Tab key reach it.
    stop.tabIndex = 0;
    stop.addEventListener(
      "pointerenter",
      ({ pointerType }) => pointerType === "mouse" && run(stop),
      { signal },
    );
    stop.addEventListener(
      "focus",
      () => stop.matches(":focus-visible") && run(stop),
      { signal },
    );
  }
  draw();
  const sizes = new ResizeObserver(draw);
  sizes.observe(map);
  const onScreen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      onScreen.disconnect();
      show();
    },
    { threshold: seenAt(matchMedia("(width <= 68.75rem)").matches) },
  );
  onScreen.observe(map);

  return () => {
    listeners.abort();
    sizes.disconnect();
    onScreen.disconnect();
    train?.cancel();
    clear();
  };
}
