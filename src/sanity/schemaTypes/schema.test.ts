import { readFileSync } from "node:fs";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { client } from "./documents/client";
import { siteSettings } from "./documents/site-settings";
import { teamMember } from "./documents/team-member";
import { testimonial } from "./documents/testimonial";
import { work } from "./documents/work";
import { schemaTypes } from "./index";
import { service } from "./documents/service";
import { accessibleImage } from "./objects/accessible-image";
import { ambientVideo } from "./objects/ambient-video";
import { youtubeVideo } from "./objects/youtube-video";
import { listPreview, slugField, slugify } from "./shared/fields";

// Spec 0002. Schema definitions are plain objects, so the tests read them
// directly. `rulesOf` runs a field's `validation` against a stand in for
// Sanity's rule builder: it records every call and keeps each `custom` rule,
// which the tests then call like the Studio would on publish.

interface Field {
  name: string;
  type: string;
  initialValue?: unknown;
  hidden?: unknown;
  fields?: Field[];
  of?: Field[];
  validation?: (rule: unknown) => unknown;
}

type CustomRule = (value: unknown, context?: unknown) => true | string;

interface Rules {
  calls: { method: string; args: unknown[] }[];
  customs: CustomRule[];
}

function rulesOf(field: unknown): Rules {
  const rules: Rules = { calls: [], customs: [] };
  const rule: object = new Proxy(
    {},
    {
      get:
        (_target, method: string) =>
        (...args: unknown[]) => {
          rules.calls.push({ method, args });
          if (method === "custom") rules.customs.push(args[0] as CustomRule);
          return rule;
        },
    },
  );
  (field as Field).validation?.(rule);
  return rules;
}

function called(rules: Rules, method: string, ...args: unknown[]): boolean {
  return rules.calls.some(
    (call) =>
      call.method === method &&
      args.every((arg, index) => call.args[index] === arg),
  );
}

function fieldsOf(type: unknown): Field[] {
  return (type as { fields?: Field[] }).fields ?? [];
}

function field(type: unknown, name: string): Field {
  const found = fieldsOf(type).find((candidate) => candidate.name === name);
  if (!found) throw new Error(`No field "${name}"`);
  return found;
}

function allFieldNames(fields: Field[]): string[] {
  return fields.flatMap((child) => [
    child.name,
    ...allFieldNames(child.fields ?? []),
    ...allFieldNames(child.of ?? []),
  ]);
}

const typeByName = (name: string) => {
  const found = schemaTypes.find((type) => type.name === name);
  if (!found) throw new Error(`No type "${name}"`);
  return found;
};

const block = [{ _type: "block", children: [] }];

describe("schema registry", () => {
  it("registers every type once", () => {
    const names = schemaTypes.map((type) => type.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(
      expect.arrayContaining([
        "siteSettings",
        "service",
        "sector",
        "client",
        "work",
        "testimonial",
        "teamMember",
        "faq",
      ]),
    );
  });
});

describe("listable types", () => {
  const listable = [
    "service",
    "sector",
    "work",
    "testimonial",
    "teamMember",
    "faq",
  ];

  // covers: AC-3
  it.each(listable)(
    "%s starts on market All, hidden, with a drag order field",
    (name) => {
      const type = typeByName(name);
      expect(field(type, "market").initialValue).toBe("all");
      expect(called(rulesOf(field(type, "market")), "required")).toBe(true);
      expect(field(type, "visible").initialValue).toBe(false);
      expect(field(type, "orderRank").type).toBe("string");
    },
  );

  // covers: AC-3
  it.each(["service", "work", "testimonial"])(
    "%s starts off the home page",
    (name) => {
      expect(field(typeByName(name), "showOnHome").initialValue).toBe(false);
    },
  );

  it("client has no market, visible or order fields, since it never lists on its own", () => {
    const names = fieldsOf(client).map((child) => child.name);
    expect(names).not.toContain("market");
    expect(names).not.toContain("visible");
    expect(names).not.toContain("orderRank");
  });
});

describe("honesty guards", () => {
  // covers: AC-17
  it("no field anywhere stores a price, cost or fee", () => {
    const names = schemaTypes.flatMap((type) => allFieldNames(fieldsOf(type)));
    // `costFactors` holds words, what the cost depends on (spec 0023).
    expect(names.filter((name) => /price|cost|fee/i.test(name))).toEqual([
      "costFactors",
    ]);
    const factors = field(service, "costFactors");
    expect(factors.of?.map((item) => item.type)).toEqual(["localeString"]);
  });

  // covers: AC-7
  it("only site settings holds the shared numbers", () => {
    const owners = schemaTypes
      .filter((type) => allFieldNames(fieldsOf(type)).includes("stats"))
      .map((type) => type.name);
    expect(owners).toEqual(["siteSettings"]);
  });

  // covers: AC-7
  it("every shared number is a required whole number of zero or more", () => {
    const stats = field(siteSettings, "stats");
    expect(stats.fields?.map((child) => child.name)).toEqual([
      "projects",
      "yearsExperience",
      "clients",
      "markets",
      "teamSize",
    ]);
    for (const stat of stats.fields ?? []) {
      const rules = rulesOf(stat);
      expect(called(rules, "required")).toBe(true);
      expect(called(rules, "integer")).toBe(true);
      expect(called(rules, "min", 0)).toBe(true);
    }
  });

  // covers: AC-15, AC-16
  it("client logo is off until approved and has no alt field of its own", () => {
    expect(field(client, "logoApproved").initialValue).toBe(false);
    const logo = field(client, "logo");
    expect(logo.type).toBe("image");
    expect(logo.fields ?? []).toEqual([]);
  });
});

describe("slug", () => {
  const [slugRule] = rulesOf(slugField()).customs;

  // covers: AC-10
  it("is required", () => {
    expect(called(rulesOf(slugField()), "required")).toBe(true);
  });

  // covers: AC-10
  it("accepts lowercase Latin letters, digits and single hyphens", () => {
    expect(slugRule?.({ current: "web-development-2" })).toBe(true);
  });

  // covers: AC-10
  it.each([
    "Web-development",
    "web--development",
    "-web",
    "web-",
    "تطوير",
    "web development",
  ])("refuses %s", (current) => {
    expect(slugRule?.({ current })).toMatch(/lowercase Latin letters/);
  });

  it("leaves an empty slug to the required rule", () => {
    expect(slugRule?.(undefined)).toBe(true);
  });

  // covers: AC-10
  it("is generated from the English title", () => {
    const options = (slugField() as { options?: { source?: string } }).options;
    expect(options?.source).toBe("title.en");
  });
});

describe("slugify", () => {
  // covers: AC-10
  it("builds a valid slug from an English title", () => {
    expect(slugify("Web Development & Hosting!")).toBe(
      "web-development-hosting",
    );
  });

  it("collapses runs of other characters into one hyphen and trims the ends", () => {
    expect(slugify("  --Video   Production--  ")).toBe("video-production");
  });

  it("drops Arabic letters, which a slug never holds", () => {
    expect(slugify("تطوير المواقع")).toBe("");
  });

  it("stops at 96 characters", () => {
    expect(slugify("a".repeat(200))).toHaveLength(96);
  });
});

describe("listPreview", () => {
  const prepare = listPreview().prepare;

  it("shows the Arabic title with English, market and a hidden marker", () => {
    expect(
      prepare({ ar: "خدمة", en: "Service", market: "sa", visible: false }),
    ).toEqual({ title: "خدمة", subtitle: "Service · sa · hidden" });
  });

  it("falls back to English, then Untitled, and drops the marker when visible", () => {
    expect(prepare({ en: "Service", visible: true })).toEqual({
      title: "Service",
      subtitle: "Service",
    });
    expect(prepare({}).title).toBe("Untitled");
  });

  it("reads a different title field when asked", () => {
    expect(listPreview("name").select.ar).toBe("name.ar");
  });
});

describe("work", () => {
  // covers: AC-12
  it("needs at least one service, and no service twice", () => {
    const rules = rulesOf(field(work, "services"));
    expect(called(rules, "required")).toBe(true);
    expect(called(rules, "min", 1)).toBe(true);
    expect(called(rules, "unique")).toBe(true);
  });

  // covers: AC-13
  it("needs between one and six result metrics", () => {
    const rules = rulesOf(field(work, "metrics"));
    expect(called(rules, "required")).toBe(true);
    expect(called(rules, "min", 1)).toBe(true);
    expect(called(rules, "max", 6)).toBe(true);
  });

  // covers: AC-13
  it.each(["challenge", "approach", "result"])(
    "%s is required in both languages",
    (name) => {
      const [rule] = rulesOf(field(work, name)).customs;
      expect(rule?.({ ar: block, en: block })).toBe(true);
      expect(rule?.({ ar: block })).toBe("English is required.");
    },
  );

  // covers: AC-16
  it("needs a cover image", () => {
    const [rule] = rulesOf(field(work, "coverImage")).customs;
    expect(rule?.({ image: {} })).toBe("Image is required.");
  });

  it("stores no tech or media side of its own", () => {
    expect(fieldsOf(work).map((child) => child.name)).not.toContain("side");
  });

  describe("year", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-06-01T00:00:00Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("is a required whole number from 2018", () => {
      const rules = rulesOf(field(work, "year"));
      expect(called(rules, "required")).toBe(true);
      expect(called(rules, "integer")).toBe(true);
      expect(called(rules, "min", 2018)).toBe(true);
    });

    it("allows up to next year, read when validation runs", () => {
      const [rule] = rulesOf(field(work, "year")).customs;
      expect(rule?.(2027)).toBe(true);
      expect(rule?.(2028)).toBe("Use a year from 2018 to 2027.");
    });
  });
});

describe("service", () => {
  // covers: AC-17 (spec 0008)
  it("may have no cover image, and warns when one is too narrow", () => {
    const rules = rulesOf(field(service, "coverImage"));
    const image = (width: number) => ({
      image: { asset: { _ref: `image-a-${width}x1350-jpg` } },
    });
    expect(called(rules, "warning")).toBe(true);
    expect(rules.customs).toHaveLength(1);
    const [rule] = rules.customs;
    expect(rule?.(undefined)).toBe(true);
    expect(rule?.({ image: {} })).toBe(true);
    expect(rule?.(image(2400))).toBe(true);
    expect(rule?.(image(1200))).toMatch(/1200 pixels wide/);
  });
});

// Spec 0023, AC-2, and 0023.9, AC-I2. `document` is what the Studio passes to
// every rule.
describe("the fields of a service page", () => {
  const shared = { side: "built" };
  const web = { side: "built", page: "web-development" };
  const moved = { side: "seen", page: "web-development" };
  const both = { ar: "نص", en: "Text" };
  const times = <T>(count: number, item: T) =>
    Array.from({ length: count }, () => item);

  const hidden = (name: string, document: object, value?: unknown) =>
    (field(service, name).hidden as (context: object) => boolean)({
      document,
      value,
    });
  const errors = (target: Field, value: unknown, context: object) =>
    rulesOf(target)
      .customs.map((rule) => rule(value, context))
      .filter((result) => result !== true);
  const problems = (name: string, value: unknown, document: object) =>
    errors(field(service, name), value, { document });

  it("shows the steps, cost, needs and comparison for every service", () => {
    for (const name of ["steps", "costFactors", "needs", "comparison"]) {
      expect(field(service, name).hidden, name).toBeUndefined();
    }
    expect(hidden("kinds", shared)).toBe(true);
    expect(hidden("kinds", web)).toBe(false);
    expect(hidden("kinds", { side: "built", page: "other" })).toBe(true);
  });

  it("puts away the body, the cover and the spec sheet, and never asks for them", () => {
    for (const name of ["body", "coverImage", "specs"]) {
      expect(hidden(name, shared), name).toBe(false);
      expect(hidden(name, web), name).toBe(true);
    }
    for (const name of ["body", "coverImage", "specs"]) {
      expect(problems(name, undefined, shared), name).toEqual([]);
      expect(problems(name, undefined, web), name).toEqual([]);
    }
    // One language alone is a gap, but only where the editor can see it.
    const half = { ar: block };
    expect(problems("body", half, shared)).toHaveLength(1);
    expect(problems("body", half, web)).toEqual([]);
  });

  it("offers the page choice only on a side that has pages", () => {
    expect(hidden("page", { side: "built" })).toBe(false);
    expect(hidden("page", { side: "seen" })).toBe(false);
    expect(hidden("page", {})).toBe(true);
  });

  it("says what to do when the side changed, and keeps the page in view", () => {
    expect(problems("page", "web-development", web)).toEqual([]);
    expect(problems("page", undefined, moved)).toEqual([]);
    expect(hidden("page", moved, "web-development")).toBe(false);
    expect(problems("page", "web-development", moved)).toEqual([
      "The Web development page is for a Built service. Choose the empty line to use the shared page, or change the side back.",
    ]);
  });

  // Sanity checks hidden fields too, so an unseen error would block publishing.
  it("never blocks publishing with an error on a hidden field", () => {
    const half = { ar: "نص" };
    const targets = (name: string) => {
      const [item] = field(service, name).of ?? [];
      return item?.fields ?? [item!];
    };
    for (const target of targets("specs")) {
      expect(errors(target, half, { document: shared })).toEqual([
        "English is required.",
      ]);
      expect(errors(target, half, { document: web })).toEqual([]);
    }
    for (const name of ["steps", "costFactors", "needs"]) {
      for (const target of targets(name)) {
        for (const document of [shared, web]) {
          expect(errors(target, half, { document }), name).toEqual([
            "English is required.",
          ]);
        }
      }
    }
    expect(problems("kinds", times(1, {}), web)).toHaveLength(1);
    expect(problems("kinds", times(1, {}), shared)).toEqual([]);
  });

  it("keeps each list within its limit", () => {
    for (const name of ["steps", "costFactors", "needs"]) {
      for (const document of [shared, web]) {
        expect(problems(name, times(8, {}), document)).toEqual([]);
        expect(problems(name, times(9, {}), document)).toEqual([
          "Use at most 8.",
        ]);
      }
    }
    const [factor] = field(service, "costFactors").of ?? [];
    const long = { ar: "نص", en: "a".repeat(101) };
    expect(errors(factor!, long, { document: web })).toEqual([
      "English is longer than 100 characters.",
    ]);
  });

  describe("comparison", () => {
    const comparison = field(service, "comparison");
    const check = (name: string, parent: Record<string, unknown>) =>
      errors(field(comparison, name), parent[name], {
        document: shared,
        parent,
      });

    it("may be left empty", () => {
      for (const name of ["intro", "other", "ours", "rows"]) {
        expect(check(name, {}), name).toEqual([]);
      }
    });

    it("needs 3 to 8 rows once a column has a name", () => {
      const named = { other: both, ours: both };
      const message = "Add 3 to 8 rows, or empty the whole comparison.";
      expect(check("rows", named)).toEqual([message]);
      expect(check("rows", { ...named, rows: times(2, {}) })).toEqual([
        message,
      ]);
      expect(check("rows", { ...named, rows: times(3, {}) })).toEqual([]);
      expect(check("rows", { ...named, rows: times(9, {}) })).toEqual([
        message,
      ]);
    });

    it("needs both column names once it has rows", () => {
      const rows = times(3, {});
      expect(check("other", { rows })).toEqual([
        "Arabic and English is required.",
      ]);
      expect(check("ours", { rows, ours: both })).toEqual([]);
    });
  });

  it("takes 2 to 6 kinds of site, each arrangement once, with five parts", () => {
    const kinds = (...plans: string[]) => plans.map((plan) => ({ plan }));
    expect(problems("kinds", undefined, web)).toEqual([]);
    expect(problems("kinds", kinds("company"), web)).toEqual([
      "Add 2 to 6 kinds, or leave the list empty.",
    ]);
    expect(problems("kinds", kinds("company", "event"), web)).toEqual([]);
    expect(problems("kinds", kinds("event", "event"), web)).toEqual([
      "Use each arrangement once.",
    ]);
    const [kind] = field(service, "kinds").of ?? [];
    const parts = field(kind, "parts");
    expect(errors(parts, times(5, both), { document: web })).toEqual([]);
    expect(errors(parts, times(4, both), { document: web })).toEqual([
      "Add exactly 5 parts.",
    ]);
  });

  // The local content follows the same rules as an editor.
  it("accepts the showcase content of web development and the shared page", () => {
    const documents = readFileSync("seed/showcase.ndjson", "utf8")
      .split("\n")
      .filter((row) => row.trim() !== "")
      .map((row) => JSON.parse(row) as Record<string, unknown>)
      .filter(
        ({ _type, page }) =>
          _type === "service" && (!page || page === "web-development"),
      );
    // Web development, and the eight on the shared page (spec 0023.9, AC-I3).
    expect(documents).toHaveLength(9);
    for (const document of documents) accept(document);
  });

  const accept = (document: Record<string, unknown>) => {
    const own = [
      ...["title", "summary", "deliverables", "steps", "costFactors"],
      ...["needs", "comparison"],
      ...(document.page ? ["page"] : []),
      ...(document.page === "web-development" ? ["kinds"] : []),
    ];
    const walk = (
      target: Field,
      value: unknown,
      parent: unknown,
    ): unknown[] => [
      ...errors(target, value, { document, parent }),
      ...(target.fields ?? []).flatMap((child) =>
        walk(child, (value as Record<string, unknown>)?.[child.name], value),
      ),
      ...(target.of ?? []).flatMap((item) =>
        (Array.isArray(value) ? value : []).flatMap((entry) =>
          walk(item, entry, value),
        ),
      ),
    ];
    for (const name of own) {
      const where = `${String(document._id)} ${name}`;
      expect(document[name], where).toBeDefined();
      expect(
        walk(field(service, name), document[name], document),
        where,
      ).toEqual([]);
    }
  };
});

describe("testimonial", () => {
  // covers: AC-14
  it("cannot be published without a client", () => {
    expect(called(rulesOf(field(testimonial, "client")), "required")).toBe(
      true,
    );
  });

  // covers: AC-14
  it("cannot be published without its original language, Arabic or English", () => {
    const original = field(testimonial, "originalLanguage") as Field & {
      options?: { list?: { value: string }[] };
    };
    expect(called(rulesOf(original), "required")).toBe(true);
    expect(original.options?.list?.map((item) => item.value)).toEqual([
      "ar",
      "en",
    ]);
  });
});

describe("accessibleImage alt text", () => {
  const alt = field(accessibleImage, "alt");
  const [altRule] = rulesOf(alt).customs;
  const uploaded = { image: { asset: { _ref: "image-abc" } } };

  // covers: AC-16
  it("is required in both languages once an image is uploaded", () => {
    expect(altRule?.(undefined, { parent: uploaded })).toBe(
      "Arabic and English is required.",
    );
    expect(altRule?.({ ar: "صورة", en: "Photo" }, { parent: uploaded })).toBe(
      true,
    );
  });

  // covers: AC-16
  it("is not needed, and is hidden, when the image is decorative", () => {
    const parent = { ...uploaded, decorative: true };
    expect(altRule?.(undefined, { parent })).toBe(true);
    const hidden = alt.hidden as (context: { parent?: unknown }) => boolean;
    expect(hidden({ parent })).toBe(true);
    expect(hidden({ parent: uploaded })).toBe(false);
  });

  it("is not needed while no image is uploaded", () => {
    expect(altRule?.(undefined, { parent: {} })).toBe(true);
  });

  it("starts as not decorative", () => {
    expect(field(accessibleImage, "decorative").initialValue).toBe(false);
  });
});

describe("team member photo", () => {
  const [photoRule] = rulesOf(field(teamMember, "photo")).customs;

  // covers: AC-16
  it("can never be decorative", () => {
    expect(
      photoRule?.({
        image: { asset: { _ref: "image-abc" } },
        decorative: true,
      }),
    ).toBe("A team photo cannot be decorative.");
  });

  it("must hold an uploaded image", () => {
    expect(photoRule?.({ decorative: false })).toBe("Image is required.");
    expect(photoRule?.({ image: { asset: { _ref: "image-abc" } } })).toBe(true);
  });
});

describe("youtubeVideo url", () => {
  const [urlRule] = rulesOf(field(youtubeVideo, "url")).customs;

  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com/embed/dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
  ])("accepts %s", (url) => {
    expect(urlRule?.(url)).toBe(true);
  });

  it.each([
    "http://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://vimeo.com/123456",
    "https://www.youtube.com/watch?v=",
  ])("refuses %s", (url) => {
    expect(urlRule?.(url)).toMatch(/youtube\.com\/watch/);
  });
});

// Spec 0007.

describe("youtubeVideo url, shared reader", () => {
  const [urlRule] = rulesOf(field(youtubeVideo, "url")).customs;

  // covers: AC-6, AC-7
  it.each([
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42",
    "https://www.youtube.com/watch?list=PL1&v=dQw4w9WgXcQ",
  ])("accepts %s", (url) => {
    expect(urlRule?.(url)).toBe(true);
  });

  // covers: AC-6, AC-7
  it.each([
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
    "https://www.youtube.com/playlist?list=PL1234567890",
    "https://youtu.be/short",
  ])("refuses %s, naming the accepted forms", (url) => {
    expect(urlRule?.(url)).toMatch(/youtu\.be/);
  });
});

describe("youtubeVideo poster and duration", () => {
  // covers: AC-6
  it("has an optional poster that warns below 1600 pixels", () => {
    const poster = field(youtubeVideo, "poster");
    expect(poster.type).toBe("accessibleImage");
    const rules = rulesOf(poster);
    expect(called(rules, "required")).toBe(false);
    expect(called(rules, "warning")).toBe(true);
  });

  // covers: AC-6
  it("takes an optional m:ss or h:mm:ss duration", () => {
    const [rule] = rulesOf(field(youtubeVideo, "duration")).customs;
    for (const value of [undefined, "", "2:45", "1:02:45"]) {
      expect(rule?.(value)).toBe(true);
    }
    for (const value of ["1:5:45", "2:60", "245"]) {
      expect(rule?.(value)).toMatch(/m:ss/);
    }
  });
});

describe("1600 pixel width warning", () => {
  const narrow = { image: { asset: { _ref: "image-abc-1200x675-png" } } };
  const wide = { image: { asset: { _ref: "image-abc-2400x1350-jpg" } } };

  // covers: AC-5
  it.each([
    ["service.coverImage", field(service, "coverImage")],
    ["work.coverImage", field(work, "coverImage")],
    ["work.gallery image", field(work, "gallery").of?.[0]],
    ["youtubeVideo.poster", field(youtubeVideo, "poster")],
    ["ambientVideo.poster", field(ambientVideo, "poster")],
  ])("is a warning on %s", (_name, target) => {
    const rules = rulesOf(target);
    expect(called(rules, "warning")).toBe(true);
    const results = rules.customs.map((rule) => rule(narrow));
    expect(
      results.some(
        (result) => typeof result === "string" && /1600/.test(result),
      ),
    ).toBe(true);
    expect(rules.customs.every((rule) => rule(wide) === true)).toBe(true);
  });
});

describe("ambientVideo", () => {
  // covers: AC-14
  it("needs an MP4 clip and a poster; the WebM copy is optional", () => {
    expect(field(ambientVideo, "mp4").type).toBe("file");
    expect(called(rulesOf(field(ambientVideo, "mp4")), "required")).toBe(true);
    expect(called(rulesOf(field(ambientVideo, "webm")), "required")).toBe(
      false,
    );
    const [posterRule] = rulesOf(field(ambientVideo, "poster")).customs;
    expect(posterRule?.({ decorative: true })).toBe("Image is required.");
  });

  // covers: AC-14
  it("accepts only its own video type in the file picker", () => {
    const options = (target: Field) =>
      (target as Field & { options?: { accept?: string } }).options?.accept;
    expect(options(field(ambientVideo, "mp4"))).toBe("video/mp4");
    expect(options(field(ambientVideo, "webm"))).toBe("video/webm");
  });

  // covers: AC-14
  it("gives the compression preset in the MP4 description", () => {
    const description = (
      field(ambientVideo, "mp4") as Field & {
        description?: string;
      }
    ).description;
    expect(description).toMatch(/720p/);
    expect(description).toMatch(/CRF 28/);
    expect(description).toMatch(/\+faststart/);
  });
});

describe("site settings media", () => {
  // covers: AC-17
  it("holds an optional hero clip and showreel", () => {
    expect(field(siteSettings, "heroClip").type).toBe("ambientVideo");
    expect(field(siteSettings, "showreel").type).toBe("youtubeVideo");
    expect(called(rulesOf(field(siteSettings, "heroClip")), "required")).toBe(
      false,
    );
    expect(called(rulesOf(field(siteSettings, "showreel")), "required")).toBe(
      false,
    );
  });
});
