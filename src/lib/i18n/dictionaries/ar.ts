import type { Dictionary } from "../dictionary";

// Latin digits until feature 5 decides digit display.
const number = new Intl.NumberFormat("ar-u-nu-latn");

export const ar = {
  marketSwitchLabel: "نسخة الموقع",
  market: { ye: "اليمن", sa: "السعودية" },
  notFound: {
    title: "الصفحة غير موجودة",
    body: "ربما نُقلت هذه الصفحة أو لم تعد موجودة.",
    home: "العودة إلى الرئيسية",
    otherLanguage: "English home",
  },
  // Label first, so the Arabic noun never has to agree with the number.
  proofLine: (n) =>
    `المشاريع: +${number.format(n.projects)} · سنوات الخبرة: ${number.format(n.years)} · العملاء: ${number.format(n.clients)}`,
} satisfies Dictionary;
