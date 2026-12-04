import { motionTokens } from "@/lib/motion/tokens";

import {
  ease,
  gsap,
  ScrollTrigger,
  seconds,
  track,
  type Cleanup,
} from "./shared";

// The facet island (spec 0009, AC-11), at the full level only. ShellEnhance
// decides the state and writes `data-header` ("bar" or "island") on the
// header; this piece only animates what the server rendered. The island's
// background box grows from the bar's size into the corner and back
// (transform only, so no text is ever drawn scaled), its controls fade in
// after it, and a 2px rule shows the page's scroll progress. Measured from
// bounding boxes, so it mirrors in RTL with no sign flip.

const { duration } = motionTokens;

export function islandHeader(header: HTMLElement): Cleanup {
  const bar = header.querySelector<HTMLElement>(".site-header-bar");
  const island = header.querySelector<HTMLElement>(".site-island");
  const box = header.querySelector<HTMLElement>(".site-island-box");
  const controls = header.querySelector<HTMLElement>(".site-island-controls");
  const progress = header.querySelector<HTMLElement>(".site-island-progress");
  if (!bar || !island || !box || !controls || !progress) return () => {};

  const context = gsap.context(() => {
    gsap.fromTo(
      progress,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      },
    );
  });

  let tween: gsap.core.Timeline | null = null;

  const toIsland = () => {
    const from = bar.getBoundingClientRect();
    const to = box.getBoundingClientRect();
    if (!to.width || !to.height) return;
    tween?.kill();
    tween = gsap
      .timeline()
      .fromTo(
        box,
        {
          x: from.left + from.width / 2 - (to.left + to.width / 2),
          y: from.top + from.height / 2 - (to.top + to.height / 2),
          scaleX: from.width / to.width,
          scaleY: from.height / to.height,
        },
        {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: seconds(duration.page),
          ease: ease.out,
          clearProps: "transform",
        },
      )
      .fromTo(
        controls,
        { opacity: 0 },
        {
          opacity: 1,
          duration: seconds(duration.fast),
          ease: ease.out,
          clearProps: "opacity",
        },
        seconds(duration.page) * 0.4,
      );
  };

  const observer = new MutationObserver(() => {
    if (header.getAttribute("data-header") === "island") toIsland();
    else tween?.progress(1);
  });
  observer.observe(header, {
    attributes: true,
    attributeFilter: ["data-header"],
  });

  return track(() => {
    observer.disconnect();
    tween?.kill();
    context.revert();
    gsap.set([box, controls, progress], { clearProps: "all" });
    header.removeAttribute("data-header");
    ScrollTrigger.refresh();
  });
}
