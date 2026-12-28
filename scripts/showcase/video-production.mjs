// The dashboard content of the Video production page (spec 0023.7), from its approved
// prototype, as [Arabic, English]. Read by scripts/build-showcase.mjs.

const videoProduction = {
  page: "video-production",
  deliverables: [
    [
      ["الفيلم بكل مقاساته", "The film in every format"],
      [
        "عرضي وطولي ومربع، بدقة مناسبة لكل منصة.",
        "Wide, tall and square, at the right resolution for each platform.",
      ],
    ],
    [
      ["النص والرسم القصصي", "The script and storyboard"],
      [
        "الملفات المعتمدة لاستخدامها في أعمال لاحقة.",
        "The approved files, for use in later work.",
      ],
    ],
    [
      ["الترجمة", "Subtitles"],
      [
        "عربية وإنجليزية على الفيديو، وملف ترجمة منفصل.",
        "Arabic and English on the video, and a separate subtitle file.",
      ],
    ],
    [
      ["الصور", "Photographs"],
      [
        "صور معالجة للموقع والطباعة، إذا شملها الاتفاق.",
        "Edited photos for web and print, if the agreement includes them.",
      ],
    ],
    [
      ["الموسيقى والأصوات", "Music and sound"],
      [
        "مرخصة، مع بيان أماكن الاستخدام المسموح بها.",
        "Licensed, with a list of where they may be used.",
      ],
    ],
    [
      ["المواد الأصلية", "Original footage"],
      [
        "تُسلّم على قرص تخزين إذا شملها الاتفاق.",
        "Handed over on a storage drive if the agreement includes it.",
      ],
    ],
  ],
  steps: [
    [
      ["الفكرة", "The idea"],
      [
        "نحدد الهدف والجمهور ومكان النشر، ثم نقترح الفكرة.",
        "We set the goal, the audience and the place of publishing, then propose an idea.",
      ],
    ],
    [
      ["النص", "The script"],
      [
        "نكتب الكلام والمشاهد وتعتمدونها.",
        "We write the words and scenes, and you approve them.",
      ],
    ],
    [
      ["الرسم القصصي", "The storyboard"],
      [
        "نرسم كل لقطة بزاويتها وحركتها.",
        "We draw each shot with its angle and movement.",
      ],
    ],
    [
      ["خطة التصوير", "The shoot plan"],
      [
        "نجهز الموقع والفريق والتصاريح وقائمة اللقطات.",
        "We prepare the location, the crew, the permits and the list of shots.",
      ],
    ],
    [
      ["التصوير", "The shoot"],
      [
        "نصوّر حسب القائمة، ونراجع اللقطات معكم في الموقع.",
        "We film from the list and review the shots with you on location.",
      ],
    ],
    [
      ["المونتاج والتسليم", "Editing and delivery"],
      [
        "نركّب ونلوّن ونضيف الصوت والترجمة، ثم نسلّم المقاسات.",
        "We edit, color, add sound and subtitles, then deliver the formats.",
      ],
    ],
  ],
  costFactors: [
    ["عدد أيام التصوير ومواقعه", "The number of shoot days and locations"],
    ["حجم الفريق والمعدات", "The size of the crew and equipment"],
    ["الممثلون والتعليق الصوتي", "Actors and voice over"],
    ["الرسوم المتحركة والعناوين", "Motion graphics and titles"],
    ["ترخيص الموسيقى", "Music licensing"],
    ["السفر والتصاريح", "Travel and permits"],
  ],
  needs: [
    [
      "هدف الفيديو ومكان نشره",
      "The goal of the video and where it will be published",
    ],
    ["أمثلة أعجبتكم، مع السبب", "Examples you like, and why"],
    ["الشعار وملفات الهوية", "The logo and identity files"],
    ["إذن الدخول إلى موقع التصوير", "Permission to enter the location"],
    [
      "أسماء من سيظهرون وموافقتهم المكتوبة",
      "The names of those who will appear and their written consent",
    ],
    [
      "شخص واحد يعتمد النص والنسخة النهائية",
      "One person who approves the script and the final version",
    ],
  ],
  comparison: {
    intro: [
      "نوصي بالجوال للمحتوى اليومي السريع، ونوضح ذلك عند الاتفاق.",
      "We recommend a phone for quick daily content, and we say so when we agree on the work.",
    ],
    other: ["التصوير بالجوال", "Filming on a phone"],
    ours: ["الإنتاج الاحترافي", "Professional production"],
    rows: [
      [
        ["يناسب", "Good for"],
        [
          "المنشورات اليومية وكواليس العمل",
          "Daily posts and behind the scenes",
        ],
        [
          "الإعلانات والأفلام التعريفية وصور المنتجات",
          "Adverts, company films and product photography",
        ],
      ],
      [
        ["التحضير", "Preparation"],
        ["دقائق", "Minutes"],
        [
          "نص ورسم ومواقع وقائمة لقطات",
          "A script, drawings, locations and a list of shots",
        ],
      ],
      [
        ["الإضاءة والصوت", "Light and sound"],
        ["حسب المكان", "Whatever the place offers"],
        [
          "مصابيح ولواقط صوت يتحكم بها الفريق",
          "Lamps and microphones the crew controls",
        ],
      ],
      [
        ["المقاسات", "Formats"],
        ["مقاس واحد في الغالب", "Usually one"],
        [
          "عرضي وطولي ومربع من المادة نفسها",
          "Wide, tall and square from the same footage",
        ],
      ],
      [
        ["مدة الاستخدام", "How long it is used"],
        ["أيام أو أسابيع", "Days or weeks"],
        ["عدة أشهر أو أكثر", "Several months or more"],
      ],
    ],
  },
  questions: [
    {
      market: "all",
      question: ["من يكتب النص؟", "Who writes the script?"],
      answer: [
        "نكتبه بعد جلسة معكم، وتعتمدونه قبل بدء الرسم والتصوير.",
        "We do, after a session with you. You approve it before we draw and film.",
      ],
    },
    {
      market: "all",
      question: [
        "هل يمكن إنتاج فيديو دون ظهور أشخاص؟",
        "Can you make a video without people in it?",
      ],
      answer: [
        "نعم. نعتمد على المكان والمنتج واللقطات القريبة والرسوم المتحركة والتعليق الصوتي.",
        "Yes. We rely on the place, the product, close shots, motion graphics and voice over.",
      ],
    },
    {
      market: "all",
      question: ["هل يحتاج التصوير إلى تصريح؟", "Does filming need a permit?"],
      answer: [
        "يختلف ذلك حسب المدينة والمكان ونوع التصوير. نكتب في الخطة التصريح المطلوب ومن يستخرجه قبل تحديد الموعد.",
        "That depends on the city, the place and the type of filming. We write in the plan which permit is needed and who obtains it before we set a date.",
      ],
    },
    {
      market: "all",
      question: ["هل تصوّرون بالطائرة المسيّرة؟", "Do you film with a drone?"],
      answer: [
        "عند توفر تصريح من الجهة المختصة. وإذا لم يتوفر، نقترح التصوير من سطح مرتفع.",
        "When there is a permit from the authority in charge. If there isn't, we suggest filming from a high roof.",
      ],
    },
    {
      market: "all",
      question: [
        "كم جولة تعديل يشمل العمل؟",
        "How many revision rounds are included?",
      ],
      answer: [
        "نكتب العدد في نطاق العمل. تبدأ المراجعة بالنص، ثم الرسم، ثم المونتاج.",
        "We write the number in the scope of work. Reviews start with the script, then the drawings, then the edit.",
      ],
    },
    {
      market: "all",
      question: ["كم يستغرق إنتاج الفيديو؟", "How long does a video take?"],
      answer: [
        "تعتمد المدة على عدد المواقع واللقطات وسرعة الاعتماد. نكتب الجدول الزمني قبل البدء.",
        "It depends on the number of locations and shots and how quickly they are approved. We write the timeline before we start.",
      ],
    },
    {
      market: "all",
      question: [
        "هل نحصل على المواد الأصلية؟",
        "Do we get the original footage?",
      ],
      answer: [
        "نعم، إذا شملها الاتفاق. نذكر ذلك في عرض السعر من البداية.",
        "Yes, if the agreement includes it. We state this in the quote from the start.",
      ],
    },
    {
      market: "sa",
      question: [
        "نحن في السعودية. كيف نعمل معكم؟",
        "We are in Saudi Arabia. How do we work together?",
      ],
      answer: [
        "نعمل من اليمن عن بُعد: اجتماعات بالفيديو، ومسؤول مشروع واحد، ومتابعة على واتساب. إذا احتاج الفيديو إلى تصوير في السعودية، نكتب في عرض السعر من يصوّر وما يلزم من سفر وتصاريح.",
        "We work remotely from Yemen: video meetings, one project manager and follow up on WhatsApp. If the video needs filming in Saudi Arabia, we write in the quote who films it and what travel and permits it needs.",
      ],
    },
  ],
};

export default videoProduction;
