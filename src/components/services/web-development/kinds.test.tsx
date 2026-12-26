import { prerender } from "react-dom/static";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { editions, type Edition } from "@/lib/i18n/editions";

import { fullService } from "../shared/fixture";
import { KindsLive } from "./kinds-live";
import { frontPicture } from "./pictures";
import { placeBlock, planBlocks, type PlanName } from "./plans";

vi.mock("@/sanity/env", () => ({
  projectId: "proj",
  dataset: "test",
  offlineApiHost: undefined,
}));

/** The server's HTML, once every lazy part and async button is in it. */
async function render(node: ReactNode): Promise<string> {
  const { prelude } = await prerender(node);
  return new Response(prelude).text();
}

describe("the kinds of site", () => {
  const { kinds } = fullService;
  const draw = (edition: Edition) =>
    render(
      <KindsLive
        kinds={kinds}
        dir={editions[edition].dir}
        picture={frontPicture}
      />,
    );

  // covers: AC-4, AC-W13
  it("give the server's HTML every kind with its text and its parts", async () => {
    const html = await draw("en");
    for (const { title, text, parts } of kinds)
      for (const word of [title, text, ...parts]) expect(html).toContain(word);
    expect(html.match(/<button/g)).toHaveLength(kinds.length);
    // A state no code can change is not said.
    expect(html).not.toContain("aria-expanded");
    expect(html).not.toContain("tabindex");
  });

  // covers: AC-W13
  it.each(["ar", "en"] as const)(
    "set the blocks in the first kind's plan on %s",
    async (edition) => {
      const html = await draw(edition);
      const first = kinds[0]?.plan as PlanName;
      for (const name of planBlocks) {
        const block = placeBlock(first, name, editions[edition].dir);
        expect(html).toMatch(
          new RegExp(
            `wa-block-${name}" style="--wa-x:${block.x};--wa-y:${block.y};--wa-w:${block.width};--wa-d:${block.depth};--wa-h:${block.height};`,
          ),
        );
      }
    },
  );
});
