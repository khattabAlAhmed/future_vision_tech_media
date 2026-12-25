import { localeNames, type Locale } from "@/lib/i18n/editions";

import type { StageLayer } from "./pose";
import type { SampleSize, SampleTheme } from "./sample-parts";
import type { Technology } from "./technologies";

// Every word of the Web development page that belongs to a control, a heading
// or an example (spec 0023.1). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings. The
// sample roastery has its own words, in `sample.ts`.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that.

/** A name and one line about it. */
export interface Note {
  title: string;
  text: string;
}

/** The picture's three grounds, in the order of `Ground` in page-state.ts. */
export type GroundNames = readonly [string, string, string];

export interface StageWords {
  /** The handle's name, and the line over it while the page is whole. */
  pull: string;
  /** The button over the handle that puts the page together. */
  back: string;
  /** What the handle says of itself to a screen reader, at each end. */
  states: { whole: string; apart: string };
  /** The name of the group of four layer buttons. */
  all: string;
  hint: string;
  layers: Record<StageLayer, Note>;
  /** The quote button: on the page, and as the text in the dashboard layer. */
  quote: string;
  /** The dashboard layer: the panel's name, its state, and its four fields. */
  panel: string;
  live: string;
  fields: { headline: string; intro: string; button: string; picture: string };
  grounds: GroundNames;
  /** The design layer: the page's typefaces, and a few letters of them. */
  faces: { headline: string; text: string };
  letters: string;
  /** The search data layer. `alt` is also the picture's real description. */
  search: { result: string; picture: string; alt: string; data: string };
}

export interface EditorWords {
  title: string;
  text: string;
  /** The two fields, by the language of the headline typed in them. */
  headline: Record<Locale, string>;
  ground: string;
  grounds: GroundNames;
  publish: string;
  /** The status line: a change waits, it was published, nothing waits. */
  draft: string;
  done: string;
  clean: string;
}

export type LoadRow = "page" | "style" | "font" | "code" | "image";

export interface SpeedWords {
  title: string;
  text: string;
  firstText: string;
  largest: string;
  files: string;
  seconds: string;
  kilobytes: string;
  goodLimit: string;
  /** In place of a number the browser does not give. */
  missing: string;
  /** Said when the numbers are those of another page, opened first. */
  firstPage: string;
  rows: Record<LoadRow, string>;
  reasons: readonly [Note, Note, Note];
}

export interface BenchWords {
  handle: string;
  /** Says that the roastery is invented. Also the sample's own description. */
  note: string;
  sizes: Note & { options: Record<SampleSize, string> };
  themes: Note & { options: Record<SampleTheme, string> };
  languages: Note & { options: Record<Locale, string> };
  /** `unit` follows the number of seconds, read in the visitor's browser. */
  speed: Note & { unit: string };
}

export interface AssistantWords {
  title: string;
  text: string;
  asks: string;
  says: string;
  source: string;
  pick: string;
  /** The switch: its question, and the two ways a site can be written. */
  written: string;
  readable: string;
  inPictures: string;
  note: string;
  does: { title: string; list: readonly [Note, Note, Note, Note] };
}

export interface PlateWords {
  title: string;
  text: string;
  /** In the order the plate shows them (`technologies`). */
  uses: Record<Technology, string>;
}

export interface WhyWords {
  title: string;
  text: string;
  bench: BenchWords;
  assistant: AssistantWords;
  plate: PlateWords;
}

export interface KindsWords {
  title: string;
  /** By how many kinds the dashboard holds, 2 to 6: the sentence counts them. */
  textFor: Readonly<Record<number, string>>;
}

export interface CompareWords {
  title: string;
}

export interface ReceiveWords {
  title: string;
}

export interface CostWords {
  cost: Note;
  needs: Note;
}

export interface StepsWords {
  title: string;
}

export interface WorkWords {
  title: string;
}

export interface FaqWords {
  title: string;
}

export interface QuoteWords {
  title: string;
  text: string;
  whatsapp: string;
  email: string;
}

export interface OthersWords {
  title: string;
}

export interface WebWords {
  stage: StageWords;
  editor: EditorWords;
  speed: SpeedWords;
  why: WhyWords;
  kinds: KindsWords;
  compare: CompareWords;
  receive: ReceiveWords;
  cost: CostWords;
  steps: StepsWords;
  work: WorkWords;
  faq: FaqWords;
  quote: QuoteWords;
  others: OthersWords;
}

const grounds = {
  ar: ["تيل", "حبر", "كهرماني"],
  en: ["Teal", "Ink", "Amber"],
} as const satisfies Record<Locale, GroundNames>;

const kindsText = {
  ar: (sites: string) =>
    `القطع التسع نفسها تكوّن ${sites}. اختاروا النوع الأقرب إلى عملكم. القطعة الكهرمانية هي الخطوة التي يقصدها الزائر.`,
  en: (sites: string) =>
    `The same nine blocks make ${sites} different sites. Pick the one closest to your work. The amber block is the step your visitor came for.`,
};

// \u00a0 keeps the company's name on one line.
const ar: WebWords = {
  stage: {
    pull: "اسحبوا المقبض لتفكيك هذه الصفحة",
    back: "تركيب الصفحة",
    states: { whole: "الصفحة مركّبة", apart: "الصفحة مفكّكة" },
    all: "كل الطبقات",
    hint: "اختاروا طبقة لرؤيتها عن قرب.",
    layers: {
      content: {
        title: "المحتوى",
        text: "كل كلمة في هذه الصفحة نص حقيقي. تقرؤه محركات البحث وقارئات الشاشة، ويمكن نسخه وترجمته.",
      },
      design: {
        title: "التصميم",
        text: "الخطوط والألوان والصور والمسافات. نصمم النسخة العربية من اليمين والنسخة الإنجليزية من اليسار، كلًّا على حدة.",
      },
      dashboard: {
        title: "لوحة التحكم",
        text: "لكل جزء في الصفحة خانة يعدّلها فريقكم. غيّروا العنوان هنا وسيتغير في كل الطبقات.",
      },
      search: {
        title: "بيانات البحث",
        text: "وصف منظم تقرؤه Google وأدوات الذكاء الاصطناعي: اسم الخدمة، ومن يقدمها، وأين.",
      },
    },
    quote: "اطلبوا عرض سعر",
    panel: "صفحة الخدمة",
    live: "منشور",
    fields: {
      headline: "العنوان الرئيسي",
      intro: "النص التعريفي",
      button: "نص الزر",
      picture: "الصورة ولون خلفيتها",
    },
    grounds: grounds.ar,
    faces: { headline: "Alexandria 700", text: "IBM Plex Sans Arabic 400" },
    letters: "أب Aa",
    search: {
      result: "كما تظهر في نتائج البحث",
      picture: "وصف الصورة",
      alt: "مجسم شعار فيوتشر فيجن بالمينا والنحاس",
      data: "ما تقرؤه الآلات",
    },
  },
  editor: {
    title: "فريقكم يعدّل الموقع من لوحة تحكم واحدة",
    text: "جرّبوا بأنفسكم. اكتبوا عنوانًا جديدًا في اللغتين ثم اضغطوا نشر. سيتغير العنوان في الصفحتين هنا، وفي أعلى هذه الصفحة أيضًا.",
    headline: { ar: "العنوان بالعربية", en: "العنوان بالإنجليزية" },
    ground: "لون خلفية الصورة",
    grounds: grounds.ar,
    publish: "نشر",
    draft: "لديكم تعديل لم يُنشر",
    done: "نُشر التعديل في اللغتين",
    clean: "الصفحتان محدّثتان",
  },
  speed: {
    title: "سرعة هذه الصفحة على جهازكم",
    text: "قاس متصفحكم هذه الأرقام عند فتح الصفحة. تبقى على جهازكم ولا تُرسل إلى أحد.",
    firstText: "ظهور أول نص",
    largest: "ظهور أكبر عنصر",
    files: "حجم الملفات",
    seconds: "ثانية",
    kilobytes: "كيلوبايت",
    goodLimit: "حد Google الجيد: 2.5 ثانية",
    missing: "لم يقدّم متصفحكم هذا الرقم",
    firstPage:
      "وصلتم إلى هنا من صفحة أخرى في الموقع، لذلك تخص هذه الأرقام أول صفحة فتحتموها.",
    rows: {
      page: "الصفحة",
      style: "التنسيق",
      font: "الخطوط",
      code: "البرمجة",
      image: "الصور",
    },
    reasons: [
      {
        title: "النص يصل أولًا",
        text: "الكلمات مكتوبة في الصفحة نفسها، فتظهر قبل اكتمال الصور والحركة.",
      },
      {
        title: "نسخة أخف للاتصال الضعيف",
        text: "يكتشف الموقع الأجهزة الضعيفة ويقدّم لها صورًا ثابتة مكان الأبعاد الثلاثية.",
      },
      {
        title: "صور على قدر الشاشة",
        text: "يحمّل الجوال صورة صغيرة، وتحمّل الشاشة الكبيرة صورة أكبر.",
      },
    ],
  },
  why: {
    title: "لماذا تختارون فيوتشر\u00a0فيجن لموقعكم؟",
    text: "هذا موقع تجريبي لمحمصة بُن. غيّروا مقاسه ومظهره ولغته، وشاهدوا ما يحصل عليه عملاؤكم.",
    bench: {
      handle: "اسحبوا الحافة لتغيير مقاس الشاشة",
      note: "محمصة سهيل اسم مبتكر لهذا المثال.",
      sizes: {
        title: "يناسب كل الشاشات",
        text: "نعيد ترتيب الصفحة لكل مقاس، من الجوال إلى شاشة المكتب.",
        options: { phone: "جوال", tablet: "جهاز لوحي", computer: "حاسوب" },
      },
      themes: {
        title: "أكثر من مظهر",
        text: "مظهر نهاري، ومظهر ليلي، ومظهر لموسم مثل رمضان يشغّله فريقكم من لوحة التحكم.",
        options: { day: "نهاري", night: "ليلي", ramadan: "رمضان" },
      },
      languages: {
        title: "العربية والإنجليزية",
        text: "لكل لغة اتجاهها وخطوطها، ويبقى الزائر في الصفحة نفسها عند التبديل.",
        options: localeNames,
      },
      speed: {
        title: "يفتح بسرعة",
        text: "نجهّز الصفحات مسبقًا ونصغّر الصور قبل إرسالها إلى الزائر.",
        unit: "ثانية حتى ظهور أول نص في هذه الصفحة على جهازكم",
      },
    },
    assistant: {
      title: "نجهّز موقعكم ليقترحه الذكاء الاصطناعي",
      text: "يسأل كثير من الناس ChatGPT وGemini عن منتج أو شركة قبل أن يفتحوا أي موقع. نكتب صفحاتكم وننظم بياناتها حتى تفهمها هذه الأدوات وتستطيع ذكركم في إجاباتها.",
      asks: "يسأل العميل",
      says: "يجيب المساعد",
      source: "المصدر",
      pick: "اختاروا سؤالًا",
      written: "كيف كُتب الموقع؟",
      readable: "نصوص تُقرأ",
      inPictures: "نصوص داخل صور",
      note: "مثال توضيحي. يختار كل مساعد مصادره بنفسه، ولا تستطيع أي شركة ضمان الظهور في إجاباته.",
      does: {
        title: "ما نفعله في كل موقع",
        list: [
          {
            title: "إجابة مباشرة في أول الصفحة",
            text: "اسم النشاط وما يقدمه ومدينته في أول سطرين.",
          },
          {
            title: "نص حقيقي",
            text: "تقرؤه الأدوات من الصفحة مباشرة، قبل تشغيل أي برمجة.",
          },
          {
            title: "بيانات منظمة",
            text: "الخدمات والمواعيد والمدن بصيغة يفهمها Google وأدوات الذكاء الاصطناعي.",
          },
          {
            title: "معلومة واحدة في كل مكان",
            text: "يُكتب الموعد أو الرقم مرة واحدة، فيظهر متطابقًا في كل الصفحات.",
          },
        ],
      },
    },
    plate: {
      title: "التقنيات التي نبني بها",
      text: "هذا الموقع نفسه مبني بها.",
      uses: {
        "Next.js": "صفحات مجهزة مسبقًا، فتفتح بسرعة.",
        React: "أجزاء تتفاعل مع الزائر دون إعادة تحميل الصفحة.",
        TypeScript: "برمجة تكشف كثيرًا من الأخطاء قبل النشر.",
        Sanity: "لوحة تحكم يعمل عليها فريقكم في الوقت نفسه.",
        PostgreSQL: "بيانات عملائكم في قاعدة مستقلة عن محتوى الموقع.",
        WebGL: "مشاهد ثلاثية الأبعاد، ونسخة أخف للأجهزة الضعيفة.",
        "WCAG 2.2 AA":
          "معيار نراعيه ليستخدم الموقع من يعتمد على قارئ الشاشة أو لوحة المفاتيح.",
      },
    },
  },
  kinds: {
    title: "نوع الموقع يحدد ترتيب أجزائه",
    textFor: {
      2: kindsText.ar("موقعين مختلفين"),
      3: kindsText.ar("ثلاثة مواقع مختلفة"),
      4: kindsText.ar("أربعة مواقع مختلفة"),
      5: kindsText.ar("خمسة مواقع مختلفة"),
      6: kindsText.ar("ستة مواقع مختلفة"),
    },
  },
  compare: { title: "القالب الجاهز والموقع المخصص" },
  receive: { title: "ما يستلمه فريقكم" },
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
  steps: { title: "مراحل العمل على موقعكم" },
  work: { title: "أعمال مرتبطة" },
  faq: { title: "أسئلة العملاء عن المواقع" },
  quote: {
    title: "اطلبوا عرض سعر لموقعكم",
    text: "اكتبوا لنا نوع الموقع وعدد الصفحات المتوقع واللغات. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
    whatsapp: "تواصلوا عبر واتساب",
    email: "أرسلوا بريدًا إلكترونيًا",
  },
  others: { title: "خدمات ترتبط بالمواقع" },
};

const en: WebWords = {
  stage: {
    pull: "Pull the handle to take this page apart",
    back: "Put the page together",
    states: { whole: "The page is together", apart: "The page is apart" },
    all: "All layers",
    hint: "Pick a layer to see it up close.",
    layers: {
      content: {
        title: "Content",
        text: "Every word on this page is real text. Search engines and screen readers can read it, and visitors can copy and translate it.",
      },
      design: {
        title: "Design",
        text: "Type, color, pictures and spacing. We design the Arabic version from the right and the English version from the left, each on its own.",
      },
      dashboard: {
        title: "Dashboard",
        text: "Each part of the page has a field your team can edit. Change the headline here and it changes in every layer.",
      },
      search: {
        title: "Search data",
        text: "A structured description that Google and AI tools read: the service, who provides it, and where.",
      },
    },
    quote: "Request a quote",
    panel: "Service page",
    live: "Published",
    fields: {
      headline: "Main headline",
      intro: "Introduction",
      button: "Button text",
      picture: "Picture and its background",
    },
    grounds: grounds.en,
    faces: { headline: "Alexandria 700", text: "IBM Plex Sans 400" },
    letters: "أب Aa",
    search: {
      result: "As it appears in search results",
      picture: "Picture description",
      alt: "A model of the Future Vision logo in enamel and brass",
      data: "What machines read",
    },
  },
  editor: {
    title: "Your team edits the site from one dashboard",
    text: "Try it. Type a new headline in both languages and press Publish. It changes on the two pages here, and at the top of this page too.",
    headline: { ar: "Headline in Arabic", en: "Headline in English" },
    ground: "Picture background",
    grounds: grounds.en,
    publish: "Publish",
    draft: "You have an unpublished change",
    done: "Published in both languages",
    clean: "Both pages are up to date",
  },
  speed: {
    title: "How fast this page loaded on your device",
    text: "Your browser measured these numbers when the page opened. They stay on your device and are not sent to anyone.",
    firstText: "First text shown",
    largest: "Largest element shown",
    files: "Size of the files",
    seconds: "seconds",
    kilobytes: "KB",
    goodLimit: "Google's good limit: 2.5 seconds",
    missing: "Your browser did not give this number",
    firstPage:
      "You came here from another page on this site, so these numbers belong to the first page you opened.",
    rows: {
      page: "Page",
      style: "Styles",
      font: "Fonts",
      code: "Code",
      image: "Pictures",
    },
    reasons: [
      {
        title: "Text arrives first",
        text: "The words are written in the page itself, so they show before the pictures and motion are ready.",
      },
      {
        title: "A lighter version for weak connections",
        text: "The site detects weaker devices and gives them still pictures in place of 3D.",
      },
      {
        title: "Pictures sized for the screen",
        text: "A phone loads a small picture and a large screen loads a bigger one.",
      },
    ],
  },
  why: {
    title: "Why choose Future\u00a0Vision?",
    text: "This is a sample site for a coffee roastery. Change its size, theme and language to see what your customers would get.",
    bench: {
      handle: "Drag the edge to change the screen size",
      note: "Suhail Roastery is a name we made up for this example.",
      sizes: {
        title: "Fits every screen",
        text: "We rearrange the page for each size, from a phone to a desktop screen.",
        options: { phone: "Phone", tablet: "Tablet", computer: "Computer" },
      },
      themes: {
        title: "More than one theme",
        text: "A day theme, a night theme, and one for a season such as Ramadan that your team turns on from the dashboard.",
        options: { day: "Day", night: "Night", ramadan: "Ramadan" },
      },
      languages: {
        title: "Arabic and English",
        text: "Each language has its own direction and typefaces, and switching keeps the visitor on the same page.",
        options: localeNames,
      },
      speed: {
        title: "Opens quickly",
        text: "We prepare the pages in advance and shrink the pictures before they are sent.",
        unit: "seconds until the first text on this page showed on your device",
      },
    },
    assistant: {
      title: "We prepare your website for AI to recommend",
      text: "Many people ask ChatGPT and Gemini about a product or a company before they open any website. We write your pages and organize their data so these tools understand them and can name you in their answers.",
      asks: "The customer asks",
      says: "The assistant answers",
      source: "Source",
      pick: "Choose a question",
      written: "How was the site written?",
      readable: "Text it can read",
      inPictures: "Text inside pictures",
      note: "An example. Each assistant chooses its own sources, and no company can guarantee a place in its answers.",
      does: {
        title: "What we do on every site",
        list: [
          {
            title: "A direct answer at the top",
            text: "The name of the business, what it offers and its city in the first two lines.",
          },
          {
            title: "Real text",
            text: "Tools read it straight from the page, before any code runs.",
          },
          {
            title: "Structured data",
            text: "Services, opening hours and cities in a form Google and AI tools understand.",
          },
          {
            title: "One fact, everywhere the same",
            text: "An opening time or a number is written once and matches on every page.",
          },
        ],
      },
    },
    plate: {
      title: "The technology we build with",
      text: "This site is built with it too.",
      uses: {
        "Next.js": "Pages prepared in advance, so they open quickly.",
        React: "Parts that respond to the visitor without reloading the page.",
        TypeScript:
          "Code that reveals many mistakes before anything is published.",
        Sanity: "A dashboard your whole team can work in at the same time.",
        PostgreSQL:
          "Your customers' data in a database separate from the site's content.",
        WebGL: "3D scenes, with a lighter version for weaker devices.",
        "WCAG 2.2 AA":
          "The standard we follow so people who use a screen reader or a keyboard can use the site.",
      },
    },
  },
  kinds: {
    title: "The type of site decides how its parts are arranged",
    textFor: {
      2: kindsText.en("two"),
      3: kindsText.en("three"),
      4: kindsText.en("four"),
      5: kindsText.en("five"),
      6: kindsText.en("six"),
    },
  },
  compare: { title: "A ready template and a custom site" },
  receive: { title: "What your team receives" },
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
  steps: { title: "The stages of your website" },
  work: { title: "Related work" },
  faq: { title: "What clients ask about websites" },
  quote: {
    title: "Request a quote for your website",
    text: "Tell us the type of site, the number of pages you expect and the languages. We'll reply with our next questions or a written scope of work.",
    whatsapp: "Message us on WhatsApp",
    email: "Send us an email",
  },
  others: { title: "Services that work with your website" },
};

export const webWords: Readonly<Record<Locale, WebWords>> = { ar, en };
