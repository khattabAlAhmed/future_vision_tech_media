import { describe, expect, it } from "vitest";

import type { NavItem } from "./items";
import {
  available,
  compactBrand,
  ctaTarget,
  doorItem,
  groupBySide,
  navFor,
  splitHeadline,
} from "./nav";

// Spec 0009. The shell's pure helpers, on fixture nav items (the real list
// stays empty until later pages ship).

const about: NavItem = {
  id: "about",
  label: "about",
  page: "about/page.tsx",
  path: "/about",
  placement: "both",
  group: "company",
};
const privacy: NavItem = {
  id: "privacy",
  label: "privacy",
  page: "privacy/page.tsx",
  path: "/privacy",
  placement: "footer",
  group: "legal",
};
const gulf: NavItem = {
  id: "gulf",
  label: "gulf",
  page: "gulf/page.tsx",
  path: "/gulf",
  markets: ["sa"],
  placement: "header",
  group: "company",
};
const builtDoor: NavItem = {
  id: "built",
  label: "built",
  page: "built/page.tsx",
  path: "/built",
  placement: "header",
  group: "door",
  side: "built",
};
const contact: NavItem = {
  id: "contact",
  label: "contact",
  page: "contact/page.tsx",
  path: "/contact",
  placement: "both",
  group: "company",
};
const items = [about, privacy, gulf, builtDoor];

describe("navFor", () => {
  // covers: AC-2, AC-13
  it("picks by placement and group, with both counting for either", () => {
    expect(navFor("footer", "company", "ye", items)).toEqual([about]);
    expect(navFor("footer", "legal", "ye", items)).toEqual([privacy]);
    expect(navFor("header", "company", "ye", items)).toEqual([about]);
  });

  // covers: AC-2
  it("leaves out items for the other market", () => {
    expect(navFor("header", "company", "sa", items)).toEqual([about, gulf]);
  });

  // covers: spec 0018, AC-2
  it("keeps a header item to its header markets, but not in the footer", () => {
    const both: NavItem = {
      ...gulf,
      markets: undefined,
      placement: "both",
      headerMarkets: ["sa"],
    };
    expect(navFor("header", "company", "sa", [both])).toEqual([both]);
    expect(navFor("header", "company", "ye", [both])).toEqual([]);
    expect(navFor("footer", "company", "ye", [both])).toEqual([both]);
  });

  it("holds only items whose content is present, with the real list", () => {
    const ids = (present: Parameters<typeof available>[0]) =>
      navFor("footer", "company", "ye", available(present)).map(
        (item) => item.id,
      );
    expect(ids({})).toEqual(["contact"]);
    expect(ids({ work: true })).toEqual(["work", "contact"]);
    expect(ids({ gulf: true })).toEqual(["contact", "gulf"]);
  });
});

describe("doorItem", () => {
  // covers: AC-5
  it("finds the door's overview page item, if any", () => {
    expect(doorItem("built", "ye", items)).toBe(builtDoor);
    expect(doorItem("seen", "ye", items)).toBeUndefined();
    expect(doorItem("built", "ye")?.path).toBe("/built");
    expect(doorItem("seen", "sa")?.path).toBe("/seen");
  });
});

describe("groupBySide", () => {
  // covers: AC-3, AC-6, AC-16
  it("splits by side, keeping the order", () => {
    const doors = groupBySide([
      { slug: "a", side: "built", title: "A" },
      { slug: "b", side: "seen", title: "B" },
      { slug: "c", side: "built", title: "C" },
    ] as const);
    expect(doors.built.map((item) => item.slug)).toEqual(["a", "c"]);
    expect(doors.seen.map((item) => item.slug)).toEqual(["b"]);
  });

  // covers: AC-6
  it("drops an item with no slug, side or title, so no link is empty", () => {
    const doors = groupBySide([
      { slug: null, side: "built", title: "A" },
      { slug: "b", side: null, title: "B" },
      { slug: "c", side: "seen", title: " " },
    ]);
    expect(doors).toEqual({ built: [], seen: [] });
  });
});

describe("ctaTarget", () => {
  const base = { edition: "sa", market: "sa", message: "Hi" } as const;

  // covers: AC-7
  it("goes to WhatsApp with the message while there is no contact page", () => {
    expect(ctaTarget({ ...base, items, whatsapp: "+966500000001" })).toEqual({
      kind: "whatsapp",
      href: "https://wa.me/966500000001?text=Hi",
    });
  });

  // covers: AC-7
  it("goes to the contact page once it is in the list", () => {
    expect(
      ctaTarget({ ...base, items: [contact], whatsapp: "+966500000001" }),
    ).toEqual({ kind: "page", href: "/sa/contact" });
  });

  // covers: AC-7
  it("is null with neither", () => {
    expect(ctaTarget({ ...base, items, whatsapp: null })).toBeNull();
    expect(ctaTarget({ ...base, items, whatsapp: " " })).toBeNull();
  });
});

describe("splitHeadline", () => {
  // covers: AC-13
  it("splits at the first ellipsis, keeping it on the first part", () => {
    expect(splitHeadline("نصنع ما يُبنى… وما يُرى")).toEqual([
      "نصنع ما يُبنى…",
      "وما يُرى",
    ]);
    expect(splitHeadline("Built to work... Made to be seen.")).toEqual([
      "Built to work...",
      "Made to be seen.",
    ]);
  });

  // covers: AC-13
  it("splits at the first sentence end when there is no ellipsis", () => {
    expect(splitHeadline("Built to work. Made to be seen.")).toEqual([
      "Built to work.",
      "Made to be seen.",
    ]);
  });

  // covers: AC-13
  it("returns the whole line with no break, or nothing after it", () => {
    expect(splitHeadline("Built to work and made to be seen.")).toEqual([
      "Built to work and made to be seen.",
    ]);
    expect(splitHeadline("Wait…")).toEqual(["Wait…"]);
  });
});

describe("compactBrand", () => {
  // covers: AC-14
  it("keeps the part before the bar", () => {
    expect(compactBrand("فيوتشر فيجن | تقنية وإعلام")).toBe("فيوتشر فيجن");
    expect(compactBrand("Future Vision | Tech & Media")).toBe("Future Vision");
    expect(compactBrand("Future Vision")).toBe("Future Vision");
  });
});

describe("available", () => {
  // covers: spec 0013, AC-5
  it("drops an item whose required content is missing", () => {
    const work: NavItem = {
      id: "work",
      label: "work",
      page: "work/page.tsx",
      path: "/work",
      placement: "both",
      group: "company",
      requires: "work",
    };
    expect(available({}, [about, work])).toEqual([about]);
    expect(available({ work: false }, [about, work])).toEqual([about]);
    expect(available({ work: true }, [about, work])).toEqual([about, work]);
  });
});
