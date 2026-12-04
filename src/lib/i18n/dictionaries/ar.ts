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
  seo: {
    home: "الرئيسية",
    side: { built: "الخدمات التقنية", seen: "الخدمات الإعلامية" },
    llms: {
      pages: { home: "الرئيسية" },
      sections: { services: "الخدمات", work: "الأعمال" },
      founded: ({ name, year, city }) =>
        `تأسست ${name} عام ${year} في ${city}، اليمن.`,
      serves: (markets) => `تخدم ${markets.join(" و")}.`,
      // Label first, as in the proof line, so no noun has to agree with a number.
      numbers: (n) =>
        `المشاريع المنجزة: ${isolateLtr(`+${number(n.projects)}`)} · سنوات الخبرة: ${number(n.years)} · العملاء: ${number(n.clients)}.`,
      saudiVersion: "النسخة السعودية",
      email: "البريد الإلكتروني",
      whatsapp: "واتساب",
      phone: "الهاتف",
      sitemap: "خريطة الموقع",
    },
  },
  ui: {
    skipToContent: "انتقل إلى المحتوى",
    close: "إغلاق",
    opensInNewTab: "(يفتح في تبويب جديد)",
    required: "مطلوب",
    menu: "القائمة",
    theme: {
      label: "المظهر",
      toLight: "التبديل إلى المظهر الفاتح",
      toDark: "التبديل إلى المظهر الداكن",
    },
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
    video: {
      play: (title) => `تشغيل الفيديو: ${title}`,
      loading: "جارٍ تحميل الفيديو…",
      position: (elapsed, total) =>
        `${isolateLtr(elapsed)} من ${isolateLtr(total)}`,
      pause: "إيقاف مؤقت",
      mute: "كتم الصوت",
      unmute: "تشغيل الصوت",
      volume: "مستوى الصوت",
      seek: "موضع الفيديو",
      captionsOn: "إظهار الترجمة",
      captionsOff: "إخفاء الترجمة",
      fullscreen: "ملء الشاشة",
      exitFullscreen: "الخروج من ملء الشاشة",
      close: "إغلاق الفيديو",
      duration: (text) => `المدة ${isolateLtr(text)}`,
      unavailable: "لا يمكن تشغيل هذا الفيديو هنا الآن.",
      watchOnYouTube: "شاهده على يوتيوب",
    },
    heroClip: { pause: "إيقاف فيديو الخلفية", play: "تشغيل فيديو الخلفية" },
    service: {
      relatedWork: "أعمال مختارة",
      faq: "أسئلة شائعة",
      moreServices: {
        built: "خدمات تقنية أخرى",
        seen: "خدمات إعلامية أخرى",
      },
      translated: "مترجم",
      cta: {
        heading: "اطلب عرض سعر",
        text: "أخبرنا بما تحتاجه، وسنعود إليك بعرض سعر مُعدّ لمشروعك.",
        whatsapp: "راسلنا على واتساب",
        email: "راسلنا بالبريد الإلكتروني",
        message: (title) => `مرحبًا، أودّ الحصول على عرض سعر لخدمة ${title}.`,
      },
    },
    side: { built: "تقنية", seen: "إعلام" },
    shell: {
      home: "الرئيسية",
      mainNav: "التنقل الرئيسي",
      sheetNav: "قائمة الموقع",
      footerNav: "روابط الموقع",
      nav: {},
      door: {
        built: { name: "ما يُبنى", hint: "التقنية" },
        seen: { name: "ما يُرى", hint: "الإعلام" },
        open: (name) => `افتح قائمة ${name}`,
        viewAll: (name) => `كل خدمات ${name}`,
        chip: (name) => `${name}: الخدمات`,
      },
      columns: {
        built: "خدمات التقنية",
        seen: "خدمات الإعلام",
        company: "الشركة",
        contact: "تواصل معنا",
      },
      cta: {
        label: "اطلب عرض سعر",
        message: "مرحباً فيوتشر فيجن، أود طلب عرض سعر لمشروع.",
      },
      contact: { email: "البريد", phone: "الهاتف", whatsapp: "واتساب" },
      country: { ye: "اليمن" },
      progress: "تقدّم القراءة",
    },
  },
} satisfies Dictionary;
