import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords } from "../shared/words";

// The shared service page's own words (spec 0023.9): the controls and the
// headings over what the dashboard fills. No word here names a service.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. The page fills what stands in
// braces.

export interface StageWords {
  quote: string;
  /** The heading over the track and the steps. */
  steps: string;
  hint: string;
  /** The name of the track, for a screen reader. */
  slider: string;
  now: string;
  play: string;
  stop: string;
}

/** What stands on the sheet, and in the message. */
export interface PaperWords {
  title: string;
  service: string;
  ready: string;
  blank: string;
}

export interface RequestWords {
  title: string;
  text: string;
  cost: string;
  needs: string;
  /** Over the boxes to tick. */
  tick: string;
  note: string;
  whatsapp: string;
  email: string;
  paper: PaperWords;
}

export interface DetailsWords {
  overview: string;
  specs: string;
}

export interface MediaWords {
  reel: string;
  stills: string;
}

export interface SharedWords extends Omit<
  AnswersWords,
  "compare" | "steps" | "others"
> {
  stage: StageWords;
  request: RequestWords;
  details: DetailsWords;
  media: MediaWords;
  /** Joins the two names of the comparison into its heading. */
  or: string;
}

const words: Record<Locale, SharedWords> = {
  ar: {
    stage: {
      quote: "اطلبوا عرض سعر",
      steps: "مراحل العمل",
      hint: "اسحبوا المقبض، أو اختاروا مرحلة",
      slider: "مرحلة العمل",
      now: "المرحلة {n} من {m}: {title}",
      play: "تشغيل المراحل",
      stop: "إيقاف",
    },
    receive: { title: "ما تستلمونه" },
    or: "أو",
    details: { overview: "نظرة عامة", specs: "المواصفات" },
    media: { reel: "من أعمالنا بالفيديو", stills: "لقطات" },
    work: { title: "أعمال مرتبطة" },
    faq: { title: "أسئلة العملاء" },
    request: {
      title: "اطلبوا عرض سعر",
      text: "اكتبوا ما تعرفونه عن النقاط التالية. يمكنكم ترك أي نقطة فارغة، وسنسألكم عنها لاحقًا.",
      cost: "ما يحدد التكلفة",
      needs: "ما نحتاجه منكم",
      tick: "اختاروا الجاهز لديكم الآن.",
      note: "لا يصلنا شيء حتى تضغطوا الإرسال.",
      whatsapp: "إرسال عبر واتساب",
      email: "إرسال بالبريد الإلكتروني",
      paper: {
        title: "طلب عرض سعر",
        service: "الخدمة",
        ready: "الجاهز لدينا",
        blank: "تظهر إجاباتكم هنا أثناء الكتابة.",
      },
    },
    cost: {
      cost: {
        title: "ما يحدد التكلفة",
        text: "نرسل عرض السعر بعد أن نعرف هذه النقاط:",
      },
      needs: {
        title: "ما نحتاجه منكم",
        text: "وجود هذه الأشياء من البداية يختصر وقت المشروع:",
      },
    },
    quote: {
      title: "اطلبوا عرض سعر",
      text: "اكتبوا لنا ما تحتاجونه. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
      whatsapp: "تواصلوا عبر واتساب",
      email: "أرسلوا بريدًا إلكترونيًا",
    },
  },
  en: {
    stage: {
      quote: "Request a quote",
      steps: "Work stages",
      hint: "Drag the handle, or choose a stage",
      slider: "Stage of the work",
      now: "Stage {n} of {m}: {title}",
      play: "Play the stages",
      stop: "Stop",
    },
    receive: { title: "What you receive" },
    or: "or",
    details: { overview: "Overview", specs: "Spec sheet" },
    media: { reel: "Our reel", stills: "Stills" },
    work: { title: "Related work" },
    faq: { title: "Client questions" },
    request: {
      title: "Request a quote",
      text: "Write what you know about these points. You can leave any of them empty, and we will ask you about them later.",
      cost: "What affects the cost",
      needs: "What we need from you",
      tick: "Choose what you have ready now.",
      note: "Nothing reaches us until you press send.",
      whatsapp: "Send by WhatsApp",
      email: "Send by email",
      paper: {
        title: "Quote request",
        service: "Service",
        ready: "We have ready",
        blank: "Your answers appear here as you write.",
      },
    },
    cost: {
      cost: {
        title: "What affects the cost",
        text: "We send a quote once we know these points:",
      },
      needs: {
        title: "What we need from you",
        text: "Having these from the start shortens the project:",
      },
    },
    quote: {
      title: "Request a quote",
      text: "Tell us what you need. We'll reply with our next questions or a written scope of work.",
      whatsapp: "Message us on WhatsApp",
      email: "Send us an email",
    },
  },
};

export const wordsFor = (locale: Locale): SharedWords => words[locale];
