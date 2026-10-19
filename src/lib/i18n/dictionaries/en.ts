import type { Dictionary } from "../dictionary";
import { formatNumber } from "../format";

const number = (value: number) => formatNumber("en", value);

export const en = {
  marketSwitchLabel: "Site version",
  market: { ye: "Yemen", sa: "Saudi Arabia" },
  notFound: {
    title: "Page not found",
    body: "This page may have moved or no longer exists.",
    home: "Back to home",
    otherLanguage: "الرئيسية بالعربية",
  },
  proofLine: (n) =>
    `${number(n.projects)}+ projects · ${number(n.years)} years · ${number(n.clients)} clients`,
  ui: {
    skipToContent: "Skip to content",
    close: "Close",
    opensInNewTab: "(opens in a new tab)",
    required: "required",
    menu: "Menu",
    stats: {
      projects: "Projects",
      years: "Years of experience",
      clients: "Clients",
    },
    motion: {
      label: "Motion",
      auto: "Auto",
      light: "Light",
      full: "Full",
      autoNow: (levelName) => `Auto, ${levelName} now`,
      levelFull: "full",
      levelLight: "light",
      levelStill: "still",
      fullNote:
        "Motion will play, even though your device asks for reduced motion.",
      cursorView: "View",
      cursorPlay: "Play",
    },
  },
} satisfies Dictionary;
