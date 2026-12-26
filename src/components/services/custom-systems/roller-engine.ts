import { passedAt, travelOf } from "./rows";

// The roller's movement over the rows (spec 0023.5, AC-C7). Where it stands is
// one number from 0 to 1 in --cs-at, and the styles place everything by it.

export type Mill = ReturnType<typeof createMill>;

/** Where it stands when the page opens. sections.css says the same. */
export const startAt = 0.2;

export function createMill(
  ledger: HTMLElement,
  { isFull, isStill }: { isFull: boolean; isStill: boolean },
  onPassed: (rows: number) => void,
) {
  const roller = ledger.querySelector<HTMLElement>(".cs-roller");
  const row = ledger.querySelector<HTMLElement>(".cs-row");
  const lines = [...ledger.querySelectorAll<HTMLElement>(".cs-turn b")];
  let at = Number(ledger.style.getPropertyValue("--cs-at") || startAt);
  let goal = at;
  let frame = 0;

  const high = () => row?.offsetHeight ?? 0;
  const bar = () => roller?.offsetHeight ?? 0;
  /** The whole way of the roller in pixels. */
  const travel = () => travelOf(high(), bar()) || 1;

  function draw(): void {
    ledger.style.setProperty("--cs-at", at.toFixed(4));
    onPassed(passedAt(at, high(), bar()));
    if (isStill) return;
    // The lines on its skin go round with it. Each is brightest where it is
    // nearest, and gone while it is behind.
    const radius = bar() * 0.4 || 1;
    lines.forEach((line, i) => {
      const angle = (at * travel()) / radius + (i * 2 * Math.PI) / lines.length;
      line.style.transform = `translateY(${(Math.sin(angle) * radius).toFixed(1)}px)`;
      line.style.opacity = Math.max(0, Math.cos(angle) * 0.3).toFixed(2);
    });
  }

  const step = () => {
    const left = goal - at;
    at = Math.abs(left) * travel() < 0.4 ? goal : at + left * 0.3;
    draw();
    frame = at === goal ? 0 : requestAnimationFrame(step);
  };

  draw();

  return {
    travel,
    /** Where it stands, or where it is on its way to. */
    goal: () => goal,
    rollTo(to: number): void {
      goal = Math.min(Math.max(to, 0), 1);
      if (!isFull) {
        at = goal;
        draw();
      } else if (!frame) frame = requestAnimationFrame(step);
    },
    /** For when the rows change their size. */
    draw,
    stop(): void {
      cancelAnimationFrame(frame);
      frame = 0;
      at = goal;
      ledger.style.setProperty("--cs-at", at.toFixed(4));
    },
  };
}
