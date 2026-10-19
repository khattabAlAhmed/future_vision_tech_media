import type { Dictionary } from "../dictionary";
import { formatNumber, isolateLtr } from "../format";

// Digits are Latin in both languages (spec 0004, AC-6).
const number = (value: number) => formatNumber("ar", value);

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
  // `+12` sits in an LTR isolate so the sign stays before the digits.
  proofLine: (n) =>
    `المشاريع: ${isolateLtr(`+${number(n.projects)}`)} · سنوات الخبرة: ${number(n.years)} · العملاء: ${number(n.clients)}`,
  ui: {
    skipToContent: "انتقل إلى المحتوى",
    close: "إغلاق",
    opensInNewTab: "(يفتح في تبويب جديد)",
    required: "مطلوب",
    menu: "القائمة",
    stats: {
      projects: "المشاريع",
      years: "سنوات الخبرة",
      clients: "العملاء",
    },
    motion: {
      label: "الحركة",
      auto: "تلقائي",
      light: "خفيفة",
      full: "كاملة",
      autoNow: (levelName) => `تلقائي، ${levelName} الآن`,
      levelFull: "كاملة",
      levelLight: "خفيفة",
      levelStill: "ثابتة",
      fullNote: "ستعمل الحركة رغم أن جهازك يطلب تقليلها.",
      cursorView: "عرض",
      cursorPlay: "تشغيل",
    },
  },
} satisfies Dictionary;
