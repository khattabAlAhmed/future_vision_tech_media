import { describe, expect, it } from "vitest";

import { vFacets } from "@/components/hero/v3d/geometry";

import { appIconSvg, browserIconSvg } from "./mark-svg";

describe("the mark as SVG text", () => {
  // covers: AC-Y6 (spec 0020.4): the committed file cannot drift
  it("writes src/app/icon.svg, with a dark scheme style", async () => {
    const svg = browserIconSvg();
    expect(svg).toContain("prefers-color-scheme:dark");
    await expect(`${svg}\n`).toMatchFileSnapshot("../../app/icon.svg");
  });

  // covers: AC-Y6: every corner inside the central 80% safe circle
  it("keeps the maskable mark inside the safe zone", () => {
    const side = Number(/viewBox="\S+ \S+ (\S+) /.exec(appIconSvg(0.62))?.[1]);
    const reach = Math.max(
      ...vFacets.flatMap((f) => f.corners.map(([x, y]) => Math.hypot(x, y))),
    );
    expect(reach / side).toBeLessThanOrEqual(0.4);
  });
});
