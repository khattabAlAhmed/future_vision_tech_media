import type { Locale } from "@/lib/i18n/editions";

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
  sections: {
    colors: string;
    contrast: string;
    type: string;
    spacing: string;
    facets: string;
    buttons: string;
    links: string;
    glyphs: string;
    art: string;
    artScenes: string;
    artCrop: string;
    artMarks: string;
    artFrames: string;
    artTiles: string;
    maps: string;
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
    sections: {
      colors: "الألوان",
      contrast: "أزواج التباين",
      type: "الخطوط والأحجام",
      spacing: "المسافات",
      facets: "زوايا حرف V",
      buttons: "الأزرار",
      links: "الروابط",
      glyphs: "الرموز المرسومة",
      art: "نظام الرسوم",
      artScenes: "مشهد كامل",
      artCrop: "قصّة البطاقة",
      artMarks: "العلامات",
      artFrames: "الإطارات والأرقام",
      artTiles: "النقوش",
      maps: "خرائط الدول",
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
    sections: {
      colors: "Color",
      contrast: "Contrast pairs",
      type: "Type",
      spacing: "Spacing",
      facets: "V facets",
      buttons: "Buttons",
      links: "Links",
      glyphs: "Brand glyphs",
      art: "Art system",
      artScenes: "Full scene",
      artCrop: "Card crop",
      artMarks: "Marks",
      artFrames: "Frames and numbers",
      artTiles: "Pattern tiles",
      maps: "Country maps",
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
