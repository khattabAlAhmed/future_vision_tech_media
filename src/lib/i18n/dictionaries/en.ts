import type { Dictionary } from "../dictionary";

const number = new Intl.NumberFormat("en");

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
    `${number.format(n.projects)}+ projects · ${number.format(n.years)} years · ${number.format(n.clients)} clients`,
} satisfies Dictionary;
