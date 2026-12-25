import type { Dictionary } from "../dictionary";
import { formatList, formatNumber, isolateLtr } from "../format";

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
      pages: {
        home: "الرئيسية",
        built: "ما يُبنى: الخدمات التقنية",
        seen: "ما يُرى: الخدمات الإعلامية",
        work: "أعمالنا",
        about: "من نحن",
        contact: "تواصل معنا",
        gulf: "العمل مع عملاء الخليج",
      },
      sections: { services: "الخدمات", work: "الأعمال" },
      receives: (items) => `ما يستلمه العميل: ${items.join("؛ ")}.`,
      costFactors: (items) => `ما يحدد التكلفة: ${items.join("؛ ")}.`,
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
  art: {
    emblem: {
      caption: "زوايا حرف V في شعارنا",
      facets: {
        leftOuter: "الوجه الأيسر الخارجي",
        leftInner: "الوجه الأيسر الداخلي",
        rightInner: "الوجه الأيمن الداخلي",
        rightOuter: "الوجه الأيمن الخارجي",
      },
      edges: "زوايا الحواف من الخط الأفقي",
    },
    states: { sent: "أُرسل الطلب" },
    map: {
      label: (country) => `خريطة ${country} وأهم المدن`,
      cities: "أهم المدن",
      localTime: "التوقيت المحلي",
      studio: "الاستوديو",
    },
  },
  ui: {
    skipToContent: "انتقل إلى المحتوى",
    close: "إغلاق",
    opensInNewTab: "(يفتح في تبويب جديد)",
    required: "مطلوب",
    errorPage: {
      title: "حدث خلل من جهتنا",
      body: "تعذّر عرض هذه الصفحة. أعد المحاولة، وإن تكرّر الخلل فعُد إلينا بعد قليل.",
      retry: "أعد المحاولة",
      home: "العودة إلى الرئيسية",
    },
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
    landmarks: {
      pause: "إيقاف حركة المشهد",
      play: "تشغيل حركة المشهد",
      label: "معالم المشهد",
      picture: (names) =>
        `شعار فيوتشر فيجن فوق مشهد رقمي فيه ${formatList("ar", names)}`,
      places: {
        sanaa: { name: "صنعاء القديمة", region: "صنعاء" },
        shibam: { name: "أبراج شبام الطينية", region: "حضرموت" },
        hajar: { name: "دار الحجر", region: "وادي ظهر" },
        marib: { name: "عرش بلقيس", region: "مأرب" },
        aden: { name: "قلعة صيرة", region: "عدن" },
        socotra: { name: "أشجار دم الأخوين", region: "سقطرى" },
        riyadh: { name: "الرياض", region: "منطقة الرياض" },
        asir: { name: "رجال ألمع", region: "عسير" },
        alula: { name: "الحِجر", region: "العُلا" },
        diriyah: { name: "حي الطريف", region: "الدرعية" },
        jeddah: { name: "جدة التاريخية", region: "جدة" },
        ahsa: { name: "نخيل الأحساء", region: "الأحساء" },
      },
    },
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
    home: {
      doors: "بابان، واستوديو واحد",
      doorServices: (door) => `خدمات ${door}`,
      work: "أعمال مختارة",
      allWork: "شاهد كل أعمالنا",
      testimonials: "ماذا يقول عملاؤنا",
      showreel: "الشريط التعريفي",
      quoteMessage: "مرحبًا فيوتشر فيجن، أرغب في عرض سعر لمشروع.",
    },
    gulf: {
      title: "العمل مع عملاء الخليج",
      description:
        "كيف تعمل فيوتشر فيجن مع الشركات في السعودية والخليج: الاتفاق، والدفع على مراحل، وساعات الاجتماعات، ووقت الرد، والعمل عن بُعد.",
      eyebrow: "لعملاء الخليج",
      topics: "ما الذي تتوقعه",
      quoteMessage: "مرحبًا فيوتشر فيجن، أنا من الخليج وأود عرض سعر لمشروع.",
      invite: {
        heading: "العمل معنا من الخليج",
        link: "كيف نعمل مع عملاء الخليج",
      },
    },
    contact: {
      title: "تواصل معنا",
      description:
        "تحدّث مع فيوتشر فيجن عن مشروعك التقني أو الإعلامي: واتساب أو البريد أو نموذج قصير. نرد عليك بعرض سعر مُعدّ لمشروعك.",
      eyebrow: "اطلب عرض سعر",
      intro:
        "أخبرنا بما تبنيه أو بما تريد أن يراه الناس. يقرأ كل طلب شخصٌ من الفريق ويرد عليه.",
      channels: "تحدّث معنا مباشرة",
      whatsapp: "واتساب",
      whatsappHint: "أسرع طريقة للوصول إلينا.",
      email: "البريد الإلكتروني",
      emailHint: "للتفاصيل والملفات والطلبات الطويلة.",
      whatsappMessage: "مرحبًا فيوتشر فيجن، أود التحدث عن مشروع.",
      form: "أو أرسل طلبًا",
      formIntro: "الحقول المعلّمة بـ * مطلوبة.",
      fields: {
        name: "اسمك",
        email: "البريد الإلكتروني",
        phone: "الهاتف أو واتساب",
        phoneHint: "مع رمز الدولة، مثل ‎+967 أو ‎+966.",
        contactHint: "اكتب بريدًا إلكترونيًا أو رقم هاتف، أو كليهما.",
        company: "الشركة أو الجهة",
        optional: "اختياري",
        interest: "ماذا تحتاج؟",
        message: "حدّثنا عن المشروع",
        messageHint: "ما هو، ولمن، ومتى تحتاجه.",
        consent:
          "أوافق على أن تتواصل معي فيوتشر فيجن بشأن هذا الطلب. نستخدم هذه البيانات لهذا الطلب فقط.",
      },
      interests: {
        built: "تقنية",
        seen: "إعلام",
        both: "تقنية وإعلام",
        unsure: "لم أحدد بعد",
      },
      errors: {
        name: {
          required: "اكتب اسمك.",
          tooShort: "اكتب حرفين على الأقل.",
          tooLong: "اجعل الاسم أقل من 80 حرفًا.",
        },
        contact: "اكتب بريدًا إلكترونيًا أو رقم هاتف لنرد عليك.",
        email: "اكتب بريدًا مثل name@example.com.",
        phone: "اكتب رقم هاتف مع رمز الدولة، من 8 إلى 15 رقمًا.",
        company: "اجعل الاسم أقل من 120 حرفًا.",
        interest: "اختر ما تحتاجه.",
        message: {
          required: "حدّثنا قليلًا عن المشروع.",
          tooShort: "اكتب 20 حرفًا على الأقل لنفهم المشروع.",
          tooLong: "اجعل الرسالة أقل من 2000 حرف.",
        },
        consent: "وافق على التواصل معك لنتمكن من الرد.",
        summary: "بعض الحقول تحتاج إلى مراجعة. راجع الرسالة تحت كل حقل.",
      },
      submit: "أرسل الطلب",
      sending: "جارٍ الإرسال…",
      sent: {
        title: "شكرًا لك، وصلنا طلبك.",
        text: "سيرد عليك شخص من الفريق قريبًا، عبر البريد أو واتساب.",
        reference: "رقم طلبك",
        again: "أرسل طلبًا آخر",
      },
      failed: {
        limit:
          "وصلتنا عدة طلبات من هذا الاتصال خلال الساعة الماضية. تواصل معنا عبر واتساب أو البريد بدلًا من ذلك.",
        unavailable:
          "تعذّر إرسال طلبك الآن. تواصل معنا عبر واتساب أو البريد بدلًا من ذلك؛ لم يضع شيء مما كتبته.",
      },
      honeypot: "اترك هذا الحقل فارغًا",
    },
    about: {
      title: "من نحن",
      description:
        "فيوتشر فيجن، استوديو تقنية وإعلام من اليمن: قصتنا، وطريقة عملنا، والفريق، والالتزامات التي نكتبها.",
      since: (year) => `منذ ${year}`,
      story: "قصتنا",
      numbers: "بالأرقام",
      process: "طريقة عملنا",
      team: "الفريق",
      commitments: "التزاماتنا",
      commitmentsIntro: "وعود مكتوبة يمكنك أن تحاسبنا عليها.",
      quoteMessage: "مرحبًا فيوتشر فيجن، تعرّفت عليكم وأرغب في عرض سعر لمشروع.",
    },
    work: {
      title: "أعمالنا",
      description:
        "دراسات حالة من فيوتشر فيجن: التحدي، وما قمنا به، والنتيجة بأرقام حقيقية.",
      intro: "مشاريع مختارة، لكل منها التحدي وما قمنا به وما الذي تغيّر.",
      quoteMessage:
        "مرحبًا فيوتشر فيجن، اطّلعت على أعمالكم وأرغب في عرض سعر لمشروع.",
      filter: {
        label: "تصفية المشاريع",
        all: "الكل",
        sideLabel: "النوع",
        sectorLabel: "القطاع",
        // Arabic plural forms: one, two, three to ten, eleven and up.
        count: (count) => {
          if (count === 0) return "لا توجد مشاريع";
          if (count === 1) return "مشروع واحد";
          if (count === 2) return "مشروعان";
          if (count >= 3 && count <= 10) return `${number(count)} مشاريع`;
          return `${number(count)} مشروعًا`;
        },
        empty: "لا يوجد مشروع يطابق هذا الاختيار حتى الآن.",
        showAll: "عرض كل المشاريع",
      },
      caseStudy: {
        client: "العميل",
        year: "السنة",
        sectors: "القطاع",
        challenge: "التحدي",
        approach: "ما قمنا به",
        result: "النتيجة",
        metrics: "النتائج بالأرقام",
        gallery: "معرض الصور",
        services: "الخدمات في هذا المشروع",
        next: "المشروع التالي",
        quoteMessage: (title) =>
          `مرحبًا فيوتشر فيجن، اطّلعت على مشروع ${title} وأودّ الحصول على عرض سعر لمشروع مشابه.`,
      },
    },
    overview: {
      title: {
        built: "ما يُبنى: الخدمات التقنية",
        seen: "ما يُرى: الخدمات الإعلامية",
      },
      description: {
        built:
          "مواقع وتطبيقات ومتاجر إلكترونية ووكلاء ذكاء اصطناعي وأنظمة مخصّصة، تُبنى لتعمل من اليوم الأول وتستمر.",
        seen: "هوية بصرية وفيديو وموشن جرافيك وإدارة منصات وإعلانات، تُصنع لتُرى ممن يهمّك أن يراها.",
      },
      // Arabic plural forms: one, two, three to ten, eleven and up.
      count: (count) => {
        const n = number(count);
        if (count === 1) return "خدمة واحدة";
        if (count === 2) return "خدمتان";
        if (count >= 3 && count <= 10) return `${n} خدمات`;
        return `${n} خدمة`;
      },
      countNoun: (count) => (count >= 3 && count <= 10 ? "خدمات" : "خدمة"),
      servicesHeading: {
        built: "كل الخدمات التقنية",
        seen: "كل الخدمات الإعلامية",
      },
      otherDoor: "النصف الآخر من العمل",
      visit: {
        built: "اكتشف ما نبنيه",
        seen: "اكتشف ما نصنعه ليُرى",
      },
      quoteMessage: {
        built: "مرحبًا فيوتشر فيجن، أودّ الحصول على عرض سعر لمشروع تقني.",
        seen: "مرحبًا فيوتشر فيجن، أودّ الحصول على عرض سعر لمشروع إعلامي.",
      },
    },
    worlds: {
      layers: {
        interfaces: { name: "الواجهات", line: "ما يستخدمه الناس" },
        logic: { name: "المنطق", line: "ما يجعله يعمل" },
        ground: { name: "الأساس", line: "ما يعمل عليه" },
      },
      allWork: "كل الأعمال",
      built: {
        sheet: "اللوحة 01 / 02 · ما يُبنى",
        studioLine: "استوديو تقني",
        motto: "نصنع ما يُبنى",
        quote: "اطلب عرض سعر",
        seeSystem: "شاهد النظام",
        system: {
          name: "النظام",
          heading: "ثلاث طبقات، نظام واحد",
          lead: "كل خدمة في طبقة واحدة: ما يستخدمه الناس، وما يجعله يعمل، وما يعمل عليه.",
        },
        steps: { name: "المنهج", heading: "كيف نبني" },
        work: { name: "اللوحات", heading: "أعمال مختارة" },
        closing: {
          heading: "عندك شيء تريد بناءه؟",
          text: "أخبرنا بما يجب أن يفعله، وسنرد عليك بعرض سعر مصمم لمشروعك.",
        },
        titleBlock: {
          label: "بيانات اللوحة",
          drawing: "الرسم",
          sheet: "اللوحة",
          sheetValue: "01 / 02",
          studio: "الاستوديو",
          basedIn: "المقر",
          scale: "المقياس",
        },
        serviceSheet: (index, layer) => `اللوحة ${index} · ${layer}`,
        sections: {
          overview: "نظرة عامة",
          specs: "المواصفات",
          deliverables: "ما تستلمه",
          relatedWork: "أعمال مرتبطة",
          faq: "أسئلة شائعة",
          other: "خدمات أخرى",
        },
      },
      seen: {
        reel: "البكرة 02 · ما يُرى",
        playShowreel: "شغّل العرض",
        playReel: "شغّل البكرة",
        chapters: {
          heading: "الفصول",
          lead: "كل خدمة إعلامية، فصلًا بعد فصل.",
        },
        chapter: (index) => `الفصل ${index}`,
        previous: "الفصل السابق",
        next: "الفصل التالي",
        nowShowing: "يُعرض الآن",
        steps: "كيف يُصنع الفيلم",
        closing: {
          heading: "عندك شيء تريد أن يُرى؟",
          text: "أخبرنا لمن هو، وسنرد عليك بعرض سعر مصمم لمشروعك.",
        },
        sections: {
          overview: "نظرة عامة",
          stills: "لقطات",
          credits: "الشارة",
          relatedFilms: "أفلام مرتبطة",
          faq: "أسئلة شائعة",
          other: "فصول أخرى",
        },
      },
    },
    side: { built: "تقنية", seen: "إعلام" },
    shell: {
      home: "الرئيسية",
      mainNav: "التنقل الرئيسي",
      sheetNav: "قائمة الموقع",
      footerNav: "روابط الموقع",
      nav: {
        built: "ما يُبنى",
        seen: "ما يُرى",
        work: "أعمالنا",
        about: "من نحن",
        contact: "تواصل معنا",
        gulf: "عملاء الخليج",
      },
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
