import { motionTokens } from "@/lib/motion/tokens";

import {
  ease,
  finePointer,
  gsap,
  inlineDirection,
  isInViewport,
  noop,
  type ScrollTrigger,
  seconds,
  SplitText,
  track,
  type Cleanup,
} from "./shared";

// The full level pieces (spec 0005, AC-7). Each one leaves anything already
// in view alone (AC-8), animates opacity and transform only, and returns a
// cleanup that restores the server DOM and styles (AC-4).

const { duration, stagger: staggerMs, travel } = motionTokens;

/** What GSAP writes on a target of an entry. */
const entryStyles = ["opacity", "transform", "translate", "rotate", "scale"];

/**
 * Plays the entry once, when the element comes in at the bottom. A jump that
 * lands past it (a link to the footer, the End key) shows it finished at
 * once: all the entries it skipped would otherwise run above the screen,
 * unseen, just as the visitor taps what they came for (AC-11). By hand,
 * since progress(1) and revert() both measure in the middle of the scroll.
 */
const entryTrigger = (trigger: Element) => ({
  trigger,
  start: "top 90%",
  once: true,
  onEnter: ({ progress, animation }: ScrollTrigger) => {
    if (progress < 1 || !animation) return;
    const targets = (animation as gsap.core.Tween).targets<HTMLElement>();
    animation.kill();
    for (const { style } of targets) {
      for (const name of entryStyles) style.removeProperty(name);
    }
  },
});

export interface RevealOptions {
  /** Animate each child in turn instead of the element as a whole. */
  stagger?: boolean;
  /**
   * Travel up (block) or from the inline start side (inline, mirrored in
   * RTL). Never from the end: that overflow would widen a phone's page.
   */
  axis?: "block" | "inline";
  /** Draw the element in along the inline axis (scaleX from the inline start). */
  draw?: boolean;
}

/** A staggered entry when the element scrolls into view. */
export function animateReveal(
  element: HTMLElement,
  { stagger = false, axis = "block", draw = false }: RevealOptions = {},
): Cleanup {
  if (isInViewport(element)) return noop;
  if (draw) {
    const context = gsap.context(() => {
      gsap.from(element, {
        scaleX: 0,
        transformOrigin:
          inlineDirection() === 1 ? "left center" : "right center",
        duration: seconds(duration.headline),
        ease: ease.inOut,
        clearProps: "transform",
        scrollTrigger: entryTrigger(element),
      });
    });
    return track(() => context.revert());
  }
  const targets = stagger ? Array.from(element.children) : [element];
  const context = gsap.context(() => {
    gsap.from(targets, {
      opacity: 0,
      x: axis === "inline" ? -travel.reveal * inlineDirection() : 0,
      y: axis === "block" ? travel.reveal : 0,
      duration: seconds(duration.reveal),
      ease: ease.out,
      stagger: stagger ? seconds(staggerMs) : 0,
      clearProps: "opacity,transform",
      scrollTrigger: entryTrigger(element),
    });
  });
  return track(() => context.revert());
}

// A link, emphasis, an isolate or a language change inside: never split.
const keepWhole = "a, em, bdi, [lang]";

/**
 * Splits a heading by words only (Arabic letters stay joined) and brings the
 * words in one after another. SplitText keeps the full text as the heading's
 * accessible name and splits again after fonts load or a resize; revert()
 * removes the split and those listeners (AC-4, AC-9, AC-14).
 */
export function animateSplit(heading: HTMLElement): Cleanup {
  if (heading.querySelector(keepWhole) || isInViewport(heading)) return noop;
  const context = gsap.context(() => {
    SplitText.create(heading, {
      type: "words",
      // Spans, so the heading keeps valid phrasing content.
      tag: "span",
      aria: "auto",
      autoSplit: true,
      onSplit: (split) =>
        gsap.from(split.words, {
          opacity: 0,
          y: travel.reveal,
          duration: seconds(duration.headline),
          ease: ease.out,
          stagger: seconds(staggerMs),
          scrollTrigger: entryTrigger(heading),
        }),
    });
  });
  return track(() => context.revert());
}

/**
 * Pins the section and moves its track of children along the inline axis
 * while the visitor scrolls `length` screens (mirrored in RTL). Out of view
 * at activation only, since it changes the layout.
 */
export function pinSection(
  section: HTMLElement,
  trackElement: HTMLElement,
  length: number,
): Cleanup {
  if (isInViewport(section)) return noop;
  const direction = inlineDirection();
  const context = gsap.context(() => {
    gsap.set(section, { overflow: "clip" });
    gsap.set(trackElement, {
      display: "flex",
      flexWrap: "nowrap",
      width: "max-content",
    });
    gsap.set(trackElement.children, {
      flex: "0 0 auto",
      width: "min(80vw, 36rem)",
    });
    gsap.to(trackElement, {
      x: () => -(trackElement.scrollWidth - section.clientWidth) * direction,
      ease: ease.inOut,
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${length * window.innerHeight}`,
        pin: true,
        // ScrollTrigger skips the spacing under a flex parent by default.
        pinSpacing: true,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
  });
  // The revert can leave a zero transform on the track. None of these
  // elements has an inline style in the server render, so clear them all.
  return track(() => {
    context.revert();
    gsap.set([section, trackElement, ...trackElement.children], {
      clearProps: "all",
    });
  });
}

/** At most this far toward the pointer, in pixels. */
const magneticReach = 8;

/**
 * Pulls the wrapper's child a little toward the pointer (a 0 to 1 share of
 * its offset, capped at 8px) and lets it go with ease.inOut. Fine pointers
 * only; the wrapper is measured, so the moving child never feeds back.
 */
export function magnetic(wrapper: HTMLElement, strength = 0.3): Cleanup {
  const target = wrapper.firstElementChild;
  if (!matchMedia(finePointer).matches || !(target instanceof HTMLElement)) {
    return noop;
  }
  const pull = (offset: number) =>
    Math.max(-magneticReach, Math.min(magneticReach, offset * strength));
  const context = gsap.context(() => {});
  const move = (event: PointerEvent) => {
    const box = wrapper.getBoundingClientRect();
    context.add(() =>
      gsap.to(target, {
        x: pull(event.clientX - (box.left + box.width / 2)),
        y: pull(event.clientY - (box.top + box.height / 2)),
        duration: seconds(duration.fast),
        ease: ease.out,
        overwrite: "auto",
      }),
    );
  };
  const leave = () => {
    context.add(() =>
      gsap.to(target, {
        x: 0,
        y: 0,
        duration: seconds(duration.page),
        ease: ease.inOut,
        overwrite: "auto",
      }),
    );
  };
  wrapper.addEventListener("pointermove", move);
  wrapper.addEventListener("pointerleave", leave);
  return track(() => {
    wrapper.removeEventListener("pointermove", move);
    wrapper.removeEventListener("pointerleave", leave);
    context.revert();
    gsap.set(target, { clearProps: "transform" });
  });
}

/** The label sits this far from the pointer, toward the inline end and down. */
const cursorOffset = 16;

/**
 * A pill label that follows the pointer over a media area, beside the
 * native cursor (which stays visible). Decorative: the label is aria-hidden.
 */
export function mediaCursor(area: HTMLElement, label: HTMLElement): Cleanup {
  if (!matchMedia(finePointer).matches) return noop;
  const direction = inlineDirection();
  const context = gsap.context(() => {
    gsap.set(label, { left: 0, right: "auto", top: 0 });
  });
  const place = (event: PointerEvent) => {
    const box = area.getBoundingClientRect();
    const x = event.clientX - box.left;
    gsap.set(label, {
      x:
        direction === 1
          ? x + cursorOffset
          : x - cursorOffset - label.offsetWidth,
      y: event.clientY - box.top + cursorOffset,
    });
  };
  const fade = (opacity: number) =>
    context.add(() =>
      gsap.to(label, {
        opacity,
        duration: seconds(duration.fast),
        overwrite: "auto",
      }),
    );
  const enter = (event: PointerEvent) => {
    place(event);
    fade(1);
  };
  const leave = () => fade(0);
  area.addEventListener("pointerenter", enter);
  area.addEventListener("pointermove", place);
  area.addEventListener("pointerleave", leave);
  return track(() => {
    area.removeEventListener("pointerenter", enter);
    area.removeEventListener("pointermove", place);
    area.removeEventListener("pointerleave", leave);
    context.revert();
    gsap.set(label, { clearProps: "left,right,top,transform,opacity" });
  });
}
