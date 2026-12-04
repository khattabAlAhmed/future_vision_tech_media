import { describe, expect, it } from "vitest";

import { readTheme, themeHeadScript } from "./theme";

describe("readTheme", () => {
  it("is dark with no cookie, an unknown value, or a lookalike name", () => {
    expect(readTheme("")).toBe("dark");
    expect(readTheme("fv_theme=blue")).toBe("dark");
    expect(readTheme("x_fv_theme=light")).toBe("dark");
    expect(readTheme("fv_theme=lightish")).toBe("dark");
  });

  it("reads light and dark anywhere in the cookie string", () => {
    expect(readTheme("fv_theme=light")).toBe("light");
    expect(readTheme("a=1; fv_theme=light; b=2")).toBe("light");
    expect(readTheme("fv_motion=full;fv_theme=dark")).toBe("dark");
  });
});

describe("themeHeadScript", () => {
  const run = (cookie: string) => {
    const attrs = new Map<string, string>();
    const meta = {
      content: "#0E1F21",
      setAttribute: (_: string, v: string) => {
        meta.content = v;
      },
    };
    const document = {
      cookie,
      documentElement: {
        setAttribute: (k: string, v: string) => attrs.set(k, v),
      },
      querySelector: () => meta,
    };
    new Function("document", themeHeadScript)(document);
    return { theme: attrs.get("data-theme"), color: meta.content };
  };

  it("sets light and the light chrome color only when light is saved", () => {
    expect(run("fv_theme=light")).toEqual({ theme: "light", color: "#F5F3EF" });
    expect(run("fv_theme=dark")).toEqual({
      theme: undefined,
      color: "#0E1F21",
    });
    expect(run("")).toEqual({ theme: undefined, color: "#0E1F21" });
  });

  it("stays small", () => {
    expect(themeHeadScript.length).toBeLessThan(600);
  });
});
