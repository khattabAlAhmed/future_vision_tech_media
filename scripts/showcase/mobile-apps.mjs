// The dashboard content of the Mobile apps page (spec 0023.3), from its approved
// prototype, as [Arabic, English]. Read by scripts/build-showcase.mjs.

const mobileApps = {
  page: "mobile-apps",
  deliverables: [
    [
      ["التطبيق للنظامين", "The app for both systems"],
      [
        "iPhone وAndroid، بالعربية والإنجليزية.",
        "iPhone and Android, in Arabic and English.",
      ],
    ],
    [
      ["لوحة الإدارة", "The dashboard"],
      [
        "المحتوى والطلبات والإشعارات والمستخدمون، بصلاحيات حسب دور كل شخص.",
        "Content, requests, notifications and users, with access that fits each person's role.",
      ],
    ],
    [
      ["حسابات المتجرين", "Both store accounts"],
      [
        "باسم شركتكم، ومعها صفحة التطبيق في كل متجر.",
        "In your company's name, with the app's page on each store.",
      ],
    ],
    [
      ["الملفات المصدرية", "Source files"],
      [
        "ملفات البرمجة والتصميم كاملة عند انتهاء المشروع.",
        "All code and design files when the project ends.",
      ],
    ],
    [
      ["متابعة بعد الإطلاق", "Follow up after launch"],
      [
        "مدتها وما تشمله مكتوبان في نطاق العمل.",
        "How long it lasts and what it covers are written in the scope of work.",
      ],
    ],
  ],
  steps: [
    [
      ["جلسة الفهم", "Discovery session"],
      [
        "نحدد مستخدمي التطبيق وما يحتاجون إليه في كل زيارة.",
        "We define who uses the app and what they need on each visit.",
      ],
    ],
    [
      ["نطاق العمل", "Scope of work"],
      [
        "نكتب قائمة الشاشات والوظائف والجدول الزمني لاعتمادها.",
        "We write the list of screens, functions and dates for your approval.",
      ],
    ],
    [
      ["نموذج قابل للتجربة", "A prototype you can try"],
      [
        "تجربون تصميم الشاشات على هواتفكم قبل البرمجة.",
        "You try the designed screens on your own phones before any code.",
      ],
    ],
    [
      ["التطوير", "Development"],
      [
        "تصلكم نسخة تجريبية في مواعيد متفق عليها.",
        "A test version reaches you on agreed dates.",
      ],
    ],
    [
      ["الاختبار", "Testing"],
      [
        "نختبر على هواتف قديمة وحديثة، وعلى اتصال ضعيف ومقطوع.",
        "We test on old and new phones, on a weak connection and with none.",
      ],
    ],
    [
      ["النشر والمتابعة", "Release and follow up"],
      [
        "ننشر التطبيق في المتجرين، ونتابع الأعطال والتقييمات.",
        "We publish the app on both stores and follow crashes and reviews.",
      ],
    ],
  ],
  costFactors: [
    ["عدد الشاشات والوظائف", "How many screens and functions"],
    [
      "العمل دون إنترنت ومزامنة البيانات",
      "Working without internet and syncing data",
    ],
    [
      "حسابات المستخدمين والدفع داخل التطبيق",
      "User accounts and payment inside the app",
    ],
    ["الربط بأنظمتكم الحالية", "Links to your current systems"],
    ["الإشعارات والخرائط والكاميرا", "Notifications, maps and camera"],
    [
      "لوحة إدارة جديدة أو ربط بلوحة قائمة",
      "A new dashboard or a link to one you have",
    ],
  ],
  needs: [
    [
      "قائمة بما سيفعله المستخدم في التطبيق",
      "A list of what people will do in the app",
    ],
    [
      "السجل التجاري ورقم D-U-N-S لحسابات المتجرين",
      "The commercial registration and D-U-N-S number for the store accounts",
    ],
    ["الشعار وملفات الهوية", "Your logo and brand files"],
    [
      "بيانات الربط بأنظمتكم، إن وجدت",
      "Details for connecting your systems, if you have any",
    ],
    [
      "أشخاص من فريقكم يجربون النسخ الأولى",
      "People from your team to try the first versions",
    ],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "نوصي بالموقع حين يكفي عملكم، ونوضح ذلك قبل بدء المشروع.",
      "We recommend a website when it is enough for your work, and we say so before the project starts.",
    ],
    other: ["موقع للجوال", "Mobile website"],
    ours: ["تطبيق", "App"],
    rows: [
      [
        ["يناسب", "Good for"],
        [
          "معلومات يزورها العميل مرات قليلة",
          "Information a customer visits a few times",
        ],
        [
          "خدمة يعود إليها العميل كثيرًا",
          "A service customers come back to often",
        ],
      ],
      [
        ["الوصول إليه", "Getting to it"],
        [
          "يفتح من رابط أو من نتائج البحث",
          "Opens from a link or a search result",
        ],
        ["ينزّله العميل من المتجر", "The customer installs it from the store"],
      ],
      [
        ["العمل دون إنترنت", "Working without internet"],
        ["محدود", "Limited"],
        [
          "ممكن، مع حفظ البيانات على الهاتف",
          "Possible, with data saved on the phone",
        ],
      ],
      [
        ["الإشعارات", "Notifications"],
        [
          "متاحة في بعض المتصفحات وبشروط",
          "Available in some browsers, with conditions",
        ],
        [
          "تصل إلى الهاتف بعد موافقة المستخدم",
          "Reach the phone once the user agrees",
        ],
      ],
      [
        ["الكاميرا والموقع والبصمة", "Camera, location and fingerprint"],
        ["وصول جزئي", "Partial access"],
        ["وصول كامل بعد موافقة المستخدم", "Full access once the user agrees"],
      ],
      [
        ["التحديث", "Updates"],
        ["يظهر مباشرة", "Show at once"],
        ["يمر بمراجعة المتجر", "Go through the store's review"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل نحتاج إلى تطبيقين لنظامي iPhone وAndroid؟",
        "Do we need two apps, for iPhone and Android?",
      ],
      answer: [
        "لا. نكتب التطبيق مرة واحدة ويعمل على النظامين. نوصي بتطبيقين منفصلين فقط حين تتطلب الوظائف ذلك.",
        "No. We write the app once and it runs on both. We recommend two separate apps only when the functions call for it.",
      ],
    },
    {
      market: "all",
      question: ["ما الذي يعمل دون إنترنت؟", "What works without internet?"],
      answer: [
        "نحدد ذلك لكل تطبيق. يمكن عرض البيانات المحفوظة وتعبئة النماذج والحجز، ثم تُرسل لاحقًا. الدفع ومعرفة آخر المواعيد المتاحة يحتاجان إلى اتصال.",
        "We define this for each app. People can see saved data, fill in forms and book, and it is sent later. Payment and the latest available times need a connection.",
      ],
    },
    {
      market: "all",
      question: ["كم يستغرق تطوير التطبيق؟", "How long does an app take?"],
      answer: [
        "تعتمد المدة على عدد الشاشات والربط بأنظمتكم وجاهزية حسابات المتجرين. نكتب الجدول الزمني قبل البدء.",
        "It depends on the number of screens, the links to your systems and how ready the store accounts are. We write the dates before we start.",
      ],
    },
    {
      market: "all",
      question: [
        "هل تضمنون قبول التطبيق في المتجرين؟",
        "Do you guarantee the stores will accept the app?",
      ],
      answer: [
        "القرار عند Apple وGoogle. نتبع شروطهما ونجهز المتطلبات، ونعالج الملاحظات إن رُفضت نسخة.",
        "Apple and Google decide. We follow their rules, prepare the requirements and fix the notes if a version is rejected.",
      ],
    },
    {
      market: "ye",
      question: [
        "نحن شركة يمنية. هل نستطيع فتح حسابات المتجرين؟",
        "We are a Yemeni company. Can we open the store accounts?",
      ],
      answer: [
        "تدرج Google اليمن والسعودية ضمن الدول المدعومة لتسجيل المطورين. ونتحقق من متطلبات Apple لبلد تسجيل شركتكم قبل اعتماد نطاق العمل.",
        "Google lists Yemen and Saudi Arabia among the countries supported for developer registration. We check Apple's requirements for your country of registration before the scope of work is agreed.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن شركة سعودية. ماذا نحتاج لفتح حسابات المتجرين؟",
        "We are a Saudi company. What do we need to open the store accounts?",
      ],
      answer: [
        "حساب باسم الشركة في كل متجر، ويطلب ذلك رقم D-U-N-S وموقعًا إلكترونيًا يعمل وشخصًا مخوّلًا بالتوقيع. نجهز الخطوات معكم، ويبقى الحسابان باسم شركتكم.",
        "An account in the company's name on each store, which asks for a D-U-N-S number, a working website and a person with authority to sign. We prepare the steps with you, and both accounts stay in your company's name.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يمكن تحويل موقعنا إلى تطبيق؟",
        "Can you turn our website into an app?",
      ],
      answer: [
        "نعم، إذا أضاف التطبيق فائدة مثل الإشعارات أو العمل دون إنترنت. قد يرفض المتجر تطبيقًا يعرض الموقع فقط.",
        "Yes, if the app adds something useful, such as notifications or working without internet. A store may reject an app that only shows the website.",
      ],
    },
    {
      market: "all",
      question: [
        "من يملك التطبيق بعد التسليم؟",
        "Who owns the app after handover?",
      ],
      answer: [
        "أنتم. الحسابات والملفات المصدرية باسمكم.",
        "You do. The accounts and source files are in your name.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف نعمل معكم؟",
        "We are in Saudi Arabia. How do we work together?",
      ],
      answer: [
        "نعمل من اليمن عن بُعد: اجتماعات بالفيديو، ومسؤول مشروع واحد، ومتابعة على واتساب.",
        "We work remotely from Yemen: video meetings, one project manager and follow up on WhatsApp.",
      ],
    },
  ],
};

export default mobileApps;
