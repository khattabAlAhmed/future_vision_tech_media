// The dashboard content of the Systems integration service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const integrations = {
  title: ["ربط الأنظمة", "Systems integration"],
  summary: [
    "نربط المواقع والمتاجر بأنظمة الدفع والمحاسبة والشحن والرسائل، للشركات والمؤسسات في اليمن والخليج. تستلمون ربطًا يعمل، مع توثيق وتنبيه عند التعطل.",
    "We connect sites and stores to payment, accounting, shipping and messaging systems, for companies in Yemen and the Gulf. You receive a working connection with documentation and alerts.",
  ],
  deliverables: [
    [
      ["الربط جاهزًا", "The working connection"],
      [
        "يعمل بين الأنظمة المكتوبة في نطاق العمل.",
        "Running between the systems named in the scope.",
      ],
    ],
    [
      ["سجل العمليات", "A record of transfers"],
      [
        "ما انتقل ومتى، وما لم ينتقل وسببه.",
        "What moved and when, and what didn't and why.",
      ],
    ],
    [
      ["تنبيه عند التعطل", "Alerts"],
      [
        "رسالة إلى الشخص المسؤول عندما يتوقف النقل.",
        "A message to the person in charge when a transfer stops.",
      ],
    ],
    [
      ["التوثيق", "Documentation"],
      [
        "شرح لكل ربط وإعداداته، يفهمه أي مبرمج يعمل معكم لاحقًا.",
        "A description of each connection and its settings, for any developer who works with you later.",
      ],
    ],
    [
      ["بيئة الاختبار", "The test environment"],
      [
        "لتجربة أي تعديل قبل تطبيقه.",
        "For trying any change before it goes live.",
      ],
    ],
    [
      ["الحسابات والمفاتيح", "Accounts and keys"],
      ["مسجلة باسم شركتكم.", "Registered in your company's name."],
    ],
  ],
  steps: [
    [
      ["حصر الأنظمة", "Listing the systems"],
      [
        "نسجل الأنظمة التي تستخدمونها، والبيانات التي تُنقل بينها الآن يدويًا.",
        "We list the systems you use, and the data now moved between them by hand.",
      ],
    ],
    [
      ["خطة النقل", "The transfer plan"],
      [
        "نحدد البيانات التي تنتقل واتجاهها ووقتها، وتعتمدون الخطة.",
        "We set which data moves, in which direction and when, and you approve the plan.",
      ],
    ],
    [
      ["الربط", "The connection"],
      [
        "نبرمج الربط على بيئة اختبار، بعيدًا عن بياناتكم الفعلية.",
        "We build the connection in a test environment, away from your real data.",
      ],
    ],
    [
      ["الاختبار", "Testing"],
      [
        "نجرب الحالات المعتادة وحالات الخطأ، ونراجع النتائج معكم.",
        "We try the usual cases and the error cases, and review the results with you.",
      ],
    ],
    [
      ["التشغيل", "Going live"],
      [
        "ننقل الربط إلى الأنظمة الفعلية، ونتابعه في الفترة المتفق عليها.",
        "We move the connection to the real systems, and follow it for the agreed period.",
      ],
    ],
  ],
  costFactors: [
    ["عدد الأنظمة", "Number of systems"],
    ["وجود واجهة برمجية في كل نظام", "Whether each system has an API"],
    ["نقل في اتجاه واحد أو اتجاهين", "Transfer one way or both ways"],
    ["كمية البيانات وتكرار النقل", "Amount of data and how often it moves"],
    ["بيانات قديمة تحتاج إلى نقل", "Old data that has to be moved"],
    ["مدة المتابعة بعد التشغيل", "Length of follow up after going live"],
  ],
  needs: [
    ["قائمة بالأنظمة التي تستخدمونها", "A list of the systems you use"],
    ["حساب اختبار من كل مزود", "A test account from each provider"],
    ["أمثلة على البيانات", "Examples of the data"],
    ["موظف يعرف سير العمل اليومي", "An employee who knows the daily work"],
    ["موافقة مزود النظام عند الحاجة", "The provider's approval when required"],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "إذا كانت العمليات قليلة، فقد يكفي نقل ملف مرة في اليوم. نخبركم بذلك قبل بدء العمل.",
      "If you have few transactions, moving one file a day may be enough. We tell you so before the work begins.",
    ],
    other: ["إدخال يدوي", "Manual entry"],
    ours: ["ربط آلي", "automatic connection"],
    rows: [
      [
        ["يناسب", "Good for"],
        [
          "عددًا قليلًا من العمليات في اليوم",
          "A small number of transactions a day",
        ],
        ["طلبات وفواتير يومية كثيرة", "Many daily orders and invoices"],
      ],
      [
        ["وقت الموظفين", "Staff time"],
        [
          "إدخال المعلومة نفسها في كل نظام",
          "Entering the same details in each system",
        ],
        [
          "مراجعة الحالات التي تحتاج إلى قرار",
          "Reviewing the cases that need a decision",
        ],
      ],
      [
        ["الأخطاء", "Errors"],
        ["تظهر عند المراجعة", "Found at review time"],
        ["تُسجل ويصل تنبيه بها", "Recorded, with an alert sent"],
      ],
      [
        ["وصول المعلومة", "When data arrives"],
        ["بعد إدخالها", "After it is entered"],
        ["حسب الجدول المتفق عليه", "On the agreed schedule"],
      ],
      [
        ["البداية", "Getting started"],
        ["لا تحتاج إلى إعداد", "No setup needed"],
        [
          "تحتاج إلى دراسة وبرمجة واختبار",
          "Needs study, development and testing",
        ],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "ما الأنظمة التي يمكن ربطها؟",
        "Which systems can be connected?",
      ],
      answer: [
        "كل نظام يوفر واجهة برمجية أو يسمح بتصدير البيانات. نراجع أنظمتكم أولًا، ونكتب ما يمكن ربطه وما لا يمكن.",
        "Any system that offers an API or allows data to be exported. We review your systems first, and write down what can be connected and what can't.",
      ],
    },
    {
      market: "all",
      question: [
        "نستخدم نظام محاسبة قديمًا، هل يمكن ربطه؟",
        "We use an old accounting system. Can it be connected?",
      ],
      answer: [
        "يعتمد ذلك على إمكانية الوصول إلى بياناته. إذا تعذر الربط المباشر، نقترح نقل ملف بموعد ثابت.",
        "It depends on whether its data can be reached. If a direct connection isn't possible, we suggest moving a file at a fixed time.",
      ],
    },
    {
      market: "all",
      question: [
        "ماذا يحدث إذا توقف أحد الأنظمة؟",
        "What happens if one of the systems stops?",
      ],
      answer: [
        "تُحفظ العمليات التي لم تنتقل، ويصل تنبيه، ثم يعاد نقلها بعد عودة النظام.",
        "The transactions that didn't move are kept, an alert is sent, and they are moved again once the system is back.",
      ],
    },
    {
      market: "all",
      question: [
        "هل تطلعون على بيانات عملائنا؟",
        "Do you see our customers' data?",
      ],
      answer: [
        "نعمل ببيانات اختبار في أغلب المراحل. وعند الحاجة إلى البيانات الفعلية، نتفق معكم على الصلاحية ومدتها كتابةً.",
        "We work with test data in most stages. When the real data is needed, we agree with you in writing on the access and how long it lasts.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف نعمل معكم؟",
        "We are in Saudi Arabia. How do we work together?",
      ],
      answer: [
        "نعمل من اليمن عن بُعد، باجتماعات بالفيديو ومسؤول واحد عن مشروعكم. وتبقى حسابات مزودي الخدمات باسم شركتكم.",
        "We work remotely from Yemen, with video meetings and one person in charge of your project. The provider accounts stay in your company's name.",
      ],
    },
  ],
};

export default integrations;
