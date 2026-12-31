// The dashboard content of the UI and UX design service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const uiUxDesign = {
  title: ["تصميم الواجهات وتجربة المستخدم", "UI and UX design"],
  summary: [
    "نصمم شاشات المواقع والتطبيقات والأنظمة للشركات والمؤسسات في اليمن والخليج، بالعربية والإنجليزية. تستلمون نموذجًا يمكن تجربته على الجوال، وملفات جاهزة للبرمجة.",
    "We design screens for sites, apps and systems, in Arabic and English, for companies in Yemen and the Gulf. You receive a prototype to try on a phone, and files ready for development.",
  ],
  deliverables: [
    [
      ["خريطة الشاشات", "A map of the screens"],
      [
        "كل شاشة ومكانها في مسار المستخدم.",
        "Every screen and its place in the user's path.",
      ],
    ],
    [
      ["نموذج للتجربة", "A prototype to try"],
      [
        "رابط يفتح على الجوال، ويمكن الضغط على أزراره.",
        "A link that opens on a phone, with buttons that can be pressed.",
      ],
    ],
    [
      ["التصميم النهائي", "The final design"],
      [
        "كل الشاشات، مع حالات الخطأ والانتظار والصفحات الفارغة.",
        "Every screen, with its error, loading and empty states.",
      ],
    ],
    [
      ["مكتبة المكونات", "A component library"],
      [
        "الأزرار والحقول والقوائم وقواعد استخدامها، لإضافة شاشات جديدة لاحقًا.",
        "Buttons, fields and menus with rules for using them, so new screens can be added later.",
      ],
    ],
    [
      ["النسختان العربية والإنجليزية", "Arabic and English versions"],
      [
        "تخطيط من اليمين وتخطيط من اليسار لكل شاشة.",
        "A right to left and a left to right layout for each screen.",
      ],
    ],
    [
      ["الملفات الأصلية", "The source files"],
      [
        "ملفات التصميم في حساب باسم شركتكم.",
        "The design files, in an account in your company's name.",
      ],
    ],
  ],
  steps: [
    [
      ["فهم المطلوب", "Understanding"],
      [
        "نتعرف على المستخدمين وما يريدون إنجازه، ونراجع ما لديكم الآن.",
        "We learn who the users are and what they want to do, and review what you have now.",
      ],
    ],
    [
      ["ترتيب الشاشات", "Arranging the screens"],
      [
        "نرسم مسار المستخدم والشاشات التي يمر بها، وتعتمدونها.",
        "We draw the user's path and the screens along it, and you approve them.",
      ],
    ],
    [
      ["النموذج الأولي", "The prototype"],
      [
        "نجهز شاشات بسيطة يمكن الضغط عليها، ونجربها مع أشخاص من جمهوركم.",
        "We prepare simple screens that can be clicked, and try them with people from your audience.",
      ],
    ],
    [
      ["التصميم", "The design"],
      [
        "نصمم الشاشات بألوان هويتكم وخطوطها، للجوال والكمبيوتر.",
        "We design the screens in the colors and type of your identity, for phone and computer.",
      ],
    ],
    [
      ["التسليم", "Handover"],
      [
        "نسلم الملفات والمكونات، ونجيب عن أسئلة المبرمجين أثناء التنفيذ.",
        "We hand over the files and components, and answer the developers' questions as they build.",
      ],
    ],
  ],
  costFactors: [
    ["عدد الشاشات", "Number of screens"],
    ["جوال أو كمبيوتر أو كلاهما", "Phone, computer or both"],
    ["لغة واحدة أو لغتان", "One language or two"],
    ["أنواع المستخدمين", "Types of users"],
    ["وجود هوية بصرية جاهزة", "Whether you have a visual identity"],
    ["عدد جولات التجربة مع المستخدمين", "Rounds of testing with users"],
  ],
  needs: [
    [
      "وصف مختصر للمشروع وهدفه",
      "A short description of the project and its goal",
    ],
    ["أمثلة على شاشات تعجبكم", "Examples of screens you like"],
    ["الشعار وملفات الهوية", "The logo and identity files"],
    ["النصوص الأساسية", "The main texts"],
    ["أشخاص نجرب معهم النموذج", "People we can try the prototype with"],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "إذا كان مشروعكم صفحة تعريفية بسيطة، فقد يكفي قالب جاهز. نخبركم بذلك قبل بدء العمل.",
      "If your project is a simple company page, a ready template may be enough. We tell you so before the work begins.",
    ],
    other: ["قالب جاهز", "Ready template"],
    ours: ["تصميم خاص", "custom design"],
    rows: [
      [
        ["يناسب", "Good for"],
        [
          "موقعًا تعريفيًا بعدد قليل من الصفحات",
          "A company site with a few pages",
        ],
        [
          "تطبيقًا أو نظامًا فيه خطوات وحسابات",
          "An app or system with steps and accounts",
        ],
      ],
      [
        ["بداية العمل", "Getting started"],
        ["أسرع، لأن الشاشات موجودة", "Faster, because the screens exist"],
        [
          "تبدأ بدراسة المستخدمين والشاشات",
          "Starts with studying the users and screens",
        ],
      ],
      [
        ["العربية", "Arabic"],
        [
          "تحتاج في الغالب إلى مراجعة وتعديل",
          "Usually needs review and changes",
        ],
        [
          "القراءة من اليمين من أول شاشة",
          "Right to left from the first screen",
        ],
      ],
      [
        ["إضافة شاشة", "Adding a screen"],
        ["حسب ما يسمح به القالب", "As far as the template allows"],
        ["من مكتبة المكونات نفسها", "From the same component library"],
      ],
      [
        ["الشكل", "The look"],
        ["قد يظهر لدى شركات أخرى", "May appear at other companies"],
        ["مبني على هويتكم", "Built on your identity"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل تبرمجون التصميم أيضًا؟",
        "Do you also develop the design?",
      ],
      answer: [
        "نعم، يمكن أن ينفذه فريقنا كموقع أو تطبيق. ويمكنكم أيضًا تسليم الملفات إلى فريقكم.",
        "Yes, our team can build it as a site or an app. You can also give the files to your own team.",
      ],
    },
    {
      market: "all",
      question: [
        "لدينا تطبيق يعمل الآن، هل يمكن تحسينه؟",
        "We have an app running now. Can you improve it?",
      ],
      answer: [
        "نعم. نبدأ بمراجعة الشاشات الحالية وملاحظات المستخدمين، ثم نقترح ما يُعدّل أولًا.",
        "Yes. We start by reviewing the current screens and the users' notes, then suggest what to change first.",
      ],
    },
    {
      market: "all",
      question: ["كم يستغرق العمل؟", "How long does it take?"],
      answer: [
        "يعتمد ذلك على عدد الشاشات وسرعة الاعتماد. نكتب المواعيد في نطاق العمل قبل البدء.",
        "It depends on the number of screens and how quickly they are approved. We write the dates in the scope before we start.",
      ],
    },
    {
      market: "all",
      question: [
        "كم مرة يمكن طلب التعديل؟",
        "How many times can we ask for changes?",
      ],
      answer: [
        "نكتب عدد جولات التعديل في نطاق العمل، ويكون الاعتماد بعد كل مرحلة.",
        "We write the number of revision rounds in the scope, and you approve the work after each stage.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف نعمل معكم؟",
        "We are in Saudi Arabia. How do we work together?",
      ],
      answer: [
        "نعمل من اليمن عن بُعد، باجتماعات بالفيديو ومسؤول واحد عن مشروعكم. وتراجعون الشاشات من رابط واحد في كل مرحلة.",
        "We work remotely from Yemen, with video meetings and one person in charge of your project. You review the screens from one link at every stage.",
      ],
    },
  ],
};

export default uiUxDesign;
