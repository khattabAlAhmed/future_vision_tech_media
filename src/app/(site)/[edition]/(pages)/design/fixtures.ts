import type { LogoLockupVariant } from "@/components/brand/logo-lockup";
import type { Locale } from "@/lib/i18n/editions";
import type { MotionLevel } from "@/lib/motion/level";
import type { ShareKind } from "@/lib/seo/share-art";

// Demo copy for the design system preview (spec 0004, AC-13). Never real
// content: the numbers are fixed demo values, labeled as demo on the page,
// so the preview cannot show numbers that look like the site's own.

export interface PreviewCopy {
  title: string;
  intro: string;
  /** Long on purpose, to test wrapping and balance. */
  sampleHeadline: string;
  sampleParagraph: string;
  buttonLabels: { primary: string; secondary: string; ghost: string };
  field: {
    name: string;
    email: string;
    message: string;
    service: string;
    consent: string;
    errorRequired: string;
    errorEmail: string;
    description: string;
  };
  serviceOptions: { id: string; label: string }[];
  card: { eyebrow: string; title: string; body: string };
  stats: { projects: number; years: number; clients: number };
  dialog: { trigger: string; title: string; body: string };
  sheetTrigger: string;
  menu: { trigger: string; items: string[] };
  faq: { question: string; answer: string }[];
  tableLabels: {
    block: string;
    background: string;
    /** Names the scroll region around each table. */
    table: string;
    token: string;
    light: string;
    dark: string;
    ratio: string;
    pass: string;
  };
  /** The locked accent; coral stays one line away in globals.css. */
  accent: { heading: string; name: string };
  /** The motion pieces (spec 0005, AC-13). */
  motion: {
    heading: string;
    intro: string;
    currentLevel: string;
    revealItems: string[];
    inlineReveal: string;
    splitHeading: string;
    /** A heading with a link inside, which SplitHeadline leaves whole. */
    linkedHeading: { before: string; link: string };
    pinHeading: string;
    pinCards: { title: string; body: string }[];
  };
  /** The media pieces (spec 0007, AC-17). */
  media: {
    heading: string;
    intro: string;
    images: string;
    heroClip: string;
    showreelInline: string;
    showreelDialog: string;
  };
  /** The V hero (spec 0012). */
  hero: {
    heading: string;
    intro: string;
    eyebrow: string;
    title: string;
    body: string;
  };
  /** The brand art system (spec 0020, AC-9). */
  art: {
    /** The direction captions are read in. */
    direction: "ltr" | "rtl";
    /** The one link to the art page, on the design preview. */
    link: string;
    heading: string;
    intro: string;
    levelLabel: string;
    levelNote: string;
    levels: Record<MotionLevel, string>;
    directions: Record<"ltr" | "rtl", string>;
    languages: Record<Locale, string>;
    marks: string;
    /** The icon family (spec 0021.2). */
    iconSheet: {
      heading: string;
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
        doors: Record<"built" | "seen", string>;
        services: Record<"system" | "film", string>;
      };
    };
    /** The emblems, scenes, strip, frames and tiles together. */
    drawings: string;
    emblems: string;
    scenes: string;
    sceneNote: string;
    strip: string;
    frames: string;
    tiles: string;
    maps: string;
    statesHeading: string;
    pageStates: string;
    smallStates: string;
    assistant: string;
    /** When a visitor meets each state, by its registry name. */
    stateNotes: Record<string, string>;
    brandHeading: string;
    lockups: string;
    lockupNotes: Record<LogoLockupVariant, string>;
    icons: string;
    iconNotes: Record<
      "tab" | "favicon" | "small" | "large" | "maskable" | "apple",
      string
    >;
    share: string;
    shareNotes: Record<ShareKind, string>;
  };
  sections: {
    colors: string;
    contrast: string;
    type: string;
    spacing: string;
    facets: string;
    buttons: string;
    links: string;
    content: string;
    disclosure: string;
    forms: string;
    overlays: string;
    demoNumbers: string;
    states: string;
    disabled: string;
    focused: string;
    onLight: string;
    onDark: string;
    built: string;
    seen: string;
    fail: string;
  };
}

export const previewCopy: Record<Locale, PreviewCopy> = {
  ar: {
    title: "نظام التصميم",
    intro:
      "كل لون وخط ومسافة ومكوّن يعتمد عليه الموقع، في الاتجاهين وعلى الخلفيتين. هذه الصفحة للمعاينة فقط ولا تظهر في النسخة المنشورة.",
    sampleHeadline: "نبني أنظمة تعمل بثبات، ونصنع محتوى يُرى ويُتذكَّر طويلًا",
    sampleParagraph:
      "نعمل مع الشركات والمؤسسات في اليمن والخليج على المواقع والتطبيقات والأنظمة، وعلى التصوير والمونتاج والهوية البصرية، من الفكرة حتى الإطلاق.",
    buttonLabels: {
      primary: "اطلب عرض سعر",
      secondary: "شاهد أعمالنا",
      ghost: "تعرّف علينا",
    },
    field: {
      name: "الاسم",
      email: "البريد الإلكتروني",
      message: "رسالتك",
      service: "الخدمة",
      consent: "أوافق على أن تتواصلوا معي بخصوص طلبي",
      errorRequired: "هذا الحقل مطلوب.",
      errorEmail: "اكتب بريدًا إلكترونيًا صحيحًا، مثل name@example.com.",
      description: "سنرد خلال يومي عمل.",
    },
    serviceOptions: [
      { id: "web", label: "مواقع وتطبيقات" },
      { id: "video", label: "تصوير ومونتاج" },
      { id: "brand", label: "هوية بصرية" },
    ],
    card: {
      eyebrow: "ما يُبنى",
      title: "منصة حجز لعيادة أسنان في صنعاء",
      body: "تجربة حجز أبسط على الجوال، ولوحة تحكم يديرها الفريق بنفسه.",
    },
    stats: { projects: 40, years: 8, clients: 25 },
    dialog: {
      trigger: "افتح نافذة",
      title: "نافذة تجريبية",
      body: "يبقى التركيز داخل النافذة حتى تغلقها بزر الإغلاق أو بمفتاح Escape.",
    },
    sheetTrigger: "افتح اللوحة الجانبية",
    menu: { trigger: "القائمة", items: ["الرئيسية", "أعمالنا", "تواصل معنا"] },
    faq: [
      {
        question: "كم يستغرق بناء موقع؟",
        answer:
          "يعتمد على حجم المشروع. نحدد المدة معك بعد أول اجتماع ونلتزم بها.",
      },
      {
        question: "هل تعملون مع جهات في السعودية؟",
        answer: "نعم، نعمل عن بُعد مع شركات ومؤسسات في السعودية والخليج.",
      },
      {
        question: "هل يمكنني إدارة المحتوى بنفسي؟",
        answer: "نعم، كل محتوى الموقع يُدار من لوحة تحكم سهلة.",
      },
    ],
    tableLabels: {
      block: "السياق",
      background: "الخلفية",
      table: "جدول",
      token: "الرمز",
      light: "فاتح",
      dark: "داكن",
      ratio: "التباين",
      pass: "النتيجة",
    },
    accent: { heading: "لون التمييز", name: "كهرماني" },
    motion: {
      heading: "الحركة",
      intro:
        "كل قطعة حركة في مكانها. غيّر المستوى من المفتاح لترى الفرق: الكاملة تضيف التمرير السلس وحركة الدخول، والخفيفة تكتفي بحركة بسيطة، والثابتة توقف كل شيء.",
      currentLevel: "المستوى الآن",
      revealItems: [
        "مواقع وتطبيقات",
        "أنظمة وتكاملات",
        "تصوير ومونتاج",
        "هوية بصرية",
      ],
      inlineReveal:
        "هذه الفقرة تدخل على امتداد السطر، من جهة بدايته، فتأتي من اليمين في العربية ومن اليسار في الإنجليزية.",
      splitHeading: "نصنع ما يُبنى… وما يُرى",
      linkedHeading: {
        before: "عنوان فيه رابط يبقى كاملًا: ",
        link: "الرئيسية",
      },
      pinHeading: "مسار أفقي مثبّت",
      pinCards: [
        {
          title: "الفكرة",
          body: "نبدأ بفهم ما تحتاجه مؤسستك وما يحتاجه جمهورها.",
        },
        {
          title: "البناء",
          body: "نصمم ونبني ونختبر على أجهزة حقيقية وشبكات بطيئة.",
        },
        {
          title: "الإطلاق",
          body: "ننشر ونتابع، وتبقى إدارة المحتوى بين يديك.",
        },
      ],
    },
    media: {
      heading: "الوسائط",
      intro:
        "صورة واحدة من المحتوى بكل نسبة، ومقطع الواجهة، والفيديو في المشغّل الخاص بالموقع. الصور تأتي من شبكة Sanity بالمقاس المناسب لكل شاشة، ولا يُحمَّل شيء من يوتيوب قبل الضغط على التشغيل.",
      images: "الصور بكل نسبة",
      heroClip: "مقطع الواجهة",
      showreelInline: "الفيديو داخل الصفحة",
      showreelDialog: "الفيديو في نافذة",
    },
    hero: {
      heading: "الواجهة",
      intro:
        "الجميع يرى الصورة الثابتة وحرف V المسطّح. في مستوى الحركة الكامل تتجمّع أوجه V من العمق بعد تحميل الصفحة، وتميل قليلًا مع مؤشر الفأرة، وتنفتح عند التمرير لتكشف ما خلفها. غيّر المستوى من مفتاح الحركة أدناه لترى الفرق.",
      eyebrow: "فيوتشر فيجن",
      title: "نصنع ما يُبنى… وما يُرى",
      body: "تقنية وإعلام لشركات ومؤسسات اليمن والخليج، من الفكرة حتى الإطلاق.",
    },
    art: {
      direction: "rtl",
      link: "افتح صفحة نظام الرسوم",
      heading: "نظام الرسوم",
      intro:
        "كل رسم هنا مبني بالكود من أوجه حرف V في الشعار. تراه في الاتجاهين وعلى الخلفيتين، والتسميات بلغة الصفحة، أما الرسم نفسه فلا ينعكس.",
      levelLabel: "مستوى الحركة للمعاينة",
      levelNote: "يعمل في هذه الصفحة فقط، ولا يغيّر اختيارك المحفوظ للموقع.",
      levels: { full: "كاملة", light: "خفيفة", still: "ثابتة" },
      directions: { ltr: "من اليسار إلى اليمين", rtl: "من اليمين إلى اليسار" },
      languages: { ar: "بالعربية", en: "بالإنجليزية" },
      marks: "العلامات",
      iconSheet: {
        heading: "الأيقونات الجديدة",
        note: "كل أيقونة بمقاسات استخدامها. الصف الأول بلون ما يُبنى والصفحات المشتركة، والصف الثاني بلون ما يُرى.",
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
      drawings: "الشعارات والمشاهد والإطارات",
      emblems: "شعارا القسمين",
      scenes: "مشاهد الخدمات",
      sceneNote: "المشهد كاملًا، ثم الجزء الذي يظهر في البطاقات.",
      strip: "شريط الخطوات",
      frames: "الإطارات والأرقام",
      tiles: "النقوش",
      maps: "خرائط الدول",
      statesHeading: "رسوم الحالات",
      pageStates: "الصفحات والقوائم الفارغة",
      smallStates: "نموذج التواصل والتحميل",
      assistant: "وجه المساعد",
      stateNotes: {
        "not-found": "صفحة غير موجودة: أوجه الشعار متباعدة عن أماكنها.",
        error: "خلل من جهتنا: انكسر طرف أحد الأوجه.",
        "empty-plate": "لا نتائج: مكان ينتظر مشروعًا.",
        sending: "أثناء إرسال الطلب، بجانب زر الإرسال.",
        sent: "وصل الطلب: اكتمل الشعار.",
        failed: "تعذّر الإرسال: وجه واحد خارج مكانه.",
        loader: "أثناء تحميل الفيديو.",
        "assistant-idle": "ينتظر سؤالك.",
        "assistant-listening": "يستمع إليك.",
        "assistant-thinking": "يفكّر في الرد.",
        "assistant-speaking": "يجيبك.",
      },
      brandHeading: "الشعار والأيقونات وصور المشاركة",
      lockups: "الشعار مع الاسم",
      lockupNotes: {
        horizontal: "أفقي",
        stacked: "عمودي",
        mark: "العلامة وحدها",
      },
      icons: "أيقونات الموقع",
      iconNotes: {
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
    sections: {
      colors: "الألوان",
      contrast: "أزواج التباين",
      type: "الخطوط والأحجام",
      spacing: "المسافات",
      facets: "زوايا حرف V",
      buttons: "الأزرار",
      links: "الروابط",
      content: "مكونات المحتوى",
      disclosure: "أسئلة قابلة للفتح",
      forms: "حقول النماذج",
      overlays: "النوافذ والقوائم",
      demoNumbers: "أرقام تجريبية للعرض فقط",
      states: "الحالات",
      disabled: "معطّل",
      focused: "مُركَّز",
      onLight: "على الفاتح",
      onDark: "على الداكن",
      built: "ما يُبنى",
      seen: "ما يُرى",
      fail: "لا يجتاز",
    },
  },
  en: {
    title: "Design system",
    intro:
      "Every color, typeface, space and component the site is built from, in both directions and on both tones. This page is a preview only and never ships to production.",
    sampleHeadline:
      "We build systems that keep working, and make work people remember long after they see it",
    sampleParagraph:
      "We work with companies and organizations in Yemen and the Gulf on websites, apps and systems, and on filming, editing and visual identity, from the first idea to launch.",
    buttonLabels: {
      primary: "Request a quote",
      secondary: "See our work",
      ghost: "About us",
    },
    field: {
      name: "Name",
      email: "Email",
      message: "Your message",
      service: "Service",
      consent: "I agree to be contacted about my request",
      errorRequired: "This field is required.",
      errorEmail: "Enter a valid email, like name@example.com.",
      description: "We reply within two working days.",
    },
    serviceOptions: [
      { id: "web", label: "Websites and apps" },
      { id: "video", label: "Filming and editing" },
      { id: "brand", label: "Visual identity" },
    ],
    card: {
      eyebrow: "Built",
      title: "A booking platform for a dental clinic in Sanaa",
      body: "A simpler booking flow on mobile, and a dashboard the team runs on its own.",
    },
    stats: { projects: 40, years: 8, clients: 25 },
    dialog: {
      trigger: "Open a dialog",
      title: "Demo dialog",
      body: "Focus stays inside until you close it with the close button or the Escape key.",
    },
    sheetTrigger: "Open the side sheet",
    menu: { trigger: "Menu", items: ["Home", "Our work", "Contact us"] },
    faq: [
      {
        question: "How long does a website take?",
        answer:
          "It depends on the size of the project. We set the timeline with you after the first meeting and keep to it.",
      },
      {
        question: "Do you work with organizations in Saudi Arabia?",
        answer:
          "Yes, we work remotely with companies and organizations in Saudi Arabia and the Gulf.",
      },
      {
        question: "Can I manage the content myself?",
        answer:
          "Yes, every piece of content on the site is managed from an easy dashboard.",
      },
    ],
    tableLabels: {
      block: "Context",
      background: "Background",
      table: "table",
      token: "Token",
      light: "Light",
      dark: "Dark",
      ratio: "Contrast",
      pass: "Result",
    },
    accent: { heading: "Accent", name: "Amber" },
    motion: {
      heading: "Motion",
      intro:
        "Every motion piece in place. Change the level with the switch to see the difference: full adds smooth scrolling and entries, light keeps small motion only, and still stops everything.",
      currentLevel: "Level now",
      revealItems: [
        "Websites and apps",
        "Systems and integrations",
        "Filming and editing",
        "Visual identity",
      ],
      inlineReveal:
        "This paragraph enters along the line, from its start side: from the left in English and from the right in Arabic.",
      splitHeading: "Built to work. Made to be seen.",
      linkedHeading: {
        before: "A heading with a link stays whole: ",
        link: "Home",
      },
      pinHeading: "A pinned horizontal track",
      pinCards: [
        {
          title: "The idea",
          body: "We start by understanding what your organization and its audience need.",
        },
        {
          title: "The build",
          body: "We design, build and test on real devices and slow networks.",
        },
        {
          title: "The launch",
          body: "We publish and follow up, and the content stays in your hands.",
        },
      ],
    },
    media: {
      heading: "Media",
      intro:
        "One content image at every ratio, the hero clip, and a video in the site's own player. Images come from Sanity's CDN at the right size for each screen, and nothing loads from YouTube until you press play.",
      images: "Images at every ratio",
      heroClip: "Hero clip",
      showreelInline: "Video in the page",
      showreelDialog: "Video in a dialog",
    },
    hero: {
      heading: "Hero",
      intro:
        "Everyone sees the still image and the flat V. At the full motion level, once the page has loaded, the V's facets assemble from depth, tilt a little with a mouse, and open apart as you scroll to reveal what is behind them. Change the level with the motion switch below to compare.",
      eyebrow: "Future Vision",
      title: "Built to work. Made to be seen.",
      body: "Tech and media for companies and organizations in Yemen and the Gulf, from the first idea to launch.",
    },
    art: {
      direction: "ltr",
      link: "Open the art system page",
      heading: "Art system",
      intro:
        "Every drawing here is built in code from the facets of the logo's V. Each one shows in both directions and on both tones. Labels follow the page language; the drawings never mirror.",
      levelLabel: "Motion level preview",
      levelNote: "Works on this page only. Your saved choice does not change.",
      levels: { full: "Full", light: "Light", still: "Still" },
      directions: { ltr: "Left to right", rtl: "Right to left" },
      languages: { ar: "Arabic", en: "English" },
      marks: "Marks",
      iconSheet: {
        heading: "The new icons",
        note: "Every icon at the sizes it is used at. The first row has the accent of Built and shared pages, the second the accent of Seen pages.",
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
      drawings: "Emblems, scenes and frames",
      emblems: "Door emblems",
      scenes: "Service scenes",
      sceneNote: "The full scene, then the crop that cards use.",
      strip: "Process strip",
      frames: "Frames and numbers",
      tiles: "Pattern tiles",
      maps: "Country maps",
      statesHeading: "State art",
      pageStates: "Pages and empty lists",
      smallStates: "Contact form and loading",
      assistant: "The assistant's face",
      stateNotes: {
        "not-found": "Page not found: the logo's facets rest off their places.",
        error: "A fault on our side: the tip of one facet broke off.",
        "empty-plate": "No results: a place waiting for a project.",
        sending: "While a request is on its way, beside the send button.",
        sent: "Request sent: the logo is whole again.",
        failed: "Sending failed: one facet is out of place.",
        loader: "While a video loads.",
        "assistant-idle": "Waiting for your question.",
        "assistant-listening": "Listening to you.",
        "assistant-thinking": "Working on the answer.",
        "assistant-speaking": "Answering you.",
      },
      brandHeading: "Logo, icons and share images",
      lockups: "Logo with the name",
      lockupNotes: {
        horizontal: "Beside the name",
        stacked: "Above the name",
        mark: "The mark alone",
      },
      icons: "App icons",
      iconNotes: {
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
    sections: {
      colors: "Color",
      contrast: "Contrast pairs",
      type: "Type",
      spacing: "Spacing",
      facets: "V facets",
      buttons: "Buttons",
      links: "Links",
      content: "Content blocks",
      disclosure: "Disclosure",
      forms: "Form fields",
      overlays: "Dialogs and menus",
      demoNumbers: "Demo numbers, for display only",
      states: "States",
      disabled: "Disabled",
      focused: "Focused",
      onLight: "On light",
      onDark: "On dark",
      built: "Built",
      seen: "Seen",
      fail: "Fails",
    },
  },
};
