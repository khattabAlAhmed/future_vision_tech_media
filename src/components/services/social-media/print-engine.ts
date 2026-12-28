import { readLevel } from "@/components/motion/motion-store";

import { postPictures } from "./pictures";
import { printNames, type Place } from "./plan";
import { sharedWords, type PostState } from "./post-state";
import { clamp } from "./screen";

// The print of one post (spec 0023.8, AC-H10): the paper takes the shape of
// the place, the words that stay glide to their new spot, and the seal comes
// down. React has already changed the words when this is told.

export interface Print {
  show: (post: PostState) => void;
  stop: () => void;
}

/** The frame of each place, in widths of the picture, which is 1 by 1.25. */
const frames: Record<Place, readonly [number, number]> = {
  feed: [1, 1.25],
  story: [0.7031, 1.25],
  x: [1, 0.5625],
  linkedin: [1, 1],
};
const tall = 1.25;

interface Word {
  text: string;
  left: number;
  top: number;
}

export function startPrint(root: HTMLElement, first: PostState): Print {
  const find = (name: string) => root.querySelector<HTMLElement>(name)!;
  const print = find(".sm-print");
  const picture = find(".sm-pic");
  const text = find(".sm-text");
  const shots = [...picture.querySelectorAll<HTMLElement>(".sm-shot")];
  let shown = first;
  let words: Word[] = [];

  const spans = () =>
    [...text.children].filter(
      (each): each is HTMLElement =>
        each instanceof HTMLElement && !each.classList.contains("sm-ghost"),
    );
  const read = () =>
    spans().map((span) => ({
      text: span.textContent ?? "",
      left: span.offsetLeft,
      top: span.offsetTop,
    }));

  /** Where the text stands and where the paper ends, for this place. */
  function fit(): void {
    const { place, picture: name } = shown;
    const width = picture.offsetWidth;
    const [across, down] = frames[place];
    const isStory = place === "story";
    const set = (key: string, value: string) =>
      print.style.setProperty(key, value);
    // First of all: the side decides how the words break.
    set("--sm-side", `${((1 - across) / 2) * width}px`);
    const own = Math.max(
      0,
      ...spans().map((span) => span.offsetTop + span.offsetHeight),
    );
    const room = text.offsetHeight;
    const above = text.offsetTop - picture.offsetTop;
    const half = own / 2 / width;
    const calm = postPictures[name].calm ?? [0, 0.8, 1, 0.2];
    const middle = clamp(
      (calm[1] + calm[3] / 2) * tall,
      half + 0.06,
      tall - half - 0.06,
    );
    const lift = (tall - down) * width;
    const up = isStory
      ? room + above - picture.offsetHeight
      : lift + room - own;
    set("--sm-lift", `${-lift}px`);
    set("--sm-up", `${-up}px`);
    set("--sm-ty", `${isStory ? middle * width - own / 2 - above : -lift}px`);
    if (isStory) {
      set("--sm-cy", `${(middle / tall) * 100}%`);
      set("--sm-hf", `${(half / tall) * 100}%`);
    }
    // The picture keeps its size, and moves only as far as the frame needs to
    // keep what matters in view.
    const keep = (at: number, size: number, most: number) =>
      clamp(at, size / 2, most - size / 2);
    printNames.forEach((each, i) => {
      const [x, y] = postPictures[each].focus;
      const aside = (0.5 - keep(x, across, 1)) * width;
      const off = (down / 2 - keep(y * tall, down, tall)) * width;
      const shot = shots[i];
      if (shot)
        shot.style.transform = `translate(${aside.toFixed(1)}px, ${off.toFixed(1)}px)`;
    });
    words = read();
  }

  function ghost({ text: gone, left, top }: Word): void {
    const span = document.createElement("span");
    span.className = "sm-ghost";
    span.textContent = gone;
    span.style.left = `${left}px`;
    span.style.top = `${top}px`;
    text.append(span);
    const remove = () => span.remove();
    span
      .animate([{ opacity: 1 }, { opacity: 0 }], 170)
      .finished.then(remove, remove);
  }

  /** Words that stay glide to their new place, the rest come and go. */
  function write(was: readonly Word[], isFading: boolean): void {
    const level = readLevel();
    if (level === "still") return;
    if (level !== "full" || isFading) {
      const late = isFading && level === "full" ? 0.45 : 0;
      text.animate(
        [{ opacity: 0 }, { opacity: 0, offset: late }, { opacity: 1 }],
        level === "full" ? 520 : 180,
      );
      return;
    }
    const pairs = sharedWords(
      was.map((word) => word.text),
      words.map((word) => word.text),
    );
    const from = new Map(pairs.map(([i, j]) => [j, was[i]]));
    const stays = new Set(pairs.map(([i]) => i));
    spans().forEach((span, j) => {
      const [old, now] = [from.get(j), words[j]];
      if (old && now)
        span.animate(
          [
            {
              transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)`,
            },
            { transform: "none" },
          ],
          { duration: 380, easing: "cubic-bezier(.4,0,.15,1)" },
        );
      else
        span.animate(
          [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }],
          420,
        );
    });
    was.forEach((word, i) => {
      if (!stays.has(i)) ghost(word);
    });
  }

  function stamp(): void {
    if (readLevel() !== "full") return;
    find(".sm-seal").animate(
      [
        { transform: "rotate(-14deg) scale(2.1)", opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: "rotate(-7deg) scale(.95)", offset: 0.72 },
        { transform: "rotate(-7deg) scale(1)" },
      ],
      { duration: 360, easing: "cubic-bezier(.5,0,.75,.6)" },
    );
    find(".sm-cut").animate(
      [
        { transform: "none" },
        { transform: "none", offset: 0.4 },
        { transform: "translateY(2px)", offset: 0.55 },
        { transform: "none" },
      ],
      520,
    );
  }

  // The width of the column, and the letters when the typeface comes.
  const sizes = new ResizeObserver(fit);
  sizes.observe(picture);
  void document.fonts.ready.then(fit);

  return {
    show(next) {
      const [last, was] = [shown, words];
      shown = next;
      if (next.seal === "done" && last.seal !== "done") return stamp();
      for (const old of text.querySelectorAll(".sm-ghost")) old.remove();
      fit();
      if (
        next.tone !== last.tone ||
        next.length !== last.length ||
        next.place !== last.place
      )
        write(was, (last.place === "story") !== (next.place === "story"));
    },
    stop: () => sizes.disconnect(),
  };
}
