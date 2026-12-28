import { editions, type Edition, type Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { BoxName } from "./pictures";
import type {
  Format,
  Goal,
  Kind,
  Length,
  Measure,
  Place,
  PrintName,
  Tone,
} from "./plan";

// Every word of the Social media page that belongs to a control, a heading or
// an example (spec 0023.8). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. The page fills what stands in
// braces.

type Three = readonly [string, string, string];

/** What a post and its window are called. */
export interface PlanWords {
  shop: string;
  kinds: Record<Kind, string>;
  formats: Record<Format, string>;
  day: string;
  /** The names of a window, with a post and without. */
  window: string;
  dark: string;
  time: string;
  am: string;
  pm: string;
}

export interface StageWords {
  quote: string;
  try: string;
  hint: string;
  note: string;
  goal: string;
  goals: Record<Goal, string>;
  kind: string;
  close: string;
  before: string;
  after: string;
  earlier: string;
  later: string;
  /** What the team does on a day without a post. */
  rest: Three;
  say: Record<Goal | "start" | "kind" | "moved" | "swapped" | "fixed", string>;
}

export interface PostWords {
  title: string;
  hint: string;
  tone: string;
  tones: Record<Tone, string>;
  length: string;
  lengths: Record<Length, string>;
  picture: string;
  pictures: Record<PrintName, string>;
  place: string;
  places: Record<Place, string>;
  text: Record<Tone, Record<Length, string>>;
  notes: Record<Place, string>;
  wait: string;
  approve: string;
  done: string;
  when: string;
  undo: string;
  again: string;
}

export interface MessageWords {
  text: string;
  /** Null for a message that gets none. */
  answer: string | null;
  why: string;
}

export interface MailWords extends Note {
  hint: string;
  boxes: Record<BoxName, string>;
  answer: string;
  why: string;
  /** In the order of `messageBoxes` in plan.ts. */
  messages: readonly MessageWords[];
}

/** What a measure showed: its best post, its lowest, and what changes next. */
export type Finding = "best" | "lowest" | "change";

export interface ReportWords extends Note {
  measure: string;
  measures: Record<Measure, string>;
  about: Record<Measure, string>;
  labels: Record<Finding, string>;
  /** {n} is the day of the post, which the visitor may have moved. */
  facts: Record<Measure, Record<Finding, string>>;
  next: string;
  back: string;
  nextSay: string;
  levels: Three;
  row: string;
}

export interface SocialWords extends AnswersWords {
  plan: PlanWords;
  stage: StageWords;
  /** The sentence of each post, in the order of `firstMonths` in plan.ts. */
  months: Record<Goal, readonly string[]>;
  how: Three;
  post: PostWords;
  mail: MailWords;
  report: ReportWords;
}

/** The local tone of the post in the Kingdom (AC-H14). English has one. */
const saudiTone: Record<Length, string> = {
  full: "حلوى اللوز بالهيل صارت عندنا في المحل. نسويها كل صباح، وتوصلكم وهي دافية. حياكم الله.",
  short: "حلوى اللوز بالهيل صارت عندنا في المحل. حياكم الله.",
};

const words: Record<Locale, SocialWords> = {
  ar: {
    stage: {
      quote: "اطلبوا عرض سعر",
      try: "اختاروا هدف الشهر وافتحوا النوافذ",
      hint: "كل نافذة يوم، وكل نافذة مضيئة منشور",
      note: "مثال توضيحي مرسوم بالحاسوب. «لوزة» محل حلويات غير حقيقي، ومنشوراته مكتوبة لهذه الصفحة.",
      goal: "هدف الشهر",
      goals: { launch: "إطلاق منتج", ramadan: "رمضان", nation: "اليوم الوطني" },
      kind: "نوع المنشور",
      close: "إغلاق النافذة",
      before: "المنشور السابق",
      after: "المنشور التالي",
      earlier: "تقديم يومًا",
      later: "تأخير يومًا",
      rest: [
        "لا منشور في هذا اليوم. نرد على التعليقات والرسائل.",
        "لا منشور في هذا اليوم. نصوّر منشورات الأسبوع التالي.",
        "لا منشور في هذا اليوم. نراجع أداء المنشورات السابقة.",
      ],
      say: {
        start: "15 منشورًا في 30 يومًا. افتحوا نافذة مضيئة لقراءة منشورها.",
        launch:
          "قبل الإطلاق نعرّف بالمنتج، وفي اليوم 12 نعلنه، ثم نجيب عن أسئلة العملاء.",
        ramadan: "معظم المواعيد بعد الإفطار، ويبدأ حجز علب العيد في اليوم 21.",
        nation:
          "نبدأ الحجز قبل المناسبة بستة أيام، وننشر التهنئة صباح اليوم 23.",
        kind: "{kind}: {n} من 15 منشورًا.",
        moved: "انتقل المنشور من اليوم {a} إلى اليوم {b}.",
        swapped: "تبادل المنشوران اليومين {a} و{b}.",
        fixed: "هذا المنشور مرتبط بموعده، فلا يمكن نقله.",
      },
    },
    plan: {
      shop: "لوزة",
      kinds: {
        product: "المنتج",
        making: "من داخل العمل",
        useful: "معلومة مفيدة",
        event: "موعد مهم",
      },
      formats: {
        image: "صورة",
        video: "فيديو قصير",
        set: "عدة صور",
        story: "قصة",
      },
      day: "اليوم {n}",
      window: "اليوم {n}، {kind}",
      dark: "اليوم {n}، بلا منشور",
      time: "موعد النشر",
      am: "صباحًا",
      pm: "مساءً",
    },
    months: {
      launch: [
        "وصل لوز الموسم، ونختار الحبات واحدة واحدة.",
        "تُحفظ الحلويات في وعاء زجاجي محكم بعيدًا عن الشمس.",
        "نجرّب وصفة جديدة بالهيل.",
        "صينية اليوم جاهزة من الساعة الرابعة عصرًا.",
        "اكتبوا لنا عدد الضيوف، ونقترح عليكم حجم العلبة.",
        "عجينة رقيقة وبين طبقاتها لوز مطحون.",
        "غدًا نعلن الصنف الجديد.",
        "حلوى اللوز بالهيل متوفرة من اليوم.",
        "مقرمشة من الخارج، وطرية من الداخل.",
        "تُقدَّم حلوى اللوز مع الشاي الأحمر أو القهوة.",
        "علبة صغيرة للزيارات، وعلبة كبيرة للمناسبات.",
        "يبدأ العمل في المعمل عند الخامسة صباحًا.",
        "تبقى الحلوى طازجة عشرة أيام خارج الثلاجة.",
        "لطلب حلوى اللوز، راسلونا عبر واتساب.",
        "سألتم عن المكونات: لوز وسكر وسمن وهيل.",
      ],
      ramadan: [
        "رمضان مبارك. نفتح كل يوم من العصر حتى منتصف الليل.",
        "تشكيلة رمضان متوفرة في المحل.",
        "نحضّر القطر قبل الإفطار بثلاث ساعات.",
        "ثلاث أفكار لترتيب صينية القهوة بعد الإفطار.",
        "علبة السهرة تكفي العائلة.",
        "احفظوا الحلوى في وعاء محكم حتى السحور.",
        "نحمّص اللوز كل يوم بعد الظهر.",
        "شاي وحلوى بعد الإفطار.",
        "للكميات الكبيرة، احجزوا قبل الموعد بيومين.",
        "حلوى اللوز بالهيل، من تشكيلة رمضان.",
        "بدأ حجز علب العيد.",
        "نغلّف علب العيد يدويًا.",
        "علب العيد بثلاثة مقاسات.",
        "مواعيد استلام الطلبات في الأسبوع الأخير.",
        "اليوم آخر موعد لاستلام طلبات العيد.",
      ],
      nation: [
        "صينية اليوم جاهزة من الساعة الرابعة عصرًا.",
        "نحضّر القطر على نار هادئة.",
        "كيف تختارون الكمية المناسبة لعدد الضيوف.",
        "علبة بغلاف خاص بالمناسبة.",
        "نحمّص اللوز قبل التعبئة مباشرة.",
        "طريقة تحضير القهوة بالزنجبيل.",
        "طبقات رقيقة ولوز مطحون.",
        "بدأ حجز علب المناسبة.",
        "نربط الشرائط على العلب قبل التسليم.",
        "صوانٍ جاهزة لضيافة المكاتب.",
        "نفتح غدًا من العاشرة صباحًا.",
        "كل عام ووطننا بخير.",
        "شاي المساء مع قطعة من حلوى اللوز.",
        "بقيت لديكم حلوى؟ هذه طريقة حفظها.",
        "صور من صواني هذا الشهر.",
      ],
    },
    how: [
      "نرسل خطة الشهر قبل بدايته.",
      "تنقلون المنشورات وتكتبون ملاحظاتكم.",
      "نبدأ النشر بعد اعتمادكم.",
    ],
    post: {
      title: "منشور واحد حتى الاعتماد",
      hint: "غيّروا النبرة والصورة ومكان النشر، ثم اعتمدوا المنشور.",
      tone: "نبرة النص",
      tones: { formal: "رسمية", simple: "مبسطة", local: "لهجة محلية" },
      length: "طول النص",
      lengths: { full: "كامل", short: "مختصر" },
      picture: "الصورة",
      pictures: { box: "العلبة", cut: "الطبقات", tray: "الصينية" },
      place: "مكان النشر",
      places: {
        feed: "منشور إنستغرام",
        story: "قصة إنستغرام",
        x: "إكس",
        linkedin: "لينكدإن",
      },
      text: {
        formal: {
          full: "يسرّنا أن نقدم لكم حلوى اللوز بالهيل، المحضّرة يوميًا من لوز محمّص وسمن بلدي. متوفرة في المحل ابتداءً من اليوم.",
          short: "حلوى اللوز بالهيل متوفرة في المحل ابتداءً من اليوم.",
        },
        simple: {
          full: "حلوى اللوز بالهيل وصلت إلى المحل. نحضّرها كل صباح من لوز محمّص وسمن بلدي. تفضلوا بزيارتنا.",
          short: "حلوى اللوز بالهيل وصلت. تفضلوا بزيارتنا.",
        },
        local: {
          full: "حلوى اللوز بالهيل قدها في المحل. نسويها كل صبح، وعادها دافية لما توصلكم. حياكم الله.",
          short: "حلوى اللوز بالهيل قدها عندنا. حياكم الله.",
        },
      },
      notes: {
        feed: "مقاس طولي يأخذ مساحة أكبر على الشاشة.",
        story: "تظهر 24 ساعة، والنص فيها قصير.",
        x: "الصورة عرضية، والنص هو الأساس.",
        linkedin: "يناسب أخبار الشركة والعملاء من الشركات.",
      },
      wait: "بانتظار اعتمادكم",
      approve: "اعتماد المنشور",
      done: "معتمد",
      when: "موعد النشر: اليوم 12، الساعة 8 مساءً.",
      undo: "التراجع عن الاعتماد",
      again: "تغيّر المنشور، ويحتاج إلى اعتماد جديد.",
    },
    mail: {
      title: "التعليقات والرسائل",
      text: "نتفق معكم على من يرد وماذا يقول.",
      hint: "اختاروا رسالة لتروا أين تذهب.",
      boxes: {
        us: "نرد مباشرة",
        you: "نحوّلها إلى فريقكم",
        hide: "نخفيها ونبلّغ عنها",
      },
      answer: "الرد",
      why: "السبب",
      messages: [
        {
          text: "متى تفتحون يوم الجمعة؟",
          answer:
            "أهلًا بكم. نفتح يوم الجمعة من الرابعة عصرًا حتى الحادية عشرة مساءً.",
          why: "الجواب موجود في ملف المعلومات المعتمد.",
        },
        {
          text: "طلبي وصل ناقص علبة.",
          answer:
            "نعتذر منكم. أرسلوا رقم الطلب في رسالة خاصة، وسيتواصل معكم مسؤول الطلبات.",
          why: "الشكوى تحتاج إلى قرار من فريقكم، فنرسلها إليه مع رقم الطلب.",
        },
        {
          text: "جربت حلوى اللوز أمس، لذيذة جدًا.",
          answer: "شكرًا لكم. يسعدنا أنها أعجبتكم.",
          why: "نشكر العميل، ونستأذنه قبل إعادة نشر تعليقه.",
        },
        {
          text: "اربح جوالًا الآن من هذا الرابط",
          answer: null,
          why: "رابط احتيالي. نخفيه ونبلّغ المنصة عنه حتى لا يضغط عليه أحد من متابعيكم.",
        },
        {
          text: "أحتاج 200 علبة لحفل الشركة.",
          answer:
            "أهلًا بكم. حوّلنا طلبكم إلى قسم المبيعات، وسيتواصل معكم لمعرفة الموعد والتفاصيل.",
          why: "فرصة بيع، فنرسلها إلى مسؤول المبيعات فور وصولها.",
        },
        {
          text: "هل في الحلوى مكسرات غير اللوز؟",
          answer:
            "تحتوي على اللوز فقط، وتُحضَّر في معمل فيه أنواع أخرى من المكسرات.",
          why: "معلومات الحساسية ننقلها كما كتبها فريقكم.",
        },
      ],
    },
    report: {
      title: "تقرير نهاية الشهر",
      text: "المبنى نفسه بعد شهر الإطلاق. كلما زاد ضوء النافذة كانت نتيجة منشورها أعلى. النتائج في هذا المثال غير حقيقية.",
      measure: "ما نقيسه",
      measures: { reach: "الوصول", saves: "الحفظ", chats: "الرسائل" },
      about: {
        reach: "عدد من شاهدوا المنشور.",
        saves: "عدد من حفظوا المنشور للرجوع إليه.",
        chats: "عدد من راسلوكم بعد رؤيته.",
      },
      labels: {
        best: "الأعلى نتيجة",
        lowest: "الأقل نتيجة",
        change: "ما نغيّره في الشهر التالي",
      },
      facts: {
        reach: {
          best: "فيديو الإعلان في اليوم {n}",
          lowest: "صورة طريقة الحفظ في اليوم {n}",
          change: "نزيد الفيديو القصير إلى ستة منشورات.",
        },
        saves: {
          best: "مدة الحفظ في اليوم {n}",
          lowest: "قصة المعمل في اليوم {n}",
          change: "ننشر معلومة مفيدة كل أسبوع.",
        },
        chats: {
          best: "طريقة الطلب في اليوم {n}",
          lowest: "فيديو اللوز في اليوم {n}",
          change: "نكتب طريقة الطلب في كل منشور عن منتج.",
        },
      },
      next: "عرض خطة الشهر التالي",
      back: "العودة إلى التقرير",
      nextSay: "خطة الشهر التالي بعد هذه التغييرات. نرسلها إليكم للاعتماد.",
      levels: ["منخفضة", "متوسطة", "عالية"],
      row: "اليوم {n}، {kind}، نتيجة {level}",
    },
    compare: { title: "موظف داخلي أو فريق خارجي" },
    receive: { title: "ما يستلمه فريقكم كل شهر" },
    cost: {
      cost: {
        title: "ما يحدد التكلفة",
        text: "نرسل عرض السعر بعد أن نعرف هذه النقاط:",
      },
      needs: {
        title: "ما نحتاجه منكم",
        text: "وجود هذه الأشياء من البداية يختصر وقت التجهيز:",
      },
    },
    steps: { title: "مراحل العمل كل شهر" },
    work: { title: "أعمال مرتبطة" },
    faq: { title: "أسئلة العملاء عن إدارة الحسابات" },
    quote: {
      title: "اطلبوا عرض سعر لإدارة حساباتكم",
      text: "اكتبوا لنا روابط حساباتكم والهدف من إدارتها وعدد المنصات. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
      whatsapp: "تواصلوا عبر واتساب",
      email: "أرسلوا بريدًا إلكترونيًا",
    },
    others: { title: "خدمات ترتبط بإدارة الحسابات" },
  },
  en: {
    stage: {
      quote: "Request a quote",
      try: "Choose the goal of the month and open the windows",
      hint: "Each window is a day, and each lit window is a post",
      note: "A sample drawn by computer. “Lawza” is an invented sweets shop, and its posts were written for this page.",
      goal: "Goal of the month",
      goals: {
        launch: "Product launch",
        ramadan: "Ramadan",
        nation: "National day",
      },
      kind: "Type of post",
      close: "Close the window",
      before: "Previous post",
      after: "Next post",
      earlier: "One day earlier",
      later: "One day later",
      rest: [
        "No post on this day. We reply to comments and messages.",
        "No post on this day. We film next week's posts.",
        "No post on this day. We review how earlier posts did.",
      ],
      say: {
        start: "15 posts in 30 days. Open a lit window to read its post.",
        launch:
          "Before the launch we introduce the product, on day 12 we announce it, then we answer customers' questions.",
        ramadan:
          "Most posts go out after iftar, and orders for Eid boxes open on day 21.",
        nation:
          "Orders open six days before the occasion, and the greeting goes out on the morning of day 23.",
        kind: "{kind}: {n} of 15 posts.",
        moved: "The post moved from day {a} to day {b}.",
        swapped: "The posts on days {a} and {b} changed places.",
        fixed: "This post is tied to its date, so it can't be moved.",
      },
    },
    plan: {
      shop: "Lawza",
      kinds: {
        product: "Product",
        making: "Behind the scenes",
        useful: "Useful information",
        event: "Key date",
      },
      formats: {
        image: "Picture",
        video: "Short video",
        set: "Several pictures",
        story: "Story",
      },
      day: "Day {n}",
      window: "Day {n}, {kind}",
      dark: "Day {n}, no post",
      time: "Publishing time",
      am: "am",
      pm: "pm",
    },
    months: {
      launch: [
        "This season's almonds have arrived, and we pick them one by one.",
        "Keep sweets in a sealed glass jar, away from the sun.",
        "We're testing a new recipe with cardamom.",
        "Today's tray is ready from 4 pm.",
        "Tell us how many guests you have, and we'll suggest a box size.",
        "Thin pastry with ground almonds between the layers.",
        "Tomorrow we announce something new.",
        "Almond and cardamom sweets are available from today.",
        "Crisp outside, soft inside.",
        "Serve almond sweets with black tea or coffee.",
        "A small box for visits, a large one for occasions.",
        "Work in the kitchen starts at 5 am.",
        "The sweets stay fresh for ten days outside the fridge.",
        "To order almond sweets, message us on WhatsApp.",
        "You asked about the ingredients: almonds, sugar, ghee and cardamom.",
      ],
      ramadan: [
        "Ramadan Mubarak. We're open every day from the afternoon until midnight.",
        "The Ramadan selection is in the shop.",
        "We make the syrup three hours before iftar.",
        "Three ways to arrange a coffee tray after iftar.",
        "The evening box is enough for the family.",
        "Keep the sweets in a sealed jar until suhoor.",
        "We roast the almonds every afternoon.",
        "Tea and sweets after iftar.",
        "For large orders, please book two days ahead.",
        "Almond and cardamom sweets, from the Ramadan selection.",
        "Orders for Eid boxes are open.",
        "We wrap the Eid boxes by hand.",
        "Eid boxes come in three sizes.",
        "Collection times for the last week.",
        "Today is the last day to collect Eid orders.",
      ],
      nation: [
        "Today's tray is ready from 4 pm.",
        "We make the syrup on a low heat.",
        "How to choose the right amount for your guests.",
        "A box with a wrapper made for the occasion.",
        "We roast the almonds just before packing.",
        "How to make coffee with ginger.",
        "Thin layers and ground almonds.",
        "Orders for the occasion boxes are open.",
        "We tie the ribbons just before delivery.",
        "Trays ready for office gatherings.",
        "Tomorrow we open at 10 am.",
        "Happy national day to everyone.",
        "Evening tea with an almond sweet.",
        "Sweets left over? Here is how to keep them.",
        "Pictures of this month's trays.",
      ],
    },
    how: [
      "We send the monthly plan before the month starts.",
      "You move posts and write your notes.",
      "We start publishing once you approve.",
    ],
    post: {
      title: "One post until it is approved",
      hint: "Change the tone, the picture and where it is published, then approve the post.",
      tone: "Tone of the text",
      tones: { formal: "Formal", simple: "Simple", local: "Friendly" },
      length: "Length of the text",
      lengths: { full: "Full", short: "Short" },
      picture: "Picture",
      pictures: { box: "The box", cut: "The layers", tray: "The tray" },
      place: "Where it is published",
      places: {
        feed: "Instagram post",
        story: "Instagram story",
        x: "X",
        linkedin: "LinkedIn",
      },
      text: {
        formal: {
          full: "We are pleased to present our almond and cardamom sweets, prepared daily with roasted almonds and local ghee. Available in the shop from today.",
          short:
            "Our almond and cardamom sweets are available in the shop from today.",
        },
        simple: {
          full: "Almond and cardamom sweets are now in the shop. We make them every morning with roasted almonds and local ghee. Come and visit us.",
          short:
            "Almond and cardamom sweets are now in the shop. Come and visit us.",
        },
        local: {
          full: "Our almond and cardamom sweets are here! We make them each morning, and they're still warm when you get them. See you soon.",
          short: "Our almond and cardamom sweets are here! See you soon.",
        },
      },
      notes: {
        feed: "A tall picture takes up more of the screen.",
        story: "It shows for 24 hours, and its text is short.",
        x: "The picture is wide, and the text matters most.",
        linkedin: "Good for company news and business clients.",
      },
      wait: "Waiting for your approval",
      approve: "Approve the post",
      done: "Approved",
      when: "Publishing time: day 12, 8 pm.",
      undo: "Undo the approval",
      again: "The post has changed and needs a new approval.",
    },
    mail: {
      title: "Comments and messages",
      text: "We agree with you on who replies and what they say.",
      hint: "Choose a message to see where it goes.",
      boxes: {
        us: "We reply right away",
        you: "We pass it to your team",
        hide: "We hide and report it",
      },
      answer: "The reply",
      why: "The reason",
      messages: [
        {
          text: "What time do you open on Friday?",
          answer: "Hello. On Friday we're open from 4 pm to 11 pm.",
          why: "The answer is in the approved information file.",
        },
        {
          text: "My order came with one box missing.",
          answer:
            "We're sorry about that. Please send us the order number in a private message, and the person in charge of orders will contact you.",
          why: "A complaint needs a decision from your team, so we send it to them with the order number.",
        },
        {
          text: "I tried the almond sweets yesterday. Delicious.",
          answer: "Thank you. We're glad you liked them.",
          why: "We thank the customer, and ask before we share their comment.",
        },
        {
          text: "Win a phone now from this link",
          answer: null,
          why: "A scam link. We hide it and report it to the platform so none of your followers press it.",
        },
        {
          text: "I need 200 boxes for a company party.",
          answer:
            "Hello. We've passed your request to the sales team, and they'll contact you about the date and details.",
          why: "A sales opportunity, so we send it to your sales contact as soon as it arrives.",
        },
        {
          text: "Are there nuts other than almonds in it?",
          answer:
            "It contains almonds only, and it's made in a kitchen that handles other nuts.",
          why: "We give allergy information exactly as your team wrote it.",
        },
      ],
    },
    report: {
      title: "The report at the end of the month",
      text: "The same building after the launch month. The brighter the window, the better its post did. The results in this sample are invented.",
      measure: "What we measure",
      measures: { reach: "Reach", saves: "Saves", chats: "Messages" },
      about: {
        reach: "How many people saw the post.",
        saves: "How many people saved it to return to.",
        chats: "How many people wrote to you after seeing it.",
      },
      labels: {
        best: "Best result",
        lowest: "Lowest result",
        change: "What we change next month",
      },
      facts: {
        reach: {
          best: "The launch video on day {n}",
          lowest: "The storage picture on day {n}",
          change: "We raise short videos to six posts.",
        },
        saves: {
          best: "How long it stays fresh, on day {n}",
          lowest: "The kitchen story on day {n}",
          change: "We publish something useful every week.",
        },
        chats: {
          best: "How to order, on day {n}",
          lowest: "The almond video on day {n}",
          change: "We write how to order in every product post.",
        },
      },
      next: "Show next month's plan",
      back: "Back to the report",
      nextSay:
        "Next month's plan with these changes. We send it to you for approval.",
      levels: ["low", "average", "high"],
      row: "Day {n}, {kind}, {level} result",
    },
    compare: { title: "An employee of your own or an outside team" },
    receive: { title: "What your team receives each month" },
    cost: {
      cost: {
        title: "What affects the cost",
        text: "We send a quote once we know these points:",
      },
      needs: {
        title: "What we need from you",
        text: "Having these from the start shortens the preparation:",
      },
    },
    steps: { title: "The stages of each month" },
    work: { title: "Related work" },
    faq: { title: "What clients ask about managing accounts" },
    quote: {
      title: "Request a quote for your accounts",
      text: "Send us links to your accounts, the goal of managing them and the number of platforms. We'll reply with our next questions or a written scope of work.",
      whatsapp: "Message us on WhatsApp",
      email: "Send us an email",
    },
    others: { title: "Services that work with social media" },
  },
};

export function wordsFor(edition: Edition): SocialWords {
  const { locale, market } = editions[edition];
  const own = words[locale];
  if (locale !== "ar" || market !== "sa") return own;
  const { post } = own;
  return {
    ...own,
    post: { ...post, text: { ...post.text, local: saudiTone } },
  };
}
