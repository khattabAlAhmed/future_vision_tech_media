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
    expect(names.filter((name) => /price|cost|fee/i.test(name))).toEqual([]);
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
  it("needs a cover image", () => {
    const [rule] = rulesOf(field(service, "coverImage")).customs;
    expect(rule?.({ image: {} })).toBe("Image is required.");
    expect(
      rule?.({ image: { asset: { _ref: "image-a-2400x1350-jpg" } } }),
    ).toBe(true);
  });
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
