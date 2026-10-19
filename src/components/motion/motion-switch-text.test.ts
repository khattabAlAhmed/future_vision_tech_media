import { describe, expect, it } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import { motionSwitchText } from "./motion-switch-text";

describe("motionSwitchText", () => {
  // covers: AC-3 (labels in the page language, "Auto, X now" for each level)
  it("builds the English switch text", () => {
    expect(motionSwitchText(en.ui.motion)).toEqual({
      label: "Motion",
      auto: "Auto",
      light: "Light",
      full: "Full",
      autoNow: {
        full: "Auto, full now",
        light: "Auto, light now",
        still: "Auto, still now",
      },
      fullNote:
        "Motion will play, even though your device asks for reduced motion.",
    });
  });

  it("builds the Arabic switch text", () => {
    expect(motionSwitchText(ar.ui.motion)).toEqual({
      label: "الحركة",
      auto: "تلقائي",
      light: "خفيفة",
      full: "كاملة",
      autoNow: {
        full: "تلقائي، كاملة الآن",
        light: "تلقائي، خفيفة الآن",
        still: "تلقائي، ثابتة الآن",
      },
      fullNote: "ستعمل الحركة رغم أن جهازك يطلب تقليلها.",
    });
  });

  // covers: AC-3 (the text is plain strings, so a server page can pass it down)
  it("returns only strings, so it survives the server to client boundary", () => {
    const text = motionSwitchText(en.ui.motion);

    expect(JSON.parse(JSON.stringify(text))).toEqual(text);
  });
});
