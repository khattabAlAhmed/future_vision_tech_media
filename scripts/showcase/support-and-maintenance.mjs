// The dashboard content of the Support and maintenance service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const supportAndMaintenance = {
  title: ["الدعم والصيانة", "Support and maintenance"],
  summary: [
    "نتابع مواقع الشركات والمؤسسات ومتاجرها وأنظمتها بعد إطلاقها: تحديثات وإصلاحات وتعديلات صغيرة، بعقد واضح. تستلمون تقريرًا بما أُنجز في كل فترة.",
    "We look after companies' sites, stores and systems after launch: updates, fixes and small changes, under a clear contract. You receive a report of what was done in each period.",
  ],
  deliverables: [
    [
      ["عقد مكتوب", "A written contract"],
      [
        "ما يشمله الدعم وما لا يشمله، وأوقات الرد.",
        "What support covers and doesn't, and the response times.",
      ],
    ],
    [
      ["تحديثات منتظمة", "Regular updates"],
      [
        "للنظام والإضافات، بعد أخذ نسخة احتياطية.",
        "For the system and its add ons, after taking a backup.",
      ],
    ],
    [
      ["إصلاح الأعطال", "Fixes"],
      [
        "حسب درجة العطل ووقت الرد المكتوب.",
        "By the level of the fault and the written response time.",
      ],
    ],
    [
      ["تعديلات صغيرة", "Small changes"],
      [
        "عدد ساعات متفق عليه في كل فترة.",
        "An agreed number of hours in each period.",
      ],
    ],
    [
      ["جهة تواصل واحدة", "One contact"],
      [
        "شخص يعرف موقعكم ويتابع طلباتكم.",
        "A person who knows your site and follows your requests.",
      ],
    ],
    [
      ["التقرير الدوري", "The regular report"],
      [
        "الطلبات المنجزة والساعات المستخدمة.",
        "The requests completed and the hours used.",
      ],
    ],
  ],
  steps: [
    [
      ["استلام الموقع", "Taking over the site"],
      [
        "نراجع الموقع أو النظام، ونسجل حالته قبل أن نبدأ.",
        "We review the site or system, and record its condition before we start.",
      ],
    ],
    [
      ["خطة الصيانة", "The maintenance plan"],
      [
        "نكتب ما يشمله العقد وأوقات الرد، وتعتمدونه.",
        "We write what the contract covers and the response times, and you approve it.",
      ],
    ],
    [
      ["التحديثات", "Updates"],
      [
        "نحدّث النظام والإضافات بعد تجربتها على نسخة منفصلة.",
        "We update the system and its add ons after trying them on a separate copy.",
      ],
    ],
    [
      ["الإصلاح والتعديل", "Fixes and changes"],
      [
        "نعالج الأعطال وننفذ التعديلات الصغيرة حسب أولويتها.",
        "We handle faults and make small changes in order of priority.",
      ],
    ],
    [
      ["التقرير", "The report"],
      [
        "نرسل ما أُنجز، وما ننصح به للفترة التالية.",
        "We send what was done, and what we advise for the next period.",
      ],
    ],
  ],
  costFactors: [
    ["نوع الموقع أو النظام وحجمه", "Type and size of the site or system"],
    ["حالته الحالية", "Its current condition"],
    ["أوقات الرد المطلوبة", "The response times you need"],
    ["عدد ساعات التعديل في الشهر", "Hours of changes a month"],
    ["من بنى الموقع، نحن أو غيرنا", "Whether we built it or someone else did"],
    ["مدة العقد", "Length of the contract"],
  ],
  needs: [
    ["صلاحية الدخول إلى الموقع والاستضافة", "Access to the site and hosting"],
    ["ملفات المشروع إن وُجدت", "The project files, if you have them"],
    ["قائمة بالمشكلات الحالية", "A list of current problems"],
    ["ساعات عملكم وأوقات الذروة", "Your working hours and busy times"],
    [
      "شخص واحد يرسل الطلبات ويعتمدها",
      "One person who sends and approves requests",
    ],
  ],
  comparison: {
    intro: [
      "إذا كان موقعكم بسيطًا ولا يتغير، فقد يكفيكم طلب الإصلاح عند الحاجة.",
      "If your site is simple and doesn't change, asking for a fix when you need it may be enough.",
    ],
    other: ["إصلاح عند الحاجة", "Fixes when needed"],
    ours: ["عقد صيانة", "a maintenance contract"],
    rows: [
      [
        ["يناسب", "Good for"],
        ["موقعًا بسيطًا قليل التغيير", "A simple site that rarely changes"],
        [
          "متجرًا أو نظامًا يعتمد عليه العمل",
          "A store or system the business relies on",
        ],
      ],
      [
        ["التحديثات", "Updates"],
        ["عند طلبكم", "When you ask"],
        ["بموعد منتظم", "On a regular date"],
      ],
      [
        ["وقت الرد", "Response time"],
        ["حسب توفر الفريق", "Depends on who is free"],
        ["مكتوب في العقد", "Written in the contract"],
      ],
      [
        ["معرفة الموقع", "Knowing the site"],
        ["مراجعة جديدة في كل مرة", "A new review every time"],
        [
          "فريق يعرفه ويحتفظ بسجله",
          "A team that knows it and keeps its record",
        ],
      ],
      [
        ["التكلفة", "Cost"],
        ["لكل طلب على حدة", "For each request"],
        ["ثابتة خلال مدة العقد", "Fixed for the contract's length"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل تدعمون موقعًا بنته شركة أخرى؟",
        "Do you support a site another company built?",
      ],
      answer: [
        "نعم، بعد مراجعته. نكتب لكم حالته وما يحتاج إلى إصلاح قبل بداية العقد.",
        "Yes, after reviewing it. We write down its condition and what needs fixing before the contract starts.",
      ],
    },
    {
      market: "all",
      question: [
        "ما الذي لا يشمله العقد؟",
        "What does the contract not cover?",
      ],
      answer: [
        "الأقسام الجديدة والتصميم الجديد والربط بأنظمة أخرى. نرسل لها عرضًا منفصلًا قبل البدء.",
        "New sections, a new design and connections to other systems. We send a separate quote for these before starting.",
      ],
    },
    {
      market: "all",
      question: ["ما أوقات الدعم؟", "What are the support hours?"],
      answer: [
        "نتفق عليها حسب طبيعة عملكم، وتُكتب في العقد مع وقت الرد لكل درجة من الأعطال.",
        "We agree on them by the nature of your work, and write them in the contract with a response time for each level of fault.",
      ],
    },
    {
      market: "all",
      question: [
        "ماذا يحدث عند انتهاء العقد؟",
        "What happens when the contract ends?",
      ],
      answer: [
        "نسلمكم نسخة من الموقع وقائمة بالحسابات وسجل الأعمال، ويمكنكم المتابعة مع أي فريق.",
        "We give you a copy of the site, a list of accounts and the work record, and you can continue with any team.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف يصل إليكم طلب الدعم؟",
        "We are in Saudi Arabia. How do support requests reach you?",
      ],
      answer: [
        "عبر واتساب أو البريد إلى مسؤول واحد عن موقعكم. نعمل من اليمن عن بُعد، وتوقيت اليمن هو توقيت السعودية نفسه.",
        "By WhatsApp or email to one person in charge of your site. We work remotely from Yemen, which is in the same time zone as Saudi Arabia.",
      ],
    },
  ],
};

export default supportAndMaintenance;
