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
  accentTrial: { heading: string; amber: string; coral: string };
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
    accentTrial: {
      heading: "تجربة لون التمييز",
      amber: "كهرماني",
      coral: "مرجاني",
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
    accentTrial: { heading: "Accent trial", amber: "Amber", coral: "Coral" },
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
