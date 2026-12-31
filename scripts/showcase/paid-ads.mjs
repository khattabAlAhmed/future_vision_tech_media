// The dashboard content of the Paid ads service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const paidAds = {
  title: ["الإعلانات الممولة", "Paid ads"],
  summary: [
    "نجهز الإعلانات الممولة ونديرها على Google وMeta وغيرهما، للشركات والمؤسسات في اليمن والخليج. تدفعون الميزانية للمنصة مباشرة، وتستلمون تقريرًا بالنتائج.",
    "We prepare and manage paid ads on Google, Meta and other platforms, for companies in Yemen and the Gulf. You pay the budget directly to the platform, and receive a report of the results.",
  ],
  deliverables: [
    [
      ["خطة الحملة", "The campaign plan"],
      [
        "الهدف والجمهور والمنصات وتوزيع الميزانية.",
        "The goal, audience, platforms and budget split.",
      ],
    ],
    [
      ["الإعلانات", "The ads"],
      [
        "النصوص والتصاميم بمقاسات كل منصة، بالعربية والإنجليزية.",
        "Texts and designs in each platform's sizes, in Arabic and English.",
      ],
    ],
    [
      ["قياس النتائج", "Measuring results"],
      [
        "إعداد تتبع الطلبات والاتصالات والرسائل.",
        "Tracking set up for orders, calls and messages.",
      ],
    ],
    [
      ["إدارة الحملة", "Campaign management"],
      [
        "مراجعة منتظمة وتعديل خلال مدة الحملة.",
        "Regular review and changes during the campaign.",
      ],
    ],
    [
      ["التقرير", "The report"],
      [
        "الأرقام من المنصة نفسها، مع شرح مختصر.",
        "The figures from the platform itself, with a short explanation.",
      ],
    ],
    [
      ["الحسابات الإعلانية", "The ad accounts"],
      [
        "باسم شركتكم، بكل بياناتها السابقة.",
        "In your company's name, with all their past data.",
      ],
    ],
  ],
  steps: [
    [
      ["الهدف والجمهور", "Goal and audience"],
      [
        "نحدد ما تريدون من الحملة، ولمن تظهر، وفي أي مدن.",
        "We set what you want from the campaign, who sees it and in which cities.",
      ],
    ],
    [
      ["خطة الحملة", "The campaign plan"],
      [
        "نقترح المنصات ومدة الحملة وتوزيع الميزانية، وتعتمدونها.",
        "We suggest the platforms, the length and how the budget is split, and you approve it.",
      ],
    ],
    [
      ["تجهيز الإعلانات", "Preparing the ads"],
      [
        "نكتب النصوص ونصمم الصور، بأكثر من نسخة للمقارنة.",
        "We write the texts and design the pictures, in more than one version to compare.",
      ],
    ],
    [
      ["الإطلاق والمتابعة", "Launch and follow up"],
      [
        "ننشر الإعلانات، ونوقف الضعيف منها ونزيد ميزانية الأفضل.",
        "We publish the ads, stop the weak ones and give more budget to the best.",
      ],
    ],
    [
      ["التقرير", "The report"],
      [
        "نعرض ما صُرف وما نتج عنه، وما نقترحه للحملة التالية.",
        "We show what was spent, what came of it, and what we suggest for the next campaign.",
      ],
    ],
  ],
  costFactors: [
    ["عدد المنصات", "Number of platforms"],
    ["مدة الحملة", "Length of the campaign"],
    ["عدد الإعلانات والنسخ", "Number of ads and versions"],
    ["الحاجة إلى تصوير أو فيديو", "Whether filming or video is needed"],
    ["عدد اللغات والمدن", "Number of languages and cities"],
    [
      "ميزانية الإعلان، وتُدفع للمنصة مباشرة",
      "The ad budget, paid directly to the platform",
    ],
  ],
  needs: [
    ["هدف الحملة ومدتها", "The campaign's goal and length"],
    ["الميزانية التي تفكرون فيها", "The budget you have in mind"],
    ["صلاحية الدخول إلى الحسابات", "Access to the accounts"],
    ["صور المنتجات وملفات الهوية", "Product pictures and identity files"],
    ["الصفحة التي يصل إليها الزائر", "The page the visitor arrives at"],
    ["شخص يرد على الطلبات والرسائل", "Someone to answer orders and messages"],
  ],
  comparison: {
    intro: [
      "إذا كان هدفكم وصول منشور واحد إلى متابعين جدد، فقد يكفي ترويجه من التطبيق.",
      "If you only want one post to reach new people, boosting it from the app may be enough.",
    ],
    other: ["ترويج منشور", "Boosting a post"],
    ours: ["حملة مُدارة", "a managed campaign"],
    rows: [
      [
        ["يناسب", "Good for"],
        ["وصول منشور إلى عدد أكبر", "Showing one post to more people"],
        ["جمع طلبات أو اتصالات أو مبيعات", "Getting orders, calls or sales"],
      ],
      [
        ["اختيار الجمهور", "Choosing the audience"],
        ["خيارات محدودة من التطبيق", "Limited choices in the app"],
        [
          "حسب المدينة والاهتمام وزوار الموقع",
          "By city, interest and site visitors",
        ],
      ],
      [
        ["عدد النسخ", "Versions"],
        ["منشور واحد", "One post"],
        ["أكثر من إعلان للمقارنة", "Several ads to compare"],
      ],
      [
        ["القياس", "Measuring"],
        ["المشاهدات والتفاعل", "Views and reactions"],
        [
          "الطلبات والاتصالات، بعد إعداد التتبع",
          "Orders and calls, once tracking is set up",
        ],
      ],
      [
        ["الوقت المطلوب", "Time needed"],
        ["دقائق من الجوال", "Minutes on a phone"],
        ["تجهيز ومتابعة طوال الحملة", "Setup, and follow up throughout"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: ["ما الميزانية المناسبة؟", "What budget is suitable?"],
      answer: [
        "تعتمد على المنصة والمدينة والهدف. نقترح بداية صغيرة لأيام، ثم نحدد الميزانية من نتائجها.",
        "It depends on the platform, the city and the goal. We suggest a small start for a few days, then set the budget from its results.",
      ],
    },
    {
      market: "all",
      question: [
        "لمن ندفع ميزانية الإعلان؟",
        "Who do we pay the ad budget to?",
      ],
      answer: [
        "للمنصة مباشرة، من حساب باسم شركتكم. أجر الإدارة منفصل ومكتوب في عرض السعر.",
        "To the platform directly, from an account in your company's name. The management fee is separate and written in the quote.",
      ],
    },
    {
      market: "all",
      question: [
        "هل تضمنون عددًا من المبيعات؟",
        "Do you guarantee a number of sales?",
      ],
      answer: [
        "لا. تتأثر المبيعات بالسعر والعرض وسرعة الرد على العملاء. نلتزم بالخطة والمتابعة والتقرير.",
        "No. Sales depend on the price, the offer and how quickly customers are answered. We commit to the plan, the follow up and the report.",
      ],
    },
    {
      market: "all",
      question: [
        "ماذا يحدث إذا رفضت المنصة الإعلان؟",
        "What happens if the platform rejects an ad?",
      ],
      answer: [
        "نراجع سبب الرفض، ونعدل النص أو الصورة، ثم نرسله من جديد.",
        "We look at the reason, change the text or picture, and send it again.",
      ],
    },
    {
      market: "ye",
      question: [
        "كيف تُدفع ميزانية الإعلانات من اليمن؟",
        "How is the ad budget paid from Yemen?",
      ],
      answer: [
        "نراجع معكم وسائل الدفع المتاحة لحسابكم في كل منصة قبل بدء الحملة، ونكتب الطريقة في عرض السعر.",
        "Before the campaign starts we go through the payment methods open to your account on each platform, and write the method in the quote.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف نعمل معكم؟",
        "We are in Saudi Arabia. How do we work together?",
      ],
      answer: [
        "نعمل من اليمن عن بُعد، باجتماعات بالفيديو ومسؤول واحد عن حملتكم. ونراعي في الخطة المواسم في السعودية ومدنها.",
        "We work remotely from Yemen, with video meetings and one person in charge of your campaign. The plan takes the seasons and cities of Saudi Arabia into account.",
      ],
    },
  ],
};

export default paidAds;
