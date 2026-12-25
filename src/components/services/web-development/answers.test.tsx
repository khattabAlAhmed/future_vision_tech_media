import { prerender } from "react-dom/static";
import type { ComponentType, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { WorldServicePage } from "@/components/worlds/service-parts";
import { editions, type Edition } from "@/lib/i18n/editions";

import { answersOf, groundsFor, quoteHref } from "./answers-order";
import { bareService, fullService, pageProps } from "./fixture";
import { KindsLive } from "./kinds-live";
import { frontPicture } from "./pictures";
import { placeBlock, planBlocks, type PlanName } from "./plans";

vi.mock("@/sanity/env", () => ({
  projectId: "proj",
  dataset: "test",
  offlineApiHost: undefined,
}));
// The App Router's version of this module is only there in a Next.js build.
vi.mock("next/dynamic", async () => {
  const { lazy } = await import("react");
  type Loaded = ComponentType<Record<string, unknown>>;
  return {
    default: (load: () => Promise<Loaded>) =>
      lazy(async () => ({ default: await load() })),
  };
});
// The buttons read the edition from the route, which only a page has.
vi.mock("next/root-params", () => ({ edition: async () => "en" }));

const { Answers } = await import("./answers");
const { webWords } = await import("./words");

/** The server's HTML, once every lazy part and async button is in it. */
async function render(node: ReactNode): Promise<string> {
  const { prelude } = await prerender(node);
  return new Response(prelude).text();
}

const answers = (props: Parameters<typeof pageProps>[0] = {}) => {
  const page = pageProps(props);
  return render(
    <Answers {...page} words={webWords[page.locale]} before="raised" />,
  );
};

const noContact = { whatsapp: " ", email: null };

describe("the answers", () => {
  // covers: AC-4, AC-W13 (spec 0023.1)
  it("are all in the server's HTML, open or closed", async () => {
    const html = await answers();
    const { comparison, relatedWork } = fullService;
    for (const text of [
      comparison?.intro,
      ...(comparison?.rows ?? []).flatMap(({ other, ours }) => [other, ours]),
      ...[...fullService.deliverables, ...fullService.process].flatMap(
        ({ title, text }) => [title, text],
      ),
      ...[...fullService.costFactors, ...fullService.needs].map(
        ({ text }) => text,
      ),
      ...relatedWork.map(({ title }) => title),
      "The answer to How long.",
      "The answer to Who owns it.",
    ])
      expect(html).toContain(text);
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html.match(/<details open/g)).toHaveLength(1);
  });

  // covers: AC-W13
  it("leave out a part with no content, and its heading", async () => {
    expect(await answers({ service: bareService, contact: noContact })).toBe(
      "",
    );
    const parts: [keyof WorldServicePage, string][] = [
      ["comparison", "web-compare"],
      ["deliverables", "web-receive"],
      ["process", "web-steps"],
      ["relatedWork", "web-work"],
      ["faq", "web-faq"],
      ["doorServices", "web-others"],
    ];
    for (const [field, id] of parts) {
      const html = await answers({
        service: { ...fullService, [field]: bareService[field] },
      });
      expect(html, field).not.toContain(id);
      expect(html.match(/<section/g), field).toHaveLength(7);
    }
  });

  // covers: AC-W13
  it("name the cost section by the half that is there", async () => {
    const html = await answers({ service: { ...fullService, needs: [] } });
    expect(html).toContain('aria-labelledby="web-cost"');
    expect(html).not.toContain("web-needs");
  });

  // covers: AC-W13
  it("show four other services at most, the same layer first", async () => {
    const html = await answers();
    const links = [...html.matchAll(/href="\/en\/services\/([^"]+)"/g)];
    expect(links.map((link) => link[1])).toEqual([
      "store",
      "system",
      "hosting",
    ]);
  });
});

describe("the ground under the answers", () => {
  // covers: AC-W13
  it("is the approved one when nothing is missing", () => {
    const service = { ...fullService, relatedWork: [] };
    const names = answersOf(service, pageProps().contact);
    expect(groundsFor(names, "raised").map(({ ground }) => ground)).toEqual([
      "base",
      "teal",
      "base",
      "raised",
      "base",
      "amber",
      "base",
    ]);
  });

  // covers: AC-W13
  it("never repeats, whichever parts are missing", () => {
    const all = answersOf(fullService, pageProps().contact);
    expect(all).toHaveLength(8);
    for (let some = 0; some < 2 ** all.length; some++) {
      const names = all.filter((_, i) => some & (1 << i));
      for (const before of ["base", "raised"] as const) {
        const grounds = [
          before,
          ...groundsFor(names, before).map(({ ground }) => ground),
        ];
        expect(
          grounds.some((ground, i) => ground === grounds[i + 1]),
          `${before}: ${names.join(", ")}`,
        ).toBe(false);
      }
    }
  });
});

describe("the quote", () => {
  // covers: AC-W13
  it("puts WhatsApp first, and names the service in the edition's language", async () => {
    const html = await answers({ edition: "sa", locale: "ar" });
    const message = encodeURIComponent(
      "مرحبًا، أودّ الحصول على عرض سعر لخدمة تطوير المواقع.",
    );
    const whatsapp = html.indexOf(`https://wa.me/967700000001?text=${message}`);
    const email = html.indexOf(`mailto:test@example.com?subject=${message}`);
    expect(whatsapp).toBeGreaterThan(-1);
    expect(email).toBeGreaterThan(whatsapp);
  });

  // covers: AC-W13
  it("leaves out the way that is missing", async () => {
    const html = await answers({ contact: { email: "test@example.com" } });
    expect(html).toContain('id="quote"');
    expect(html).toContain("mailto:test@example.com");
    expect(html).not.toContain("wa.me");
  });

  // covers: AC-W1, AC-W13
  it("sends its buttons to the contact page when the section is not shown", async () => {
    expect(await answers({ contact: noContact })).not.toContain('id="quote"');
    expect(quoteHref(noContact, "sa-en")).toBe("/sa-en/contact");
    expect(quoteHref({ email: "test@example.com" }, "sa-en")).toBe("#quote");
  });
});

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
