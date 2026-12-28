import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { LightName } from "./light";
import type { LensName } from "./pictures";
import type { LookName, PlaceName } from "./shot-state";

// Every word of the Video production page that belongs to a control, a heading
// or an example (spec 0023.7). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. {n} is a number the page fills.

type Two = readonly [string, string];
type Three = readonly [string, string, string];
export type Four<Item = string> = readonly [Item, Item, Item, Item];

/** What the line under the frame says after each change. */
export interface SayWords extends Record<
  "start" | "still" | "taken" | "full" | PlaceName | LightName,
  string
> {
  lens: Record<LensName, string>;
  look: Record<LookName, string>;
}

export interface StageWords {
  quote: string;
  try: string;
  hint: string;
  note: string;
  lamp: string;
  places: Record<PlaceName, string>;
  kelvin: string;
  unit: string;
  ends: Two;
  lens: string;
  lenses: Record<LensName, string>;
  mm: string;
  look: string;
  looks: Record<LookName, string>;
  plan: string;
  take: string;
  takes: string;
  empty: string;
  again: string;
  drop: string;
  say: SayWords;
}

/** One shot of the advert, as its page of the script has it. */
export interface ShotWords {
  name: string;
  /** Where and when. */
  where: string;
  /** What we see. */
  see: string;
  /** The words on the picture. */
  read: string;
}

export interface RoadWords extends Note {
  /** How to move the divider, for a page with code. */
  hint: string;
  stages: Four;
  /** The name of the divider's control. */
  drag: string;
  shot: string;
  seconds: string;
  play: string;
  stop: string;
  mute: string;
  format: string;
  formats: Three;
  shots: Four<ShotWords>;
  say: Four;
}

export interface KindsWords extends Note {
  columns: Four;
  rows: readonly Four[];
}

export interface DayWords extends Note {
  columns: Three;
  /** The time, the work and who is needed. The sky is in sections.css. */
  rows: readonly Three[];
}

export interface VideoWords extends AnswersWords {
  stage: StageWords;
  how: Three;
  road: RoadWords;
  kinds: KindsWords;
  /** The heading over the service's own video. */
  reel: string;
  day: DayWords;
}

export const videoWords: Record<Locale, VideoWords> = {
  ar: {
    stage: {
      quote: "اطلبوا عرض سعر",
      try: "أخرجوا هذه اللقطة بأنفسكم",
      hint: "حرّكوا المصباح حول الكأس",
      note: "مثال توضيحي. المشهد مرسوم بالحاسوب لهذه الصفحة، وليس من تصويرنا.",
      lamp: "مكان المصباح",
      places: {
        back: "خلف الكأس",
        corner: "خلف الكأس بزاوية",
        side: "من الجانب",
        front: "من الأمام",
      },
      kelvin: "حرارة الضوء",
      unit: "كلفن",
      ends: ["دافئ", "بارد"],
      lens: "العدسة",
      lenses: { 24: "واسعة", 50: "عادية", 100: "مقرّبة" },
      mm: "مم",
      look: "تلوين الصورة",
      looks: {
        natural: "طبيعي",
        gold: "ذهبي",
        cold: "بارد",
        mono: "أبيض وأسود",
      },
      plan: "مخطط الإضاءة",
      take: "التقاط اللقطة",
      takes: "لقطاتكم",
      empty: "تُحفظ هنا ثلاث لقطات للمقارنة بينها.",
      again: "العودة إلى اللقطة {n}",
      drop: "حذف اللقطة {n}",
      say: {
        start: "المصباح من الجانب. جرّبوا نقله إلى خلف الكأس.",
        still: "على هذا الجهاز يتغير الضوء على المخطط فقط.",
        back: "المصباح خلف الكأس. يظهر البخار ويضيء الشاي من الداخل.",
        corner:
          "المصباح خلف الكأس بزاوية. تظهر حافة الزجاج ويبقى البخار ظاهرًا.",
        side: "المصباح من الجانب. تظهر الخامات وتطول الظلال.",
        front: "المصباح من الأمام. كل شيء واضح، ويختفي البخار.",
        warm: "ضوء دافئ، يناسب المساء والمأكولات.",
        mid: "ضوء قريب من ضوء النهار.",
        cool: "ضوء بارد، يناسب المشاهد الليلية والمنتجات التقنية.",
        lens: {
          24: "عدسة 24 مم. يظهر المكان كاملًا وتبدو المدينة بعيدة.",
          50: "عدسة 50 مم. نسب قريبة مما تراه العين.",
          100: "عدسة 100 مم. تكبر المدينة خلف الكأس.",
        },
        look: {
          natural: "الألوان كما صُوّرت.",
          gold: "ألوان دافئة وظلال مائلة إلى الأخضر.",
          cold: "ألوان هادئة مائلة إلى الأزرق.",
          mono: "صورة دون ألوان، فيبرز الضوء والشكل.",
        },
        taken: "حُفظت اللقطة {n}.",
        full: "لديكم ثلاث لقطات. احذفوا واحدة لالتقاط غيرها.",
      },
    },
    how: [
      "نجرب الإضاءة والعدسة قبل يوم التصوير.",
      "نرسل إليكم إطارات مرجعية لاعتمادها.",
      "يصل الفريق إلى الموقع ومعه قائمة اللقطات.",
    ],
    road: {
      title: "من النص إلى النسخة النهائية",
      text: "إعلان قصير لمقهى غير حقيقي، من أربع لقطات.",
      hint: "حرّكوا الفاصل لتروا اللقطة نفسها في كل مرحلة.",
      stages: ["النص", "الرسم", "التصوير", "النسخة النهائية"],
      drag: "الانتقال بين المراحل",
      shot: "اللقطة",
      seconds: "ث",
      play: "تشغيل الإعلان",
      stop: "إيقاف",
      mute: "هذا المثال دون صوت.",
      format: "مقاس النشر",
      formats: ["عرضي", "طولي", "مربع"],
      shots: [
        {
          name: "المدينة",
          where: "خارجي. صنعاء القديمة. قبيل الغروب.",
          see: "تُضاء النوافذ واحدة بعد أخرى.",
          read: "انتهى يوم العمل.",
        },
        {
          name: "الإبريق",
          where: "خارجي. سطح المقهى.",
          see: "يُصب الشاي في الكأس، والضوء خلف الخيط.",
          read: "الشاي جاهز.",
        },
        {
          name: "الكأس",
          where: "لقطة قريبة.",
          see: "يصعد البخار أمام نوافذ المدينة.",
          read: "شاي عدني بالهيل.",
        },
        {
          name: "الطاولة",
          where: "من الأعلى.",
          see: "كأسان وصحن كعك، ثم يظهر اسم المقهى.",
          read: "مقهى السطح. نفتح من الرابعة عصرًا.",
        },
      ],
      say: [
        "نكتب ما يراه المشاهد وما يسمعه، وتعتمدون النص قبل الرسم.",
        "نرسم الزاوية والحركة، فتعرفون شكل الفيلم قبل التصوير.",
        "نصوّر بألوان هادئة تحفظ التفاصيل لمرحلة التلوين.",
        "نلوّن اللقطة ونضيف العنوان والترجمة ونجهز المقاسات.",
      ],
    },
    kinds: {
      title: "أنواع الأفلام والصور",
      text: "يحدد الهدف ومكان النشر نوع الفيديو ومدته.",
      columns: ["النوع", "يناسب", "المدة المعتادة", "مكان النشر"],
      rows: [
        [
          "فيلم تعريفي",
          "تقديم الشركة للعملاء والشركاء",
          "من دقيقة إلى 3 دقائق",
          "الموقع والعروض والمعارض",
        ],
        [
          "إعلان قصير",
          "إطلاق منتج أو خدمة",
          "من 15 إلى 30 ثانية",
          "إنستغرام وتيك توك ويوتيوب",
        ],
        [
          "فيديو منتج",
          "شرح الاستخدام والمزايا",
          "من 30 إلى 90 ثانية",
          "المتجر وصفحة المنتج",
        ],
        [
          "مقابلة",
          "كلام العميل أو المدير بصوته",
          "من دقيقة إلى دقيقتين",
          "الموقع ولينكدإن",
        ],
        [
          "تغطية فعالية",
          "توثيق الافتتاح أو المؤتمر",
          "من دقيقة إلى دقيقتين",
          "الموقع وحسابات التواصل",
        ],
        [
          "صور فوتوغرافية",
          "المنتجات والمكان والفريق",
          "عدد صور متفق عليه",
          "الموقع والمتجر والمطبوعات",
        ],
      ],
    },
    reel: "من أعمالنا بالفيديو",
    day: {
      title: "يوم تصوير واحد",
      text: "مثال على جدول يوم كامل. يتغير الجدول حسب الموقع وضوء النهار.",
      columns: ["الوقت", "العمل", "من نحتاجه من فريقكم"],
      rows: [
        ["5:15", "وصول الفريق وتجهيز المعدات", "مسؤول المكان"],
        ["6:00", "لقطات الشروق من الخارج", "لا أحد"],
        ["8:00", "لقطات المكان من الداخل", "مسؤول المكان"],
        ["10:00", "مقابلة المدير", "المتحدث، لمدة ساعة"],
        ["12:00", "استراحة ومراجعة ما صُوّر", "من يعتمد اللقطات"],
        ["2:00", "لقطات المنتج والموظفين", "المشاركون في التصوير"],
        ["5:00", "لقطات الغروب من الخارج", "لا أحد"],
        ["6:30", "نسخ المواد على قرصين", "مسؤول المكان"],
      ],
    },
    compare: { title: "التصوير بالجوال أو الإنتاج الاحترافي" },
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
    steps: { title: "مراحل الإنتاج" },
    work: { title: "أعمال مرتبطة" },
    faq: { title: "أسئلة العملاء عن التصوير والفيديو" },
    quote: {
      title: "اطلبوا عرض سعر للفيديو",
      text: "اكتبوا لنا هدف الفيديو ومكان نشره والموعد الذي تحتاجونه فيه. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
      whatsapp: "تواصلوا عبر واتساب",
      email: "أرسلوا بريدًا إلكترونيًا",
    },
    others: { title: "خدمات ترتبط بالتصوير" },
  },
  en: {
    stage: {
      quote: "Request a quote",
      try: "Direct this shot yourself",
      hint: "Move the lamp around the glass",
      note: "A sample. The scene is drawn by computer for this page and is not our footage.",
      lamp: "Place of the lamp",
      places: {
        back: "Behind the glass",
        corner: "Behind, at an angle",
        side: "From the side",
        front: "From the front",
      },
      kelvin: "Warmth of the light",
      unit: "kelvin",
      ends: ["Warm", "Cool"],
      lens: "Lens",
      lenses: { 24: "Wide", 50: "Normal", 100: "Long" },
      mm: "mm",
      look: "Color of the picture",
      looks: {
        natural: "Natural",
        gold: "Golden",
        cold: "Cool",
        mono: "Black and white",
      },
      plan: "Lighting plan",
      take: "Take the shot",
      takes: "Your shots",
      empty: "Three shots are kept here so you can compare them.",
      again: "Go back to shot {n}",
      drop: "Delete shot {n}",
      say: {
        start: "The lamp is at the side. Try moving it behind the glass.",
        still: "On this device the light changes on the plan only.",
        back: "The lamp is behind the glass. The steam appears and the tea lights up from inside.",
        corner:
          "The lamp is behind the glass at an angle. The rim of the glass shows and the steam stays visible.",
        side: "The lamp is at the side. Materials stand out and shadows grow long.",
        front:
          "The lamp is in front. Everything is clear, and the steam disappears.",
        warm: "Warm light, good for evenings and food.",
        mid: "Light close to daylight.",
        cool: "Cool light, good for night scenes and tech products.",
        lens: {
          24: "A 24 mm lens. The whole place shows and the city looks far away.",
          50: "A 50 mm lens. Proportions close to what the eye sees.",
          100: "A 100 mm lens. The city grows behind the glass.",
        },
        look: {
          natural: "The colors as they were shot.",
          gold: "Warm colors, with shadows that lean green.",
          cold: "Calm colors that lean blue.",
          mono: "A picture without color, so light and form stand out.",
        },
        taken: "Shot {n} is saved.",
        full: "You have three shots. Delete one to take another.",
      },
    },
    how: [
      "We test the lighting and lens before the shoot day.",
      "We send you reference frames to approve.",
      "The crew arrives on location with a list of shots.",
    ],
    road: {
      title: "From the script to the final version",
      text: "A short advert for an invented café, in four shots.",
      hint: "Move the divider to see the same shot at each stage.",
      stages: ["Script", "Drawing", "Shoot", "Final version"],
      drag: "Move between the stages",
      shot: "Shot",
      seconds: "s",
      play: "Play the advert",
      stop: "Stop",
      mute: "This sample has no sound.",
      format: "Format",
      formats: ["Wide", "Tall", "Square"],
      shots: [
        {
          name: "The city",
          where: "Exterior. Old Sana'a. Shortly before sunset.",
          see: "The windows light up one after another.",
          read: "The working day is over.",
        },
        {
          name: "The teapot",
          where: "Exterior. The café's rooftop.",
          see: "Tea is poured into the glass, with the light behind the stream.",
          read: "The tea is ready.",
        },
        {
          name: "The glass",
          where: "Close up.",
          see: "Steam rises in front of the city's windows.",
          read: "Adeni tea with cardamom.",
        },
        {
          name: "The table",
          where: "From above.",
          see: "Two glasses and a plate of cake, then the café's name appears.",
          read: "The Rooftop Café. Open from 4 pm.",
        },
      ],
      say: [
        "We write what the viewer sees and hears, and you approve the script before we draw.",
        "We draw the angle and the movement, so you know the film before the shoot.",
        "We shoot in quiet colors that keep the details for the color stage.",
        "We color the shot, add the title and subtitles, and prepare the formats.",
      ],
    },
    kinds: {
      title: "Types of films and photographs",
      text: "The goal and the place of publishing decide the type of video and its length.",
      columns: ["Type", "Good for", "Usual length", "Where it is published"],
      rows: [
        [
          "Company film",
          "Presenting the company to clients and partners",
          "1 to 3 minutes",
          "Website, presentations and exhibitions",
        ],
        [
          "Short advert",
          "Launching a product or service",
          "15 to 30 seconds",
          "Instagram, TikTok and YouTube",
        ],
        [
          "Product video",
          "Explaining use and features",
          "30 to 90 seconds",
          "The store and the product page",
        ],
        [
          "Interview",
          "A client or manager in their own voice",
          "1 to 2 minutes",
          "Website and LinkedIn",
        ],
        [
          "Event coverage",
          "Recording an opening or a conference",
          "1 to 2 minutes",
          "Website and social accounts",
        ],
        [
          "Photographs",
          "Products, places and the team",
          "An agreed number of photos",
          "Website, store and print",
        ],
      ],
    },
    reel: "Our reel",
    day: {
      title: "One shoot day",
      text: "A sample schedule for a full day. It changes with the location and the daylight.",
      columns: ["Time", "Work", "Who we need from your team"],
      rows: [
        [
          "5:15 am",
          "The crew arrives and sets up",
          "The person in charge of the place",
        ],
        ["6:00 am", "Sunrise shots outside", "No one"],
        [
          "8:00 am",
          "Shots inside the place",
          "The person in charge of the place",
        ],
        ["10:00 am", "Interview with the manager", "The speaker, for one hour"],
        [
          "12:00 pm",
          "Break and review of the footage",
          "The person who approves the shots",
        ],
        ["2:00 pm", "Shots of the product and the staff", "Those taking part"],
        ["5:00 pm", "Sunset shots outside", "No one"],
        [
          "6:30 pm",
          "Footage copied to two drives",
          "The person in charge of the place",
        ],
      ],
    },
    compare: { title: "Filming on a phone or professional production" },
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
    steps: { title: "The stages of production" },
    work: { title: "Related work" },
    faq: { title: "What clients ask about photography and video" },
    quote: {
      title: "Request a quote for your video",
      text: "Tell us the goal of the video, where it will be published and when you need it. We'll reply with our next questions or a written scope of work.",
      whatsapp: "Message us on WhatsApp",
      email: "Send us an email",
    },
    others: { title: "Services that work with video" },
  },
};
