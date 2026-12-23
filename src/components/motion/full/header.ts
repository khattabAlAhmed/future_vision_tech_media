import { motionTokens } from "@/lib/motion/tokens";

import { ScrollTrigger, track, type Cleanup } from "./shared";

// The facet island (spec 0009, AC-11), at the full level only. ShellEnhance
// decides the state and writes `data-header` ("bar" or "island") on the
// header; this piece only animates what the server rendered. The island's
// background box grows from the bar's size into the corner and back
// (transform only, so no text is ever drawn scaled), its controls fade in
// after it, and a 2px rule shows the page's scroll progress. Measured from
// bounding boxes, so it mirrors in RTL with no sign flip.
//
// The morph and the rule are Web Animations, not GSAP tweens: GSAP writes a
// style on the main thread every frame, just as a visitor who scrolled to a
// control taps it (spec 0005, AC-11).

const { duration, ease } = motionTokens;

/** How the progress rule trails the page: 0.3s, on a quartic ease out. */
const followMs = 300;
const followEase = "cubic-bezier(0.165, 0.84, 0.44, 1)";

export function islandHeader(header: HTMLElement): Cleanup {
  const bar = header.querySelector<HTMLElement>(".site-header-bar");
  const island = header.querySelector<HTMLElement>(".site-island");
  const box = header.querySelector<HTMLElement>(".site-island-box");
  const controls = header.querySelector<HTMLElement>(".site-island-controls");
  const progress = header.querySelector<HTMLElement>(".site-island-progress");
  if (!bar || !island || !box || !controls || !progress) return () => {};

  // The rule follows the page 0.3s behind: each scroll step starts one short
  // animation from where the rule is now to where the page is.
  let rule: Animation | undefined;
  let from = 0;
  let to = 0;
  let since = 0;
  const follow = (target: number) => {
    const now = performance.now();
    const left = 1 - Math.min(1, (now - since) / followMs);
    from = to - (to - from) * left ** 4;
    to = target;
    since = now;
    rule?.cancel();
    rule = progress.animate(
      { transform: [`scaleX(${from})`, `scaleX(${to})`] },
      { duration: followMs, easing: followEase, fill: "both" },
    );
  };
  const scroll = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => follow(self.progress),
  });
  follow(scroll.progress);

  let morph: Animation[] = [];
  const stopMorph = () => {
    for (const animation of morph) animation.cancel();
    morph = [];
  };

  const toIsland = () => {
    const start = bar.getBoundingClientRect();
    const end = box.getBoundingClientRect();
    if (!end.width || !end.height) return;
    stopMorph();
    const x = start.left + start.width / 2 - (end.left + end.width / 2);
    const y = start.top + start.height / 2 - (end.top + end.height / 2);
    const scale = `${start.width / end.width}, ${start.height / end.height}`;
    morph = [
      box.animate(
        {
          transform: [
            `translate(${x}px, ${y}px) scale(${scale})`,
            "translate(0px, 0px) scale(1, 1)",
          ],
        },
        { duration: duration.page, easing: ease.out },
      ),
      controls.animate(
        { opacity: [0, 1] },
        {
          duration: duration.fast,
          delay: duration.page * 0.4,
          easing: ease.out,
          fill: "backwards",
        },
      ),
    ];
  };

  const observer = new MutationObserver(() => {
    if (header.getAttribute("data-header") === "island") toIsland();
    else stopMorph();
  });
  observer.observe(header, {
    attributes: true,
    attributeFilter: ["data-header"],
  });

  return track(() => {
    observer.disconnect();
    stopMorph();
    scroll.kill();
    rule?.cancel();
    header.removeAttribute("data-header");
    ScrollTrigger.refresh();
  });
}
