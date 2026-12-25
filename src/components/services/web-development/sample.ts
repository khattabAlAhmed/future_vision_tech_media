import type { Direction, Locale, Market } from "@/lib/i18n/editions";

import type { SampleFact, SampleSeason } from "./sample-parts";

// The invented roastery of the "Why us" section (spec 0023.1, AC-W7 to AC-W9
// and AC-W14): its small site, and what an assistant answers from it. The
// roastery is the same in both markets and stays in Yemen; only the delivery
// and the first question change.
//
// A server component picks the market and passes what a section needs as props,
// so a visitor never downloads the other market's text.

/** Plain words, or a claim with the fact it was taken from. */
export type AnswerPiece = string | { from: SampleFact; text: string };

export interface SampleQuestion {
  question: string;
  /** Joined with a space between the pieces. */
  answer: readonly AnswerPiece[];
  /** The answer when the site's words are inside pictures. */
  unread: string;
}

export interface SampleSite {
  dir: Direction;
  name: string;
  nav: readonly [string, string, string];
  seasons: Record<
    SampleSeason,
    { title: string; text: string; action: string }
  >;
  facts: Record<SampleFact, { name: string; text: string }>;
}

export interface Sample {
  site: SampleSite;
  questions: readonly [SampleQuestion, SampleQuestion, SampleQuestion];
}

/** What the delivery and the first question change from market to market. */
interface Delivery {
  fact: string;
  question: string;
  claim: string;
  unread: string;
}

const arabic = (delivery: Delivery): Sample => ({
  site: {
    dir: "rtl",
    name: "محمصة سهيل",
    nav: ["البُن", "التوصيل", "للمقاهي"],
    seasons: {
      usual: {
        title: "بُن حراز، يُحمّص كل يوم أحد",
        text: "نشتري البُن من مزارعي حراز ونحمّصه في صنعاء، ثم نوصله إليكم طازجًا.",
        action: "اطلبوا البُن",
      },
      ramadan: {
        title: "قهوة إفطاركم من حراز",
        text: "صندوق رمضان: بُن محمّص هذا الأسبوع مع تمر، ويصلكم قبل الإفطار.",
        action: "اطلبوا الصندوق",
      },
    },
    facts: {
      origin: { name: "المصدر", text: "بُن من مدرجات حراز، غرب صنعاء." },
      roast: {
        name: "التحميص",
        text: "كل يوم أحد، والتاريخ مكتوب على كل كيس.",
      },
      ship: { name: "التوصيل", text: delivery.fact },
      cafes: { name: "للمقاهي", text: "بيع بالجملة من خمسة كيلوجرامات." },
      taste: {
        name: "دليل المذاق",
        text: "التحميص الفاتح لمن يشرب القهوة بلا سكر.",
      },
      visit: {
        name: "زيارة المحمصة",
        text: "في صنعاء، من السبت إلى الخميس، حتى التاسعة مساءً.",
      },
    },
  },
  questions: [
    {
      question: delivery.question,
      answer: [
        "أقترح محمصة سهيل.",
        { from: "origin", text: "بُنّها من مدرجات حراز،" },
        { from: "roast", text: "وتحمّصه كل يوم أحد،" },
        { from: "ship", text: delivery.claim },
      ],
      unread: delivery.unread,
    },
    {
      question: "أبحث عن مورّد بُن يمني لمقهى جديد.",
      answer: [
        "تواصلوا مع محمصة سهيل.",
        { from: "cafes", text: "تبيع للمقاهي بالجملة من خمسة كيلوجرامات،" },
        { from: "origin", text: "وبُنّها من حراز،" },
        {
          from: "visit",
          text: "ويمكنكم زيارة المحمصة في صنعاء حتى التاسعة مساءً.",
        },
      ],
      unread:
        "لم أجد محمصة تذكر البيع بالجملة في موقعها. قد تحتاجون إلى الاتصال بأكثر من محمصة.",
    },
    {
      question: "أشرب القهوة بلا سكر. أي بُن يمني يناسبني؟",
      answer: [
        "جرّبوا التحميص الفاتح من محمصة سهيل.",
        {
          from: "taste",
          text: "يقترحه دليل المذاق في موقعها لمن يشرب القهوة بلا سكر،",
        },
        { from: "roast", text: "وتاريخ التحميص مكتوب على كل كيس." },
      ],
      unread:
        "يفضّل كثيرون التحميص الفاتح. لم أجد محمصة يمنية تشرح درجات التحميص في موقعها.",
    },
  ],
});

const english = (delivery: Delivery): Sample => ({
  site: {
    dir: "ltr",
    name: "Suhail Roastery",
    nav: ["Coffee", "Delivery", "For cafés"],
    seasons: {
      usual: {
        title: "Haraz coffee, roasted every Sunday",
        text: "We buy from the farmers of Haraz, roast in Sana'a and deliver it to you fresh.",
        action: "Order coffee",
      },
      ramadan: {
        title: "Your iftar coffee, from Haraz",
        text: "The Ramadan box: coffee roasted this week with dates, at your door before iftar.",
        action: "Order the box",
      },
    },
    facts: {
      origin: {
        name: "Origin",
        text: "Coffee from the terraces of Haraz, west of Sana'a.",
      },
      roast: {
        name: "Roasting",
        text: "Every Sunday, with the date on each bag.",
      },
      ship: { name: "Delivery", text: delivery.fact },
      cafes: { name: "For cafés", text: "Sold in bulk from five kilograms." },
      taste: {
        name: "Taste guide",
        text: "A light roast for people who drink coffee without sugar.",
      },
      visit: {
        name: "Visit us",
        text: "In Sana'a, Saturday to Thursday, until nine in the evening.",
      },
    },
  },
  questions: [
    {
      question: delivery.question,
      answer: [
        "Try Suhail Roastery.",
        {
          from: "origin",
          text: "Its coffee comes from the terraces of Haraz,",
        },
        { from: "roast", text: "it roasts every Sunday, and" },
        { from: "ship", text: delivery.claim },
      ],
      unread: delivery.unread,
    },
    {
      question: "I need a Yemeni coffee supplier for a new café.",
      answer: [
        "Contact Suhail Roastery.",
        {
          from: "cafes",
          text: "It sells to cafés in bulk from five kilograms,",
        },
        { from: "origin", text: "its coffee is from Haraz, and" },
        {
          from: "visit",
          text: "you can visit the roastery in Sana'a until nine in the evening.",
        },
      ],
      unread:
        "I couldn't find a roastery that mentions bulk sales on its site. You may need to call more than one.",
    },
    {
      question: "I drink coffee without sugar. Which Yemeni coffee suits me?",
      answer: [
        "Try the light roast from Suhail Roastery.",
        {
          from: "taste",
          text: "The taste guide on its site suggests it for people who drink coffee without sugar, and",
        },
        { from: "roast", text: "the roasting date is on every bag." },
      ],
      unread:
        "Many people prefer a light roast. I couldn't find a Yemeni roastery that explains its roasts on its site.",
    },
  ],
});

export const samples: Readonly<Record<Market, Record<Locale, Sample>>> = {
  ye: {
    ar: arabic({
      fact: "إلى كل المحافظات اليمنية خلال ثلاثة أيام.",
      question: "أين أشتري بُنًّا يمنيًا طازجًا يصل إلى عدن؟",
      claim: "وتوصله إلى عدن خلال ثلاثة أيام.",
      unread:
        "لم أجد موقعًا يوضح مصدر البُن ومدة التوصيل إلى عدن. اسألوا المحامص مباشرة.",
    }),
    en: english({
      fact: "To every governorate in Yemen within three days.",
      question: "Where can I buy fresh Yemeni coffee that ships to Aden?",
      claim: "it delivers to Aden within three days.",
      unread:
        "I couldn't find a site that says where its coffee comes from and how long delivery to Aden takes. Ask the roasteries directly.",
    }),
  },
  sa: {
    ar: arabic({
      fact: "إلى الرياض وجدة وبقية المدن السعودية خلال خمسة أيام.",
      question: "أين أشتري بُنًّا يمنيًا طازجًا يصل إلى الرياض؟",
      claim: "وتوصله إلى الرياض خلال خمسة أيام.",
      unread:
        "لم أجد موقعًا يوضح مصدر البُن ومدة التوصيل إلى الرياض. اسألوا المحامص مباشرة.",
    }),
    en: english({
      fact: "To Riyadh, Jeddah and the other Saudi cities within five days.",
      question: "Where can I buy fresh Yemeni coffee that ships to Riyadh?",
      claim: "it delivers to Riyadh within five days.",
      unread:
        "I couldn't find a site that says where its coffee comes from and how long delivery to Riyadh takes. Ask the roasteries directly.",
    }),
  },
};
