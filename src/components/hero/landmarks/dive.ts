// The scroll into the eye (spec 0022, AC-7). landmark-hero.css makes the
// track tall and its stage sticky, at the full level on wide screens only,
// before the first paint. This file only says how far along the page is: it
// writes a few custom properties on the hero, and nothing at all elsewhere.

import { clamp, smoothstep } from "./math";

export interface DiveLook {
  /** The way into the eye, 0 to 1. */
  dive: number;
  /** How visible the text, the scrim beside it and the end layer are. */
  copy: number;
  veil: number;
  end: number;
  /** Without a film the whole stage goes, and the page is there under it. */
  stage: number;
}

/** How far down the hero's tall track the page is, 0 to 1. */
export const trackProgress = (
  top: number,
  height: number,
  screen: number,
): number => (height > screen + 1 ? clamp(-top / (height - screen), 0, 1) : 0);

/** What a point of the track shows. */
export function diveLook(progress: number, hasFilm: boolean): DiveLook {
  return {
    dive: smoothstep(0, 1, (progress - 0.08) / 0.82),
    copy: clamp(1 - progress * 4, 0, 1),
    veil: clamp(1 - progress * 5, 0, 1),
    end: hasFilm
      ? clamp((progress - 0.88) * 10, 0, 1)
      : clamp((progress - 0.78) * 12, 0, 1),
    stage: hasFilm ? 1 : clamp((1 - progress) * 10, 0, 1),
  };
}

/**
 * Whether `target` is in the page after the hero. Not the page itself, which
 * takes the focus on any press, nor the header or a dialog over it.
 */
export const isAfter = (hero: Element, target: Element): boolean =>
  Boolean(
    hero.parentElement?.contains(target) &&
    hero.compareDocumentPosition(target) === Node.DOCUMENT_POSITION_FOLLOWING,
  );

/**
 * Follows the page. `onDive` gets each new look. Returns the way back, which
 * leaves the hero as the server drew it.
 */
export function watchDive(
  hero: HTMLElement,
  onDive: (look: DiveLook, isLeaving: boolean) => void,
): () => void {
  const stage = hero.querySelector<HTMLElement>("[data-stage]");
  if (!stage) return () => {};
  const hasFilm = hero.dataset.dive === "film";
  let last = 0;
  let isTall = false;

  const follow = () => {
    const box = hero.getBoundingClientRect();
    const progress = isTall
      ? trackProgress(box.top, box.height, stage.offsetHeight)
      : 0;
    if (progress === last) return;
    last = progress;
    const look = diveLook(progress, hasFilm);
    for (const name of ["copy", "veil", "end", "stage"] as const)
      hero.style.setProperty(`--hero-${name}`, look[name].toFixed(3));
    // The still picture's own way in, when no live scene is over it.
    hero.style.setProperty(
      "--hero-zoom",
      (1 + 11 * look.dive ** 2.4).toFixed(3),
    );
    hero.toggleAttribute("data-inside", look.copy === 0);
    hero.toggleAttribute("data-ended", look.end > 0.5);
    onDive(look, false);
  };
  const measure = () => {
    isTall = getComputedStyle(stage).position === "sticky";
    follow();
  };

  // Text that has faded is still in the page: focus brings it back into view.
  const onFocus = ({ target }: FocusEvent) => {
    if (!last || !(target instanceof HTMLElement)) return;
    const isHeroText =
      stage.contains(target) && !target.closest("[data-hero-end]");
    if (isHeroText && diveLook(last, hasFilm).copy < 1)
      window.scrollTo({
        top: window.scrollY + hero.getBoundingClientRect().top,
        behavior: "instant",
      });
    // What comes after waits under the stage until the eye has opened.
    else if (!hasFilm && last < 1 && isAfter(hero, target))
      target.scrollIntoView({ block: "center", behavior: "instant" });
  };

  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(hero);
  sizes.observe(stage);
  window.addEventListener("scroll", follow, { passive: true });
  document.addEventListener("focusin", onFocus);
  return () => {
    sizes.disconnect();
    window.removeEventListener("scroll", follow);
    document.removeEventListener("focusin", onFocus);
    for (const name of ["copy", "veil", "end", "stage", "zoom"])
      hero.style.removeProperty(`--hero-${name}`);
    hero.removeAttribute("data-inside");
    hero.removeAttribute("data-ended");
    onDive(diveLook(0, hasFilm), true);
  };
}
