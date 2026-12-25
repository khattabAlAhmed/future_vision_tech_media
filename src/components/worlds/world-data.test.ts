import { readFileSync } from "node:fs";

import { evaluate, parse } from "groq-js";
import { describe, expect, it, vi } from "vitest";

import { planNames } from "@/components/services/web-development/plans";
import { listParams } from "@/sanity/lib/params";
import { servicePageQuery } from "@/sanity/lib/queries";
import type { ServicePageQueryResult } from "@/sanity/types";

vi.mock("server-only", () => ({}));
vi.mock("@/sanity/lib/fetch", () => ({ fetchSanity: vi.fn() }));

const { toWorldServicePage } = await import("./world-data");

// Spec 0023, AC-1 and AC-2: the page's data, cleaned.

type Input = Parameters<typeof toWorldServicePage>[0];

const step = (key: string, title: string | null, text: string | null) => ({
  _key: key,
  title,
  text,
});
const line = (key: string, text: string | null) => ({ _key: key, text });
const five = ["a", "b", "c", "d", "e"].map((name) => line(name, name));

const base: Input = {
  slug: "web-development",
  side: "built",
  page: "web-development",
  market: "all",
  _updatedAt: "2026-12-25T00:00:00Z",
  seo: { title: "Web development", description: "Sites." },
  title: "Web development",
  summary: "Sites.",
  bothLanguages: {
    title: { ar: "تطوير المواقع", en: "Web development" },
    summary: { ar: "مواقع.", en: "Sites." },
  },
  body: null,
  coverImage: null,
  layer: null,
  glyph: null,
  specs: null,
  deliverables: null,
  steps: null,
  costFactors: null,
  needs: null,
  comparison: null,
  kinds: null,
  stills: null,
  reel: null,
  doorServices: [],
  process: [step("door", "Door step", "From the side.")],
  relatedWork: [],
  faq: [],
};

describe("toWorldServicePage", () => {
  it("leaves every new part empty when the service has none", () => {
    expect(toWorldServicePage(base)).toMatchObject({
      page: "web-development",
      side: "built",
      markets: ["ye", "sa"],
      updatedAt: "2026-12-25T00:00:00Z",
      costFactors: [],
      needs: [],
      comparison: null,
      kinds: [],
    });
  });

  // covers: AC-2
  it("shows the shared page for an unknown name and for the other side", () => {
    expect(toWorldServicePage({ ...base, page: "old-page" }).page).toBeNull();
    expect(toWorldServicePage({ ...base, side: "seen" }).page).toBeNull();
    expect(toWorldServicePage({ ...base, page: null }).page).toBeNull();
  });

  // The editor's draft carries stega marks, which must not pick a page or a
  // plan, nor reach the search preview.
  it("reads the marked names of a draft like the published ones", () => {
    // Stega is a run of characters with no width after the value.
    const mark = (value: string) =>
      `${value}${"\u200b\u200c\u200d\ufeff".repeat(4)}`;
    const page = toWorldServicePage({
      ...base,
      side: mark("built"),
      page: mark("web-development"),
      market: mark("sa"),
      seo: { title: mark("Web development"), description: mark("Sites.") },
      title: mark("Web development"),
      bothLanguages: {
        title: { ar: null, en: mark("Web development") },
        summary: { ar: mark("مواقع."), en: mark("Sites.") },
      },
      kinds: [
        {
          ...step("one", mark("Company site"), mark("Presents it.")),
          plan: mark("company"),
          parts: five,
        },
      ],
    });
    expect(page).toMatchObject({
      side: "built",
      page: "web-development",
      markets: ["sa"],
      seo: base.seo,
      bothLanguages: {
        title: { ar: "Web development", en: "Web development" },
        summary: { ar: "مواقع.", en: "Sites." },
      },
      kinds: [{ plan: "company" }],
    });
  });

  it("gives a main page its title and summary in both languages", () => {
    const both = (change: Partial<Input>) =>
      toWorldServicePage({ ...base, ...change }).bothLanguages;
    expect(both({})).toEqual(base.bothLanguages);
    // The shared page has no use for them.
    expect(both({ page: null })).toBeNull();
    expect(both({ side: "seen" })).toBeNull();
    // Never a blank title, never a summary in the wrong language.
    expect(
      both({
        bothLanguages: {
          title: { ar: " ", en: "Web development" },
          summary: { ar: null, en: "Sites." },
        },
      }),
    ).toEqual({
      title: { ar: "Web development", en: "Web development" },
      summary: { ar: null, en: "Sites." },
    });
    expect(both({ bothLanguages: null })).toEqual({
      title: { ar: "Web development", en: "Web development" },
      summary: { ar: null, en: null },
    });
  });

  it("uses the service's own steps on a main page, else the side's", () => {
    const steps = [
      step("one", "Own step", "Of this service."),
      step("half", "No text", " "),
    ];
    const keys = (input: Partial<Input>) =>
      toWorldServicePage({ ...base, ...input }).process.map(({ key }) => key);
    expect(keys({ steps })).toEqual(["one"]);
    expect(keys({ steps: [step("half", "No text", null)] })).toEqual(["door"]);
    expect(keys({ steps: [] })).toEqual(["door"]);
    // Steps left in the document after the page was cleared.
    expect(keys({ steps, page: null })).toEqual(["door"]);
  });

  it("drops blank lines and half filled comparison rows", () => {
    const comparison = {
      intro: " ",
      other: "Template",
      ours: "Custom",
      rows: [
        { _key: "full", label: "Design", other: "Shared", ours: "Yours" },
        { _key: "half", label: "Arabic", other: "Varies", ours: null },
      ],
    };
    const page = toWorldServicePage({
      ...base,
      costFactors: [
        line("one", "Pages"),
        line("two", " "),
        line("three", null),
      ],
      needs: [line("one", "A logo")],
      comparison,
    });
    expect(page.costFactors).toEqual([{ key: "one", text: "Pages" }]);
    expect(page.needs).toEqual([{ key: "one", text: "A logo" }]);
    expect(page.comparison).toEqual({
      intro: null,
      other: "Template",
      ours: "Custom",
      rows: [{ key: "full", label: "Design", other: "Shared", ours: "Yours" }],
    });
    const compared = (change: Partial<typeof comparison>) =>
      toWorldServicePage({
        ...base,
        comparison: { ...comparison, ...change },
      }).comparison;
    expect(compared({ ours: "" })).toBeNull();
    expect(compared({ rows: [] })).toBeNull();
  });

  it("keeps a kind of site only when it is complete, each plan once", () => {
    const kind = (key: string, change: object = {}) => ({
      ...step(key, "Company site", "Presents the company."),
      plan: "company",
      parts: five,
      ...change,
    });
    const kinds = [
      kind("good"),
      kind("same-plan"),
      kind("unknown-plan", { plan: "portfolio" }),
      kind("no-plan", { plan: null }),
      kind("no-text", { plan: "event", text: "" }),
      kind("four-parts", { plan: "event", parts: five.slice(1) }),
      kind("blank-part", {
        plan: "event",
        parts: [...five.slice(1), line("f", " ")],
      }),
      kind("event", { plan: "event" }),
    ];
    const page = toWorldServicePage({ ...base, kinds });
    expect(page.kinds.map(({ key, plan }) => [key, plan])).toEqual([
      ["good", "company"],
      ["event", "event"],
    ]);
    expect(page.kinds[0]?.parts).toEqual(["a", "b", "c", "d", "e"]);
    expect(toWorldServicePage({ ...base, kinds, page: null }).kinds).toEqual(
      [],
    );
  });
});

// The local content the Web development page is built and looked at with.
describe("the showcase web development service", () => {
  const dataset = readFileSync("seed/showcase.ndjson", "utf8")
    .split("\n")
    .filter((row) => row.trim() !== "")
    .map((row): unknown => JSON.parse(row));

  async function read(locale: "ar" | "en", market: "ye" | "sa") {
    const params = {
      ...listParams(locale, market, "published"),
      slug: "web-development",
    };
    const result = await evaluate(parse(servicePageQuery, { params }), {
      dataset,
      params,
    });
    const service = (await result.get()) as ServicePageQueryResult;
    if (!service) throw new Error("No web development service.");
    return toWorldServicePage(service);
  }

  it.each(["ar", "en"] as const)("fills every part in %s", async (locale) => {
    const page = await read(locale, "ye");
    expect(page.page).toBe("web-development");
    expect(page.bothLanguages?.title).toEqual({
      ar: "تطوير المواقع",
      en: "Web development",
    });
    expect(page.deliverables).toHaveLength(5);
    expect(page.process).toHaveLength(6);
    expect(page.costFactors).toHaveLength(5);
    expect(page.needs).toHaveLength(4);
    expect(page.comparison?.rows).toHaveLength(5);
    expect(page.kinds.map((kind) => kind.plan)).toEqual(planNames);
  });

  // covers: AC-W14 (spec 0023.1)
  it("asks the Saudi question only on the Saudi version", async () => {
    const [yemen, saudi] = [await read("en", "ye"), await read("en", "sa")];
    const only = saudi.faq.filter(
      (item) => !yemen.faq.some((other) => other.id === item.id),
    );
    expect(yemen.faq).toHaveLength(5);
    expect(only.map((item) => item.question)).toEqual([
      "We are in Saudi Arabia. How do we work together?",
    ]);
  });
});
