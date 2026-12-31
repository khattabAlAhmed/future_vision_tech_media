// The dashboard content of the Content writing service (spec 0023.9), as [Arabic,
// English]. Read by scripts/build-showcase.mjs.

const contentWriting = {
  title: ["كتابة المحتوى", "Content writing"],
  summary: [
    "نكتب نصوص المواقع والمقالات والمنشورات وملفات التعريف للشركات والمؤسسات في اليمن والخليج، بالعربية والإنجليزية. تستلمون نصًا مراجَعًا وجاهزًا للنشر.",
    "We write site texts, articles, posts and company profiles for companies and organizations in Yemen and the Gulf, in Arabic and English. You receive reviewed text, ready to publish.",
  ],
  deliverables: [
    [
      ["النص النهائي", "The final text"],
      ["مراجَع لغويًا وجاهز للنشر.", "Proofread and ready to publish."],
    ],
    [
      ["العناوين والأوصاف", "Titles and descriptions"],
      [
        "لكل صفحة أو مقال، لمحركات البحث والمشاركة.",
        "For each page or article, for search engines and sharing.",
      ],
    ],
    [
      ["النسختان العربية والإنجليزية", "Arabic and English versions"],
      ["كل نسخة مكتوبة لقارئها.", "Each version written for its own reader."],
    ],
    [
      ["دليل الأسلوب", "A style guide"],
      [
        "صفحة بالمصطلحات وطريقة كتابة الأسماء.",
        "A page of terms and how names are written.",
      ],
    ],
    [
      ["المصادر", "The sources"],
      [
        "روابط المعلومات والأرقام المستخدمة.",
        "Links for the information and figures used.",
      ],
    ],
    [
      ["حقوق النص", "Rights to the text"],
      [
        "النص ملك لشركتكم بعد التسليم.",
        "The text belongs to your company after delivery.",
      ],
    ],
  ],
  steps: [
    [
      ["جمع المعلومات", "Gathering information"],
      [
        "نتحدث مع من يعرف العمل، ونقرأ ما لديكم من مواد.",
        "We talk to the people who know the work, and read the material you have.",
      ],
    ],
    [
      ["المخطط", "The outline"],
      [
        "نرتب الأفكار والعناوين، ونتفق على أسلوب الكتابة.",
        "We arrange the ideas and headings, and agree on the style of writing.",
      ],
    ],
    [
      ["المسودة", "The draft"],
      [
        "نكتب جزءًا أولًا لتعتمدوا أسلوبه، ثم نكمل النص.",
        "We write one part first for you to approve its style, then complete the text.",
      ],
    ],
    [
      ["المراجعة", "The review"],
      [
        "نعدل حسب ملاحظاتكم، ونراجع اللغة والأسماء والأرقام.",
        "We make changes from your notes, and check the language, names and figures.",
      ],
    ],
    [
      ["التسليم", "Delivery"],
      [
        "نسلم النص النهائي بالصيغة التي تحتاجونها للنشر.",
        "We deliver the final text in the format you need for publishing.",
      ],
    ],
  ],
  costFactors: [
    ["نوع النص وطوله", "Type and length of the text"],
    ["عدد الصفحات أو المقالات", "Number of pages or articles"],
    ["لغة واحدة أو لغتان", "One language or two"],
    ["موضوع عام أو متخصص", "A general or a specialist subject"],
    ["الحاجة إلى مقابلات أو بحث", "Whether interviews or research are needed"],
    ["عدد جولات التعديل", "Number of revision rounds"],
  ],
  needs: [
    ["هدف النص ومن سيقرؤه", "The purpose of the text and who reads it"],
    ["المواد والملفات المتوفرة", "The material and files you have"],
    ["شخص يجيب عن أسئلتنا", "Someone to answer our questions"],
    ["أمثلة على أسلوب يعجبكم", "Examples of a style you like"],
    ["الأسماء والأرقام المعتمدة", "Approved names and figures"],
    ["شخص واحد يعتمد النص", "One person who approves the text"],
  ],
  comparison: {
    intro: [
      "إذا كان لديكم من يكتب جيدًا، فقد تكفي مراجعة نصوصكم وتحريرها.",
      "If someone on your team writes well, reviewing and editing your texts may be enough.",
    ],
    other: ["مراجعة نصوصكم", "Editing your texts"],
    ours: ["كتابة جديدة", "new writing"],
    rows: [
      [
        ["يناسب", "Good for"],
        ["نصوصًا موجودة تحتاج إلى تحسين", "Existing texts that need improving"],
        ["موقعًا جديدًا أو خدمة جديدة", "A new site or a new service"],
      ],
      [
        ["نقطة البداية", "Starting point"],
        ["النص الذي لديكم", "The text you have"],
        ["مقابلة ومواد خام", "An interview and raw material"],
      ],
      [
        ["المطلوب منكم", "What you provide"],
        ["النصوص الحالية", "The current texts"],
        ["وقت للأسئلة ومراجعة المسودة", "Time for questions and for the draft"],
      ],
      [
        ["ترتيب الأفكار", "Order of ideas"],
        ["يبقى كما هو في الغالب", "Mostly stays as it is"],
        ["يُبنى من البداية", "Built from the start"],
      ],
      [
        ["المدة", "Duration"],
        ["أقصر في الغالب", "Usually shorter"],
        ["حسب عدد الصفحات والبحث", "Depends on the pages and research"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: [
        "هل تستخدمون الذكاء الاصطناعي في الكتابة؟",
        "Do you use AI to write?",
      ],
      answer: [
        "قد نستخدمه في البحث أو ترتيب الأفكار. ويراجع كاتب من فريقنا كل نص ومعلومة قبل التسليم.",
        "We may use it for research or for arranging ideas. A writer on our team reviews every text and fact before delivery.",
      ],
    },
    {
      market: "all",
      question: [
        "هل النص الإنجليزي ترجمة للعربي؟",
        "Is the English text a translation of the Arabic?",
      ],
      answer: [
        "المعلومات واحدة، ونكتب كل لغة بأسلوب يناسب قارئها.",
        "The information is the same, and we write each language in a style that suits its reader.",
      ],
    },
    {
      market: "all",
      question: [
        "موضوعنا متخصص، كيف تكتبون عنه؟",
        "Our subject is specialist. How do you write about it?",
      ],
      answer: [
        "نجري مقابلة مع شخص من فريقكم، ثم يراجع المسودة للتأكد من صحة المعلومات.",
        "We interview someone from your team, who then checks the draft for accuracy.",
      ],
    },
    {
      market: "all",
      question: [
        "من يملك النص بعد التسليم؟",
        "Who owns the text after delivery?",
      ],
      answer: [
        "شركتكم. يمكنكم نشره وتعديله واستخدامه في أي مكان.",
        "Your company. You can publish it, change it and use it anywhere.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. هل تكتبون لقارئ سعودي؟",
        "We are in Saudi Arabia. Do you write for a Saudi reader?",
      ],
      answer: [
        "نعم. نستخدم فصحى واضحة ومصطلحات السوق السعودي، وتعتمدون الأسلوب من الجزء الأول. نعمل من اليمن عن بُعد.",
        "Yes. We use clear standard Arabic and the terms of the Saudi market, and you approve the style from the first part. We work remotely from Yemen.",
      ],
    },
  ],
};

export default contentWriting;
