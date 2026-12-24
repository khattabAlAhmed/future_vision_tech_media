import type { LogoLockupVariant } from "@/components/brand/logo-lockup";
import type { Locale } from "@/lib/i18n/editions";
import type { MotionLevel } from "@/lib/motion/level";
import type { ShareKind } from "@/lib/seo/share-art";

import type { Door } from "./art-pieces";

// The words of the art page, for us and never for a visitor. A piece needs a
// line in `pieces` in both languages: art-showcase.test.ts asks for it.

export interface PieceNote {
  name: string;
  /** What it is for or what it shows, in a sentence or two. */
  note: string;
}

export interface ArtCopy {
  heading: string;
  intro: string;
  /** Names the list of links to the page's parts. */
  contents: string;
  levelLabel: string;
  levelNote: string;
  levels: Record<MotionLevel, string>;
  languages: Record<Locale, string>;
  /** The label over each half of the icon sheet. */
  directions: Record<"ltr" | "rtl", string>;
  /** Each part's title, and one line on where its pictures show. */
  parts: Record<
    | "emblems"
    | "built"
    | "seen"
    | "cards"
    | "process"
    | "numbers"
    | "states"
    | "frames"
    | "icons"
    | "maps"
    | "logo",
    { title: string; note: string }
  >;
  /** Every rendered piece by its name in code, the process stages aside. */
  pieces: Record<string, PieceNote>;
  process: Record<Door, PieceNote>;
  steps: (count: 2 | 3 | 6) => string;
  numbersInUse: PieceNote;
  frames: Record<"sector" | "corner" | "divider" | "trim" | "glass", PieceNote>;
  iconSheet: {
    note: string;
    groups: Record<
      "doors" | "brand" | "built" | "seen" | "topics" | "interface",
      string
    >;
    states: string;
    /** The name of the sent icon, the one state that speaks. */
    sentLabel: string;
    use: {
      title: string;
      quote: string;
      email: string;
      menu: string;
      doors: Record<Door, string>;
      services: Record<"system" | "film", string>;
    };
  };
  lockups: Record<LogoLockupVariant, PieceNote>;
  appIcons: string;
  appIconNotes: Record<
    "tab" | "favicon" | "small" | "large" | "maskable" | "apple",
    string
  >;
  share: string;
  shareNotes: Record<ShareKind, string>;
}

export const artCopy: Record<Locale, ArtCopy> = {
  ar: {
    heading: "صور الموقع وأيقوناته",
    intro:
      "كل صورة هنا مجسّم مكتوب بالكود ومصوَّر بضوء حقيقي على جهازنا. تظهر كل قطعة على الخلفية الداكنة وعلى الفاتحة، مع اسمها ومكان استخدامها.",
    contents: "محتويات الصفحة",
    levelLabel: "مستوى الحركة للمعاينة",
    levelNote: "يعمل في هذه الصفحة فقط، ولا يغيّر اختيارك المحفوظ للموقع.",
    levels: { full: "كاملة", light: "خفيفة", still: "ثابتة" },
    languages: { ar: "بالعربية", en: "بالإنجليزية" },
    directions: { ltr: "من اليسار إلى اليمين", rtl: "من اليمين إلى اليسار" },
    parts: {
      emblems: {
        title: "صورتا القسمين",
        note: "تفتتح كل صورة صفحة قسمها. ويتحرك ضوؤها ببطء في مستوى الحركة الكاملة وحده.",
      },
      built: {
        title: "خدمات ما يُبنى",
        note: "تظهر الصورة في أعلى صفحة الخدمة حين لا يضيف المحرر صورة، وفي بطاقتها.",
      },
      seen: {
        title: "خدمات ما يُرى",
        note: "تظهر الصورة في أعلى صفحة الخدمة حين لا يضيف المحرر صورة، وفي بطاقتها.",
      },
      cards: {
        title: "بمقاس البطاقة",
        note: "كل المشاهد معًا بالمقاس الذي تظهر به في البطاقات، وبجانب كل منها أيقونته.",
      },
      process: {
        title: "خطوات العمل",
        note: "صورة لكل خطوة، من البداية حتى القطعة المكتملة. وعلى الجوال تظهر الأولى والأخيرة فقط.",
      },
      numbers: {
        title: "الأرقام",
        note: "كتلة زجاج خافتة خلف كل رقم. والرقم نفسه نص عادي.",
      },
      states: {
        title: "الصفحات والقوائم الفارغة",
        note: "تظهر بجانب النص، والنص هو الرسالة.",
      },
      frames: {
        title: "الإطارات والنقوش",
        note: "قطع صغيرة مرسومة بالكود، بالضوء نفسه والمواد نفسها.",
      },
      icons: {
        title: "الأيقونات",
        note: "كل أيقونة بمقاسات استخدامها، ثم في مواضعها.",
      },
      maps: {
        title: "خرائط الدول",
        note: "تظهر لكل زائر خريطة بلده. يتبع الترتيب اتجاه اللغة، ولا تنعكس الخريطة.",
      },
      logo: {
        title: "الشعار وصور المشاركة",
        note: "الشعار مع الاسم، والأيقونات التي يطلبها المتصفح والجوال، والصور التي تظهر عند مشاركة رابط.",
      },
    },
    pieces: {
      "built-emblem": {
        name: "صورة ما يُبنى",
        note: "حرف V من الشعار نصبًا معدنيًا داخل إطار قياس نحاسي. وتحل محل صورة أي خدمة في هذا القسم ليس لها مشهد.",
      },
      "seen-emblem": {
        name: "صورة ما يُرى",
        note: "قمرية من بيت صنعاني، وحرف V في زجاجها، وألوانها على الأرض. وتحل محل صورة أي خدمة في هذا القسم ليس لها مشهد.",
      },
      web: {
        name: "المواقع",
        note: "ثلاث طبقات على قضبان نحاسية: الصفحة، ثم كلماتها، ثم بنيتها.",
      },
      mobile: {
        name: "تطبيقات الجوال",
        note: "هاتف مرفوع الزجاج، تصعد منه شاشات التطبيق.",
      },
      store: {
        name: "المتاجر الإلكترونية",
        note: "واجهة متجر مضاءة من الداخل، والمنتجات على رفوفها.",
      },
      design: {
        name: "تصميم الواجهات",
        note: "فرجار نحاسي يرسم على لوح، وبجانبه قطعة لم توضع في مكانها بعد.",
      },
      agent: {
        name: "المساعد الذكي",
        note: "عين من زجاج في حلقة نحاسية، وحولها رسائل بلا كلمات.",
      },
      system: {
        name: "أنظمة الأعمال",
        note: "وحدات مختلفة على قضيب واحد، والأخيرة تدخل إلى مكانها.",
      },
      integration: {
        name: "الربط بين الأنظمة",
        note: "قطعتان مختلفتان، معدن وزجاج، يجمعهما مفصل واحد.",
      },
      seo: {
        name: "الظهور في البحث",
        note: "صفوف من البطاقات الداكنة، وضوء عدسة يصل إلى بطاقة واحدة.",
      },
      hosting: {
        name: "الاستضافة",
        note: "خوادم مرصوصة على هيئة بيت صنعاني، ونوافذها مضاءة.",
      },
      support: {
        name: "الدعم والصيانة",
        note: "مفتاح ربط على صامولة، وحوله قطع الجهاز مرتبة.",
      },
      identity: {
        name: "الهوية البصرية",
        note: "نافذة مستديرة تُجمَع قطعة قطعة، وفي وسطها حرف V.",
      },
      film: {
        name: "إنتاج الأفلام",
        note: "جهاز عرض يمر ضوؤه عبر ثلاثة إطارات إلى صورة على الجدار.",
      },
      motion: {
        name: "الموشن جرافيك",
        note: "حلقة من ألواح الزجاج، في كل لوح حرف V بعد حركة صغيرة.",
      },
      social: {
        name: "محتوى التواصل الاجتماعي",
        note: "جدار من النوافذ الصغيرة المضاءة، وواحدة منها مفتوحة.",
      },
      ads: {
        name: "الإعلانات",
        note: "لوحة كبيرة مضاءة عند الغروب، وبجانبها سلّم صغير يبيّن حجمها.",
      },
      writing: {
        name: "كتابة المحتوى",
        note: "قلم قصب يترك خطًا واحدًا بارزًا بلون المرجان. والخط منحنى وليس حرفًا.",
      },
      "number-built": {
        name: "كتلة ما يُبنى",
        note: "خلف عدد المشاريع.",
      },
      "number-seen": { name: "كتلة ما يُرى", note: "خلف عدد العملاء." },
      "number-neutral": {
        name: "الكتلة المحايدة",
        note: "خلف سنوات الخبرة، وأي رقم لا يخص قسمًا بعينه.",
      },
      "not-found": {
        name: "صفحة غير موجودة",
        note: "سقط زجاج النافذة على الأرض، وما زال مضيئًا.",
      },
      error: {
        name: "خلل من جهتنا",
        note: "انكسر أحد أوجه حرف V.",
      },
      empty: {
        name: "لا نتائج",
        note: "قاعدة فارغة في دائرة ضوء، تنتظر مشروعًا.",
      },
    },
    process: {
      built: {
        name: "ما يُبنى",
        note: "يُجمَع حرف V داخل إطاره النحاسي.",
      },
      seen: {
        name: "ما يُرى",
        note: "تمتلئ النافذة بالزجاج، ثم يصل ضوؤها إلى الأرض.",
      },
    },
    steps: (count) => ({ 2: "خطوتان", 3: "ثلاث خطوات", 6: "ست خطوات" })[count],
    numbersInUse: {
      name: "في مواضعها",
      note: "أرقام تجريبية للعرض فقط.",
    },
    frames: {
      sector: {
        name: "إطار القطاع",
        note: "القطاع الذي ليس له صورة تظهر فيه صورة قسمه.",
      },
      corner: {
        name: "زاوية بطاقة العمل",
        note: "زاوية مطوية بلون القسم: العليا لما يُبنى، والسفلى لما يُرى.",
      },
      divider: {
        name: "الفاصل",
        note: "خط يصعد على وجه صغير بميل حافة حرف V.",
      },
      trim: { name: "نقش التذييل", note: "خلف تذييل الموقع." },
      glass: {
        name: "نقش الزجاج",
        note: "خلف صفحة الخطأ والصفحة غير الموجودة.",
      },
    },
    iconSheet: {
      note: "الصف الأول بلون ما يُبنى والصفحات المشتركة، والصف الثاني بلون ما يُرى.",
      groups: {
        doors: "القسمان",
        brand: "الأزرار والتواصل",
        built: "خدمات ما يُبنى",
        seen: "خدمات ما يُرى",
        topics: "العمل مع عملاء الخليج",
        interface: "أيقونات الواجهة",
      },
      states: "أيقونات الحالات",
      sentLabel: "وصل طلبك",
      use: {
        title: "في مواضعها",
        quote: "اطلب عرض سعر",
        email: "راسلنا بالبريد",
        menu: "الخدمات",
        doors: { built: "ما يُبنى", seen: "ما يُرى" },
        services: { system: "أنظمة الأعمال", film: "إنتاج الأفلام" },
      },
    },
    lockups: {
      horizontal: { name: "أفقي", note: "الاستخدام المعتاد." },
      stacked: { name: "عمودي", note: "للأغلفة والخواتيم." },
      mark: { name: "الشعار وحده", note: "حيث لا يتسع المكان للاسم." },
    },
    appIcons: "أيقونات الموقع",
    appIconNotes: {
      tab: "لسان المتصفح",
      favicon: "المتصفحات القديمة",
      small: "الشاشة الرئيسية",
      large: "شاشة البدء",
      maskable: "أندرويد، بعد القص الدائري",
      apple: "آيفون وآيباد",
    },
    share: "صور المشاركة",
    shareNotes: {
      default: "الصفحات المشتركة",
      built: "صفحات ما يُبنى",
      seen: "صفحات ما يُرى",
    },
  },
  en: {
    heading: "Pictures and icons",
    intro:
      "Every picture here is an object written in code and lit by real light on our own machine. Each piece shows on dark and on light, with its name and where it is used.",
    contents: "On this page",
    levelLabel: "Motion level preview",
    levelNote: "Works on this page only. Your saved choice does not change.",
    levels: { full: "Full", light: "Light", still: "Still" },
    languages: { ar: "Arabic", en: "English" },
    directions: { ltr: "Left to right", rtl: "Right to left" },
    parts: {
      emblems: {
        title: "The two door pictures",
        note: "Each one opens its door's page. Its light moves slowly, at the full motion level only.",
      },
      built: {
        title: "Built services",
        note: "Shown at the top of the service page when the editor adds no image, and on its card.",
      },
      seen: {
        title: "Seen services",
        note: "Shown at the top of the service page when the editor adds no image, and on its card.",
      },
      cards: {
        title: "At card size",
        note: "All the scenes together, at the size cards show them, each beside its icon.",
      },
      process: {
        title: "The steps of our work",
        note: "One picture for each step, from the start to the finished piece. A phone shows only the first and the last.",
      },
      numbers: {
        title: "Numbers",
        note: "A faint block of glass behind each number. The number itself is plain text.",
      },
      states: {
        title: "Empty pages and lists",
        note: "Shown beside the text. The text is the message.",
      },
      frames: {
        title: "Frames and patterns",
        note: "Small pieces drawn in code, in the same light and the same materials.",
      },
      icons: {
        title: "Icons",
        note: "Every icon at the sizes it is used at, then in place.",
      },
      maps: {
        title: "Country maps",
        note: "Each visitor sees their own country. The layout follows the language; the map never mirrors.",
      },
      logo: {
        title: "Logo and share images",
        note: "The logo with the name, the icons a browser or a phone asks for, and the images a shared link shows.",
      },
    },
    pieces: {
      "built-emblem": {
        name: "The Built picture",
        note: "The V of our logo as a metal monument in a brass measuring frame. It also stands in for a Built service that has no scene.",
      },
      "seen-emblem": {
        name: "The Seen picture",
        note: "The half moon window of a Sana'a house, with the V in its glass and its colours on the floor. It also stands in for a Seen service that has no scene.",
      },
      web: {
        name: "Websites",
        note: "Three layers on brass pins: the page, its words, then its structure.",
      },
      mobile: {
        name: "Mobile apps",
        note: "A phone with its glass lifted, and the app's screens rising out of it.",
      },
      store: {
        name: "Online stores",
        note: "A shopfront lit from inside, with its goods on the shelves.",
      },
      design: {
        name: "Interface design",
        note: "A brass compass drawing on a board, beside a piece not yet in place.",
      },
      agent: {
        name: "AI agents",
        note: "A glass eye in a brass ring, with wordless messages round it.",
      },
      system: {
        name: "Business systems",
        note: "Different units on one rail, and the last one sliding into place.",
      },
      integration: {
        name: "Connecting systems",
        note: "Two unlike pieces, metal and glass, held by one joint.",
      },
      seo: {
        name: "Search visibility",
        note: "Rows of dark cards, and a lens whose light lands on one of them.",
      },
      hosting: {
        name: "Hosting",
        note: "Servers stacked like a Sana'a house, with their windows lit.",
      },
      support: {
        name: "Support",
        note: "A wrench on a nut, with the parts laid out round it.",
      },
      identity: {
        name: "Brand identity",
        note: "A round window put together piece by piece, with the V in the middle.",
      },
      film: {
        name: "Film production",
        note: "A projector whose light passes through three frames to a picture on the wall.",
      },
      motion: {
        name: "Motion graphics",
        note: "A ring of glass panes, each holding the V one small move further on.",
      },
      social: {
        name: "Social content",
        note: "A wall of small lit windows, with one of them open.",
      },
      ads: {
        name: "Ads",
        note: "A big lit panel at dusk, with a small ladder to show its size.",
      },
      writing: {
        name: "Content writing",
        note: "A reed pen leaving one raised coral stroke. The stroke is a curve, not a letter.",
      },
      "number-built": {
        name: "The Built block",
        note: "Behind the number of projects.",
      },
      "number-seen": {
        name: "The Seen block",
        note: "Behind the number of clients.",
      },
      "number-neutral": {
        name: "The neutral block",
        note: "Behind the years of experience, and any number that belongs to neither door.",
      },
      "not-found": {
        name: "Page not found",
        note: "The window's glass has fallen to the floor, still lit.",
      },
      error: {
        name: "A fault on our side",
        note: "One face of the V has cracked.",
      },
      empty: {
        name: "No results",
        note: "An empty stand in a pool of light, waiting for a project.",
      },
    },
    process: {
      built: {
        name: "Built",
        note: "The V is put together in its brass frame.",
      },
      seen: {
        name: "Seen",
        note: "The window fills with glass, then its light reaches the floor.",
      },
    },
    steps: (count) =>
      ({ 2: "Two steps", 3: "Three steps", 6: "Six steps" })[count],
    numbersInUse: {
      name: "In place",
      note: "Demo numbers, for display only.",
    },
    frames: {
      sector: {
        name: "Sector frame",
        note: "A sector with no image shows its door's picture.",
      },
      corner: {
        name: "Work card corner",
        note: "A folded corner in the door's colour: the top one for Built, the bottom one for Seen.",
      },
      divider: {
        name: "Divider",
        note: "A line that climbs over a small face, at the slope of the V's edge.",
      },
      trim: { name: "Footer pattern", note: "Behind the site footer." },
      glass: {
        name: "Glass pattern",
        note: "Behind the error page and the page that is not found.",
      },
    },
    iconSheet: {
      note: "The first row has the accent of Built and shared pages, the second the accent of Seen pages.",
      groups: {
        doors: "The two doors",
        brand: "Buttons and contact",
        built: "Built services",
        seen: "Seen services",
        topics: "Working with Gulf clients",
        interface: "Interface icons",
      },
      states: "State icons",
      sentLabel: "Your request was sent",
      use: {
        title: "In place",
        quote: "Request a quote",
        email: "Email us",
        menu: "Services",
        doors: { built: "Built", seen: "Seen" },
        services: { system: "Business systems", film: "Film production" },
      },
    },
    lockups: {
      horizontal: { name: "Beside the name", note: "The usual one." },
      stacked: { name: "Above the name", note: "For covers and closings." },
      mark: { name: "The logo alone", note: "Where the name has no room." },
    },
    appIcons: "App icons",
    appIconNotes: {
      tab: "Browser tab",
      favicon: "Older browsers",
      small: "Home screen",
      large: "Splash screen",
      maskable: "Android, after its round cut",
      apple: "iPhone and iPad",
    },
    share: "Share images",
    shareNotes: {
      default: "Shared pages",
      built: "Built pages",
      seen: "Seen pages",
    },
  },
};
