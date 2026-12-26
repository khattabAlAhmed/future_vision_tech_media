// The dashboard content of the AI agents page (spec 0023.4), from its approved
// prototype, as [Arabic, English]. Read by scripts/build-showcase.mjs.

const aiAgents = {
  page: "ai-agents",
  deliverables: [
    [
      ["المساعد على قنواتكم", "The assistant on your channels"],
      [
        "في الموقع أو على واتساب أو في الاثنين.",
        "On the website, on WhatsApp, or on both.",
      ],
    ],
    [
      ["سجل المحادثات", "A record of conversations"],
      [
        "كل محادثة مع مصدر الجواب وما حُوّل إلى الفريق.",
        "Every conversation with the source of its answer and what was passed to the team.",
      ],
    ],
    [
      ["ملفات المعرفة", "The knowledge files"],
      [
        "مرتبة بطريقة يعدّلها فريقكم بنفسه.",
        "Organized so your team can edit them.",
      ],
    ],
    [
      ["قائمة الاختبار", "The test list"],
      [
        "أسئلة حقيقية بأجوبة معتمدة، نعيد تجربتها بعد كل تعديل.",
        "Real questions with approved answers, tried again after every change.",
      ],
    ],
    [
      ["تدريب الفريق", "Team training"],
      [
        "جلسة على مراجعة المحادثات واستلام ما يُحوّل منها.",
        "A session on reviewing conversations and picking up the ones handed over.",
      ],
    ],
  ],
  steps: [
    [
      ["جلسة الفهم", "Discovery session"],
      [
        "نراجع أسئلة عملائكم الحقيقية ونختار ما يبدأ به المساعد.",
        "We go through your customers' real questions and choose where the assistant starts.",
      ],
    ],
    [
      ["ترتيب المعلومات", "Sorting the information"],
      [
        "نجمع الملفات ونستبعد القديم والمتعارض منها.",
        "We gather the files and leave out what is old or contradictory.",
      ],
    ],
    [
      ["كتابة الحدود", "Writing the limits"],
      [
        "نحدد معكم ما يجيب عنه وما يحوّله وما لا يقوله.",
        "We set with you what it answers, what it passes on and what it never says.",
      ],
    ],
    [
      ["البناء والربط", "Building and connecting"],
      [
        "نبني المساعد ونربطه بالقنوات والأنظمة المتفق عليها.",
        "We build the assistant and connect the agreed channels and systems.",
      ],
    ],
    [
      ["الاختبار", "Testing"],
      [
        "نجربه بأسئلة حقيقية، ويراجع فريقكم الأجوبة.",
        "We try it with real questions, and your team reviews the answers.",
      ],
    ],
    [
      ["الإطلاق والمراجعة", "Launch and review"],
      [
        "يبدأ مع عدد محدود من العملاء، ثم نتوسع بعد مراجعة المحادثات.",
        "It starts with a limited number of customers, and we widen it after reviewing the conversations.",
      ],
    ],
  ],
  costFactors: [
    ["عدد القنوات", "How many channels"],
    ["حجم الملفات وحالتها", "The size and condition of your files"],
    [
      "الربط بأنظمة الطلبات أو المواعيد",
      "Links to order or appointment systems",
    ],
    [
      "عدد المحادثات المتوقع كل شهر",
      "How many conversations you expect each month",
    ],
    ["اللغات المطلوبة", "The languages you need"],
    ["حجم الاختبار قبل الإطلاق", "How much testing before launch"],
  ],
  needs: [
    [
      "الأسئلة المتكررة من عملائكم، حتى من محادثات واتساب",
      "The questions your customers repeat, even from WhatsApp chats",
    ],
    [
      "السياسات والكتيبات وقوائم الخدمات",
      "Policies, guides and lists of services",
    ],
    ["ما لا يجوز أن يقوله المساعد", "What the assistant must not say"],
    [
      "اسم من يستلم المحادثات المحوّلة",
      "Who picks up the conversations handed over",
    ],
    [
      "بيانات الربط بأنظمتكم، إن وجدت",
      "Details for connecting your systems, if you have any",
    ],
    ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
  ],
  comparison: {
    intro: [
      "نوصي بالردود الجاهزة إذا كانت أسئلة عملائكم قليلة ومتشابهة.",
      "We recommend ready replies when your customers ask only a few similar questions.",
    ],
    other: ["قائمة ردود جاهزة", "Menu of ready replies"],
    ours: ["مساعد ذكي", "AI assistant"],
    rows: [
      [
        ["يناسب", "Good for"],
        ["أسئلة قليلة وثابتة", "A few fixed questions"],
        [
          "أسئلة كثيرة تُكتب بصيغ مختلفة",
          "Many questions, worded in different ways",
        ],
      ],
      [
        ["طريقة السؤال", "How people ask"],
        ["يختار العميل من أزرار", "The customer picks from buttons"],
        ["يكتب العميل بكلماته", "The customer writes in their own words"],
      ],
      [
        ["الجواب", "The answer"],
        ["نص ثابت كتبتموه", "Fixed text you wrote"],
        [
          "يُصاغ من ملفاتكم ويحتاج إلى مراجعة دورية",
          "Worded from your files, and needs regular review",
        ],
      ],
      [
        ["الربط بالأنظمة", "Links to systems"],
        ["محدود", "Limited"],
        [
          "يقرأ الطلبات والمواعيد بصلاحية محددة",
          "Reads orders and appointments within a set permission",
        ],
      ],
      [
        ["التحديث", "Updating"],
        ["تعديل كل رد على حدة", "Editing each reply separately"],
        ["تعديل الملف الذي يقرأ منه", "Editing the file it reads from"],
      ],
      [
        ["تكلفة التشغيل", "Running cost"],
        ["ثابتة في الغالب", "Mostly fixed"],
        ["تزيد مع عدد المحادثات", "Grows with the number of conversations"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل يفهم اللهجة اليمنية والخليجية؟",
        "Does it understand Yemeni and Gulf Arabic?",
      ],
      answer: [
        "يفهم معظم الرسائل المكتوبة بهما. نختبره برسائل من عملائكم، ونعالج الكلمات التي يخطئ فيها قبل الإطلاق.",
        "It understands most messages written in them. We test it with messages from your customers and fix the words it gets wrong before launch.",
      ],
    },
    {
      market: "all",
      question: [
        "ماذا يحدث إذا لم يعرف الجواب؟",
        "What happens when it doesn't know the answer?",
      ],
      answer: [
        "يخبر العميل بذلك ويحوّل المحادثة إلى فريقكم مع ملخصها.",
        "It tells the customer so, and passes the conversation to your team with a summary.",
      ],
    },
    {
      market: "all",
      question: ["هل يمكن أن يخطئ؟", "Can it make mistakes?"],
      answer: [
        "نعم. نقلل الخطأ بربط الأجوبة بمصادرها، وبالاختبار قبل الإطلاق، وبمراجعة المحادثات بعده.",
        "Yes. We reduce them by tying answers to their sources, testing before launch and reviewing conversations after it.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يعمل على رقم واتساب الحالي؟",
        "Does it work with our current WhatsApp number?",
      ],
      answer: [
        "يمكن ذلك في معظم الحالات بعد تسجيل الرقم في WhatsApp Business Platform وتوثيق الحساب. نتحقق من رقمكم وبلد التسجيل قبل اعتماد نطاق العمل.",
        "In most cases, once the number is registered on the WhatsApp Business Platform and the account is verified. We check your number and country of registration before the scope is approved.",
      ],
    },
    {
      market: "all",
      question: [
        "هل تسمح WhatsApp بالمساعد الذكي؟",
        "Does WhatsApp allow AI assistants?",
      ],
      answer: [
        "نعم، إذا كان يخدم عملاء شركة محددة. تمنع شروطها منذ يناير 2026 المساعدات العامة التي تجيب عن أي موضوع، وتطلب توفير طريقة واضحة للوصول إلى شخص.",
        "Yes, when it serves the customers of one company. Since January 2026 its terms rule out general assistants that answer about anything, and they ask for a clear way to reach a person.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يغني عن موظفي خدمة العملاء؟",
        "Does it replace customer service staff?",
      ],
      answer: [
        "لا. يتولى الأسئلة المتكررة، ويبقى مع الفريق ما يحتاج إلى قرار أو متابعة.",
        "No. It takes the repeated questions, and the team keeps what needs a decision or follow up.",
      ],
    },
    {
      market: "all",
      question: ["كم يستغرق بناؤه؟", "How long does it take to build?"],
      answer: [
        "تعتمد المدة على حالة ملفاتكم وعدد القنوات والأنظمة. نكتب الجدول الزمني قبل البدء.",
        "It depends on the state of your files and the number of channels and systems. We write the timeline before we start.",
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

export default aiAgents;
