// The needle on the dial (spec 0023.5, AC-C10). It points at the stage in the
// middle of the window, and swings there as a needle does. What moves is
// written straight to the element.

/** How strongly the needle is pulled, and how soon it comes to rest. */
const spring = { pull: 120, rest: 13 } as const;
const longest = 0.05;
const tick = 0.008;

/** A phone holds the dial at the top, so its middle is a little lower. */
const middle = () =>
  innerHeight * (matchMedia("(width < 47.5rem)").matches ? 0.52 : 0.5);

export interface Swing {
  angle: number;
  speed: number;
}

/** Where the needle is after so many seconds. Pure. */
export function swingOn(from: Swing, goal: number, seconds: number): Swing {
  let { angle, speed } = from;
  for (let left = Math.min(seconds, longest); left > 0; left -= tick) {
    const part = Math.min(left, tick);
    speed += (-spring.pull * (angle - goal) - spring.rest * speed) * part;
    angle += speed * part;
  }
  return Math.abs(speed) < 0.2 && Math.abs(angle - goal) < 0.05
    ? { angle: goal, speed: 0 }
    : { angle, speed };
}

/** Starts the dial and returns what stops it again. */
export function startDial(root: HTMLElement, isFull: boolean): () => void {
  const needle = root.querySelector<HTMLElement>(".cs-needle");
  const studs = [...root.querySelectorAll<HTMLElement>(".cs-dial button")];
  const items = [...root.querySelectorAll<HTMLElement>("li")];
  if (!needle || items.length === 0) return () => {};
  const angleAt = (stage: number) => Number(items[stage]?.dataset.angle ?? 0);
  let now: Swing = {
    angle: Number(needle.style.getPropertyValue("--a")),
    speed: 0,
  };
  let goal = now.angle;
  let stage = -1;
  let frame = 0;
  let last = 0;
  let isNear = false;

  const draw = () => needle.style.setProperty("--a", now.angle.toFixed(2));
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    now = { angle: goal, speed: 0 };
    draw();
  };
  const step = (time: number) => {
    now = swingOn(now, goal, (time - last) / 1000);
    last = time;
    draw();
    frame =
      now.angle === goal && now.speed === 0 ? 0 : requestAnimationFrame(step);
  };

  const follow = () => {
    if (!isNear) return;
    const y = middle();
    const seen = items.findIndex(
      (item) => item.getBoundingClientRect().bottom > y,
    );
    const next = seen < 0 ? items.length - 1 : seen;
    if (next === stage) return;
    stage = next;
    for (const [i, item] of items.entries()) {
      if (i === stage) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    goal = angleAt(stage);
    if (!isFull || document.hidden) return rest();
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const onClick = ({ target }: MouseEvent) => {
    if (!(target instanceof Element)) return;
    const stud = target.closest<HTMLElement>(".cs-dial button");
    const item = stud
      ? items[studs.indexOf(stud)]
      : target.closest<HTMLElement>("li");
    if (!item) return;
    const { top, height } = item.getBoundingClientRect();
    scrollBy({
      top: top + height / 2 - middle(),
      behavior: isFull ? "smooth" : "instant",
    });
  };
  const onHide = () => {
    if (document.hidden) rest();
  };

  const watch = new IntersectionObserver(
    (entries) => {
      isNear = entries.at(-1)?.isIntersecting ?? false;
      if (isNear) follow();
      else rest();
    },
    { rootMargin: "200px 0px" },
  );
  watch.observe(root);
  window.addEventListener("scroll", follow, { passive: true });
  window.addEventListener("resize", follow);
  document.addEventListener("visibilitychange", onHide);
  root.addEventListener("click", onClick);
  return () => {
    watch.disconnect();
    window.removeEventListener("scroll", follow);
    window.removeEventListener("resize", follow);
    document.removeEventListener("visibilitychange", onHide);
    root.removeEventListener("click", onClick);
    rest();
    for (const item of items) item.removeAttribute("aria-current");
  };
}
