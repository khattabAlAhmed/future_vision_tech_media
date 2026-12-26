// The dashboard content of the Custom systems page (spec 0023.5), from its approved
// prototype, as [Arabic, English]. Read by scripts/build-showcase.mjs.

const customSystems = {
  page: "custom-systems",
  deliverables: [
    [
      ["النظام ولوحة التحكم", "The system and its dashboard"],
      [
        "يعمل من المتصفح على الحاسوب والجوال، بالعربية والإنجليزية.",
        "It runs in the browser on computers and phones, in Arabic and English.",
      ],
    ],
    [
      ["الأدوار والصلاحيات", "Roles and permissions"],
      [
        "لكل موظف حساب يرى منه ما يخص عمله.",
        "Each employee has an account that shows what concerns their work.",
      ],
    ],
    [
      ["بياناتكم الحالية", "Your current data"],
      [
        "منقولة إلى النظام بعد مراجعتها معكم.",
        "Moved into the system after we review it with you.",
      ],
    ],
    [
      ["الملفات المصدرية والحسابات", "Source files and accounts"],
      [
        "باسم شركتكم عند انتهاء المشروع.",
        "In your company's name when the project ends.",
      ],
    ],
    [
      ["التدريب ودليل الاستخدام", "Training and a guide"],
      [
        "جلسة لكل دور ودليل مكتوب بالعربية.",
        "A session for each role and a written guide in Arabic.",
      ],
    ],
  ],
  steps: [
    [
      ["متابعة يوم عمل", "Following a working day"],
      [
        "نتابع مع فريقكم يوم عمل حقيقيًا ونسجل خطواته.",
        "We follow a real working day with your team and write down its steps.",
      ],
    ],
    [
      ["خريطة النظام", "The system's map"],
      [
        "نرسم الأجزاء والأدوار ومسار المعلومة لاعتمادها.",
        "We draw the parts, the roles and the path of the information for your approval.",
      ],
    ],
    [
      ["نموذج قابل للتجربة", "A prototype to try"],
      [
        "يجرب الموظفون الشاشات قبل البرمجة.",
        "Employees try the screens before any programming.",
      ],
    ],
    [
      ["البناء على دفعات", "Building in batches"],
      [
        "يصلكم جزء يعمل في كل دفعة، ونبدأ بالأهم.",
        "Each batch brings a part that works, starting with the most important.",
      ],
    ],
    [
      ["نقل البيانات والاختبار", "Moving data and testing"],
      [
        "ننقل ملفاتكم، ويعمل النظام بجانب الطريقة القديمة لفترة متفق عليها.",
        "We move your files, and the system runs beside the old way for an agreed period.",
      ],
    ],
    [
      ["التشغيل والمتابعة", "Going live and follow up"],
      [
        "ندرّب كل دور، ونتابع الاستخدام والأعطال.",
        "We train each role and follow usage and faults.",
      ],
    ],
  ],
  costFactors: [
    ["عدد الأجزاء والشاشات", "How many parts and screens"],
    ["عدد الأدوار وصلاحياتها", "How many roles and what each may do"],
    [
      "حجم البيانات الحالية وحالتها",
      "The size and condition of your current data",
    ],
    ["الربط بأنظمة أخرى", "Links to other systems"],
    ["التقارير المطلوبة", "The reports you need"],
    [
      "العمل دون إنترنت في الميدان أو الفروع",
      "Working without internet in the field or in branches",
    ],
  ],
  needs: [
    [
      "وصف ليوم عمل كامل كما يحدث الآن",
      "A description of a full working day as it happens now",
    ],
    [
      "النماذج الورقية وملفات Excel المستخدمة",
      "The paper forms and Excel files you use",
    ],
    [
      "قائمة بمستخدمي النظام وأدوارهم",
      "A list of the system's users and their roles",
    ],
    [
      "أمثلة على التقارير التي تطلبها الإدارة",
      "Examples of the reports management asks for",
    ],
    [
      "بيانات الربط بالأنظمة الحالية، إن وجدت",
      "Details for connecting current systems, if you have any",
    ],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "نوصي بالبرنامج الجاهز إذا غطى معظم عملكم، ونوضح ذلك قبل بدء المشروع.",
      "We recommend ready made software when it covers most of your work, and we say so before the project starts.",
    ],
    other: ["برنامج جاهز", "Ready made software"],
    ours: ["نظام مخصص", "Custom system"],
    rows: [
      [
        ["يناسب", "Good for"],
        [
          "عملًا يشبه عمل معظم الشركات",
          "Work that looks like most companies' work",
        ],
        [
          "خطوات خاصة بكم لا يغطيها برنامج جاهز",
          "Steps of your own that no ready made software covers",
        ],
      ],
      [
        ["بدء الاستخدام", "Starting to use it"],
        ["خلال أيام", "Within days"],
        [
          "بعد التصميم والتطوير، على دفعات",
          "After design and development, in batches",
        ],
      ],
      [
        ["طريقة الدفع", "How you pay"],
        [
          "اشتراك مستمر، وغالبًا حسب عدد المستخدمين",
          "An ongoing subscription, often per user",
        ],
        [
          "تكلفة بناء، ثم استضافة ومتابعة",
          "A cost to build, then hosting and follow up",
        ],
      ],
      [
        ["التعديل", "Changes"],
        ["ضمن ما يتيحه البرنامج", "Within what the software allows"],
        [
          "حسب حاجتكم وبنطاق عمل مكتوب",
          "To your needs, under a written scope of work",
        ],
      ],
      [
        ["مكان البيانات", "Where the data is"],
        ["لدى الشركة المزوّدة", "With the software company"],
        ["في استضافة باسم شركتكم", "On hosting in your company's name"],
      ],
      [
        ["الربط بأنظمة أخرى", "Links to other systems"],
        ["بما يدعمه البرنامج", "What the software supports"],
        ["بكل نظام يوفر واجهة ربط", "Any system that offers a way to connect"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل يعمل النظام على الجوال؟",
        "Does the system work on phones?",
      ],
      answer: [
        "نعم، من متصفح الجوال. نبني تطبيقًا مستقلًا إذا احتاج فريقكم إلى الإشعارات أو العمل في الميدان دون إنترنت.",
        "Yes, in the phone's browser. We build a separate app if your team needs notifications or works in the field without internet.",
      ],
    },
    {
      market: "all",
      question: ["هل يعمل دون إنترنت؟", "Does it work without internet?"],
      answer: [
        "يمكن ذلك لأجزاء محددة مثل التسجيل في الميدان، ثم تُرسل البيانات عند عودة الاتصال. نحدد هذه الأجزاء في نطاق العمل.",
        "It can for certain parts, such as registering people in the field. The data is sent when the connection returns. We set these parts in the scope of work.",
      ],
    },
    {
      market: "all",
      question: [
        "هل نستطيع البدء بجزء صغير؟",
        "Can we start with a small part?",
      ],
      answer: [
        "نعم. نبدأ بالجزء الذي يوفر أكثر الوقت، ثم نضيف الأجزاء الأخرى بنطاق عمل مكتوب.",
        "Yes. We start with the part that saves the most time, then add the others under a written scope of work.",
      ],
    },
    {
      market: "all",
      question: ["أين تُحفظ بياناتنا؟", "Where is our data kept?"],
      answer: [
        "في استضافة باسم شركتكم. نكتب موقعها ومواعيد النسخ الاحتياطي ومن يصل إليها في نطاق العمل.",
        "On hosting in your company's name. We write its location, the backup times and who can reach it in the scope of work.",
      ],
    },
    {
      market: "all",
      question: ["كم يستغرق بناء النظام؟", "How long does it take to build?"],
      answer: [
        "تعتمد المدة على عدد الأجزاء والأدوار وحالة بياناتكم. نكتب الجدول الزمني قبل البدء، ونسلّم على دفعات.",
        "It depends on the number of parts and roles and the state of your data. We write the timeline before we start and deliver in batches.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يرتبط بالفوترة الإلكترونية في السعودية؟",
        "Does it connect to electronic invoicing in Saudi Arabia?",
      ],
      answer: [
        "يمكن ربطه بمنصة فاتورة. تشمل الدفعة 25 من تجاوزت إيراداته الخاضعة للضريبة 187,500 ريال في أي سنة من 2022 إلى 2025، وموعد ربطها 1 فبراير 2027.",
        "It can be connected to the Fatoora platform. Wave 25 covers businesses with taxable revenue above SAR 187,500 in any year from 2022 to 2025, and they must connect by February 1, 2027.",
      ],
    },
    {
      market: "all",
      question: ["من يملك النظام؟", "Who owns the system?"],
      answer: [
        "أنتم. الحسابات والملفات المصدرية باسم شركتكم.",
        "You do. The accounts and source files are in your company's name.",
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

export default customSystems;
