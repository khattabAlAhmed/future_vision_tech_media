// The dashboard content of the Hosting and domains service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const hostingAndDomains = {
  title: ["الاستضافة وإدارة النطاقات", "Hosting and domains"],
  summary: [
    "نجهز استضافة المواقع والبريد ونديرها مع النطاقات وشهادات الأمان، للشركات والمؤسسات في اليمن والخليج. كل حساب يُسجل باسم شركتكم.",
    "We set up and manage hosting for sites and email, with domains and security certificates, for companies in Yemen and the Gulf. Every account is registered in your company's name.",
  ],
  deliverables: [
    [
      ["الاستضافة جاهزة", "Hosting, ready"],
      [
        "بإعدادات تناسب الموقع، وحساب باسم شركتكم.",
        "With settings that suit the site, in an account in your company's name.",
      ],
    ],
    [
      ["النطاق باسمكم", "The domain in your name"],
      [
        "مسجل باسم شركتكم، مع بيانات الدخول إليه.",
        "Registered to your company, with the login details.",
      ],
    ],
    [
      ["بريد العمل", "Work email"],
      [
        "عناوين بريد باسم النطاق للموظفين.",
        "Email addresses at your domain for your staff.",
      ],
    ],
    [
      ["شهادة الأمان", "The security certificate"],
      [
        "اتصال مشفر بين الزائر والموقع.",
        "An encrypted connection between the visitor and the site.",
      ],
    ],
    [
      ["النسخ الاحتياطي", "Backups"],
      [
        "حسب الجدول المتفق عليه، مع تجربة الاستعادة.",
        "On the agreed schedule, with a trial restore.",
      ],
    ],
    [
      ["ملف الحسابات", "The account file"],
      [
        "قائمة بكل حساب وتاريخ تجديده.",
        "A list of every account and its renewal date.",
      ],
    ],
  ],
  steps: [
    [
      ["مراجعة الوضع الحالي", "Reviewing what you have"],
      [
        "نراجع الموقع والنطاق والبريد، ومن يملك كل حساب.",
        "We review the site, the domain and the email, and who owns each account.",
      ],
    ],
    [
      ["اختيار الاستضافة", "Choosing the hosting"],
      [
        "نقترح ما يناسب حجم الموقع وعدد زواره، مع شرح السبب.",
        "We suggest what suits the size of the site and its visitors, and explain why.",
      ],
    ],
    [
      ["التجهيز", "The setup"],
      [
        "نجهز الخادم وشهادة الأمان والنسخ الاحتياطي.",
        "We set up the server, the security certificate and the backups.",
      ],
    ],
    [
      ["النقل", "The move"],
      [
        "ننقل الموقع والبريد في وقت نتفق عليه، ونتأكد من عملهما.",
        "We move the site and email at a time we agree on, and check that they work.",
      ],
    ],
    [
      ["الإدارة", "Management"],
      [
        "نتابع التحديثات والتجديد والنسخ حسب الاتفاق.",
        "We take care of updates, renewals and backups as agreed.",
      ],
    ],
  ],
  costFactors: [
    ["حجم الموقع وعدد زواره", "Size of the site and its visitors"],
    ["عدد عناوين البريد", "Number of email addresses"],
    ["عدد النطاقات", "Number of domains"],
    ["تكرار النسخ الاحتياطي", "How often backups are made"],
    ["نقل موقع قائم أو بداية جديدة", "Moving an existing site or starting new"],
    ["مستوى الإدارة المطلوب", "The level of management you want"],
  ],
  needs: [
    [
      "بيانات الاستضافة الحالية إن وُجدت",
      "Details of your current hosting, if any",
    ],
    ["صلاحية الدخول إلى النطاق", "Access to the domain"],
    ["قائمة بعناوين البريد", "A list of email addresses"],
    [
      "بيانات الشركة لتسجيل الحسابات",
      "Company details for registering the accounts",
    ],
    ["وقت مناسب للنقل", "A suitable time for the move"],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "إذا كان لديكم موظف تقني متفرغ، فقد يكفيكم حساب استضافة تديرونه بأنفسكم.",
      "If you have a full time technical employee, a hosting account you manage yourselves may be enough.",
    ],
    other: ["استضافة تديرونها", "Hosting you manage"],
    ours: ["استضافة نديرها", "hosting we manage"],
    rows: [
      [
        ["يناسب", "Good for"],
        ["شركة لديها موظف تقني", "A company with a technical employee"],
        [
          "شركة لا تريد متابعة الأمور التقنية",
          "A company that doesn't want technical tasks",
        ],
      ],
      [
        ["التحديثات", "Updates"],
        ["عليكم", "Done by you"],
        ["علينا، حسب الاتفاق", "Done by us, as agreed"],
      ],
      [
        ["النسخ الاحتياطي", "Backups"],
        ["حسب باقة الاستضافة", "As the hosting package allows"],
        [
          "بجدول مكتوب وتجربة استعادة",
          "A written schedule and a trial restore",
        ],
      ],
      [
        ["عند حدوث مشكلة", "When there is a problem"],
        ["تتواصلون مع مزود الاستضافة", "You contact the hosting provider"],
        ["نتابعها نحن مع المزود", "We follow it up with the provider"],
      ],
      [
        ["ملكية الحسابات", "Account ownership"],
        ["باسم شركتكم", "In your company's name"],
        ["باسم شركتكم أيضًا", "Also in your company's name"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل يتوقف الموقع أثناء النقل؟",
        "Does the site stop during the move?",
      ],
      answer: [
        "نجهز النسخة الجديدة ونجربها قبل تحويل النطاق، ونختار وقتًا تقل فيه الزيارات. وقد يحتاج وصول التحويل إلى كل الزوار إلى بعض الوقت.",
        "We prepare and test the new copy before switching the domain, and choose a time with few visits. The switch may take some time to reach every visitor.",
      ],
    },
    {
      market: "all",
      question: [
        "النطاق مسجل باسم شركة أخرى، ماذا نفعل؟",
        "Our domain is registered to another company. What do we do?",
      ],
      answer: [
        "نساعدكم في طلب نقله إلى اسمكم. يحتاج ذلك إلى موافقة المالك المسجل، لذلك نبدأ به أولًا.",
        "We help you ask for it to be moved to your name. This needs the registered owner's approval, so we start with it.",
      ],
    },
    {
      market: "all",
      question: ["أين توجد الخوادم؟", "Where are the servers?"],
      answer: [
        "نختار الموقع حسب مكان زواركم ومتطلبات عملكم، ونكتبه في عرض السعر.",
        "We choose the location by where your visitors are and what your work requires, and write it in the quote.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يمكننا الانتقال إلى مزود آخر لاحقًا؟",
        "Can we move to another provider later?",
      ],
      answer: [
        "نعم. الحسابات باسم شركتكم، ونسلمكم نسخة كاملة من الموقع عند الطلب.",
        "Yes. The accounts are in your company's name, and we give you a full copy of the site when you ask.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. هل يمكن تسجيل نطاق ‎.sa؟",
        "We are in Saudi Arabia. Can you register a .sa domain?",
      ],
      answer: [
        "نساعدكم في الطلب لدى مسجّل معتمد، ويُسجل النطاق باسم منشأتكم حسب شروطه. نعمل من اليمن عن بُعد.",
        "We help you apply through an accredited registrar, and the domain is registered to your business under its rules. We work remotely from Yemen.",
      ],
    },
  ],
};

export default hostingAndDomains;
