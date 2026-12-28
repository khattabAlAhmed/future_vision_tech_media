// Builds seed/showcase.ndjson: realistic bilingual content for local design
// work with the offline content server. Services, door intros and the message
// come from prd.md. It holds no clients, testimonials, work or numbers, since
// those must be real (the honesty rules), and its contact details are
// placeholders. The main service pages use the words of their approved
// prototypes (spec 0023). The test seed (seed/seed.ndjson) stays as it is.
//
//   node scripts/build-showcase.mjs

import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import aiAgents from "./showcase/ai-agents.mjs";
import brandIdentity from "./showcase/brand-identity.mjs";
import customSystems from "./showcase/custom-systems.mjs";
import mobileApps from "./showcase/mobile-apps.mjs";
import onlineStores from "./showcase/online-stores.mjs";
import socialMedia from "./showcase/social-media.mjs";
import videoProduction from "./showcase/video-production.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ls = (ar, en) => ({ _type: "localeString", ar, en });
const lt = (ar, en) => ({ _type: "localeText", ar, en });
const image = (file) => ({
  _type: "image",
  _sanityAsset: `image@file://./assets/${file}`,
});

let keySeq = 0;
const key = () => `k${(keySeq += 1).toString(36)}`;
const block = (text, style = "normal", listItem) => ({
  _key: key(),
  _type: "block",
  style,
  markDefs: [],
  ...(listItem ? { listItem, level: 1 } : {}),
  children: [{ _key: key(), _type: "span", marks: [], text }],
});

function body(lang, { lead, why, gets }) {
  const heading = lang === "ar" ? "ما تحصل عليه" : "What you get";
  const how = lang === "ar" ? "كيف نعمل" : "How we work";
  const process =
    lang === "ar"
      ? "نبدأ بجلسة نفهم فيها هدفك وجمهورك، ثم نرسل نطاق عمل مكتوب وجدولاً زمنياً واضحاً قبل أي التزام. يتابعك مسؤول مشروع واحد من البداية للتسليم، وتملك كل الملفات المصدرية عند الانتهاء."
      : "We start with a session to understand your goal and your audience, then send a written scope and a clear timeline before you commit to anything. One project lead stays with you from the first call to delivery, and you own every source file at the end.";
  return [
    block(lead),
    block(why),
    block(heading, "h2"),
    ...gets.map((item) => block(item, "normal", "bullet")),
    block(how, "h2"),
    block(process),
  ];
}

// [slug, side, art, title, summary, lead, why, gets] per language.
const services = [
  {
    slug: "web-development",
    side: "built",
    art: "web",
    title: ["تطوير المواقع", "Web development"],
    summary: [
      "نصمم ونطوّر مواقع بالعربية والإنجليزية للشركات والمؤسسات في اليمن والخليج. تستلمون موقعًا سريعًا على الجوال، ولوحة تحكم يعدّل منها فريقكم كل نص وصورة، وملفات المشروع كاملة.",
      "We design and build Arabic and English websites for companies in Yemen and the Gulf. You get a fast site, a dashboard to edit every text and picture, and all of the project files.",
    ],
    lead: [
      "موقعك هو أول اجتماع مع عميلك، وغالباً يحصل وأنت غير موجود. نبني مواقع عربية وإنجليزية تُحمَّل بسرعة على الجوال، وتشرح ما تقدمه بوضوح، وتقود الزائر لخطوة واضحة.",
      "Your website is the first meeting with a client, and it usually happens without you. We build Arabic and English sites that load fast on a phone, explain what you do clearly, and lead each visitor to one clear next step.",
    ],
    why: [
      "كل محتوى الموقع يُدار من لوحة تحكم بسيطة، فتضيف وتعدّل وتخفي بدون مطوّر.",
      "Every part of the site is managed from a simple dashboard, so you add, edit and hide content without a developer.",
    ],
    gets: [
      [
        "تصميم مخصص للعربية والإنجليزية، لا ترجمة لقالب جاهز",
        "A custom design for Arabic and English, not a translated template",
      ],
      [
        "أداء ممتاز على الجوال وتجهيز كامل لمحركات البحث",
        "Excellent mobile performance and full search engine setup",
      ],
      [
        "لوحة تحكم لإدارة كل المحتوى",
        "A dashboard to manage all of your content",
      ],
      [
        "تدريب لفريقك وتسليم كل الملفات",
        "Training for your team and every file handed over",
      ],
    ],
  },
  {
    slug: "mobile-apps",
    side: "built",
    art: "mobile",
    title: ["تطبيقات الجوال", "Mobile apps"],
    summary: [
      "نصمم ونطوّر تطبيقات iPhone وAndroid بالعربية والإنجليزية للشركات في اليمن والخليج. تستلمون تطبيقًا ننشره في المتجرين بحسابات باسمكم، ولوحة تديرون منها المحتوى والطلبات، ومتابعة بعد الإطلاق.",
      "We build Arabic and English iPhone and Android apps for companies in Yemen and the Gulf. You get an app on both stores under your accounts, a dashboard for your team, and follow up after launch.",
    ],
    lead: [
      "نصمم ونبني تطبيقات تخدم عملاءك أو فريقك يومياً: حجوزات، طلبات، ولاء، أو أدوات داخلية. من الفكرة إلى النشر في المتاجر.",
      "We design and build apps your clients or your team use every day: bookings, orders, loyalty, or internal tools. From the idea to the store listing.",
    ],
    why: [
      "نختبر على أجهزة حقيقية متوسطة الإمكانيات، لأن عملاءك لا يملكون كلهم أحدث جوال.",
      "We test on real mid range devices, because not all of your clients own the latest phone.",
    ],
    gets: [
      [
        "تطبيق واحد يعمل على iOS وAndroid",
        "One app that runs on iOS and Android",
      ],
      [
        "تصميم واجهات يدعم العربية من اليمين لليسار",
        "Interface design that supports right to left Arabic",
      ],
      [
        "ربط بأنظمتك ولوحة إدارة",
        "Connection to your systems and an admin panel",
      ],
      [
        "النشر في المتاجر ومتابعة ما بعد الإطلاق",
        "Store publishing and follow up after launch",
      ],
    ],
  },
  {
    slug: "online-stores",
    side: "built",
    art: "commerce",
    title: ["المتاجر الإلكترونية", "Online stores"],
    summary: [
      "نصمم ونطوّر متاجر بالعربية والإنجليزية للشركات والمحلات في اليمن والخليج. تستلمون متجرًا يشتري منه عملاؤكم من الجوال، وشاشة لإدارة المنتجات والطلبات والمخزون، وربطًا بطرق الدفع والتوصيل.",
      "We build Arabic and English online stores for businesses in Yemen and the Gulf. You get a store that sells on phones, a screen to run orders and stock, and links to local payment and delivery.",
    ],
    lead: [
      "نبني متاجر إلكترونية تناسب حجم عملك اليوم وتكبر معك، مع بوابات دفع يعرفها عملاؤك وربط بالشحن والمخزون.",
      "We build online stores that fit your business today and grow with it, with payment methods your clients know and links to shipping and stock.",
    ],
    why: [
      "نركّز على كل خطوة بين دخول العميل وإتمام الطلب، لأن كل خطوة زائدة طلب ضائع.",
      "We focus on every step between a visitor arriving and an order being placed, because every extra step is a lost sale.",
    ],
    gets: [
      [
        "متجر ثنائي اللغة بتصميم مخصص",
        "A bilingual store with a custom design",
      ],
      ["بوابات دفع محلية ودولية", "Local and international payment gateways"],
      [
        "إدارة المنتجات والطلبات والمخزون",
        "Product, order and stock management",
      ],
      ["تقارير مبيعات واضحة", "Clear sales reports"],
    ],
  },
  {
    slug: "ai-agents",
    side: "built",
    art: "ai-agents",
    title: ["وكلاء الذكاء الاصطناعي", "AI agents"],
    summary: [
      "نبني مساعدًا ذكيًا يرد على عملائكم بالعربية والإنجليزية من معلومات شركتكم، في موقعكم وعلى واتساب. نختبره برسائل باللهجتين اليمنية والخليجية، ويحوّل ما لا يعرفه إلى فريقكم.",
      "We build an AI assistant that answers your customers in Arabic and English from your company's own information, on your website and on WhatsApp. We test it with messages in Yemeni and Gulf Arabic, and it passes what it does not know to your team.",
    ],
    lead: [
      "نبني وكلاء ذكاء اصطناعي يعملون على موقعك أو واتساب أو أنظمتك الداخلية: يجيبون الأسئلة المتكررة، يجمعون الطلبات، ويحوّلون الحالات المهمة لفريقك.",
      "We build AI agents that work on your website, WhatsApp or internal systems: they answer common questions, collect requests, and pass the important cases to your team.",
    ],
    why: [
      "الوكيل يتعلم من محتواك أنت، ويوضح للعميل دائماً أنه يتحدث مع ذكاء اصطناعي.",
      "The agent learns from your own content, and always tells the client they are talking to AI.",
    ],
    gets: [
      [
        "وكيل يفهم العربية واللهجات الخليجية واليمنية",
        "An agent that understands Arabic, including Gulf and Yemeni dialects",
      ],
      ["ربط بمحتواك وأنظمتك", "Connection to your content and systems"],
      ["تحويل سلس لموظف بشري", "A smooth handover to a person"],
      ["تقارير عن الأسئلة والطلبات", "Reports on questions and requests"],
    ],
  },
  {
    slug: "custom-systems",
    side: "built",
    art: "systems",
    title: ["أنظمة ولوحات تحكم مخصصة", "Custom systems and dashboards"],
    summary: [
      "نصمم ونطوّر أنظمة داخلية للشركات والمؤسسات في اليمن والخليج، تجمع المواعيد والمخزون والعملاء والتقارير في مكان واحد. يعمل النظام بالعربية والإنجليزية، ويرى كل موظف ما يخص عمله.",
      "We design and build internal systems for companies and organizations in Yemen and the Gulf, with bookings, stock, clients and reports in one place. The system works in Arabic and English, and each employee sees what concerns their work.",
    ],
    lead: [
      "عندما لا يناسبك أي برنامج جاهز، نبني نظاماً على مقاس عملك: إدارة العملاء، الحجوزات، الطلبات، أو لوحات متابعة لحظية للإدارة.",
      "When no ready made software fits, we build a system to the shape of your business: client management, bookings, orders, or live dashboards for management.",
    ],
    why: [
      "نبدأ بمراقبة كيف يعمل فريقك فعلاً، ثم نبني أقل ما يحل المشكلة ونطوّره معك.",
      "We start by watching how your team really works, then build the least that solves the problem, and grow it with you.",
    ],
    gets: [
      ["نظام مبني على سير عملك", "A system built around your workflow"],
      ["صلاحيات للمستخدمين والأدوار", "Permissions for users and roles"],
      ["لوحات وتقارير لحظية", "Live dashboards and reports"],
      ["توثيق وتدريب للفريق", "Documentation and team training"],
    ],
  },
  {
    slug: "integrations",
    side: "built",
    art: "integrations",
    title: ["التكاملات وربط الأنظمة", "Integrations"],
    summary: [
      "ربط موقعك وأنظمتك ببوابات الدفع وواتساب API والأنظمة الخارجية، لتعمل كلها كنظام واحد.",
      "Connecting your site and systems to payment gateways, the WhatsApp API and outside platforms, so they work as one.",
    ],
    lead: [
      "البيانات المكررة والنسخ اليدوي بين الأنظمة تضيّع وقت فريقك. نربط أدواتك ببعضها لتنتقل المعلومة تلقائياً وبأمان.",
      "Duplicate data and copying by hand between systems waste your team's time. We connect your tools so information moves on its own, safely.",
    ],
    why: [
      "نوثّق كل تكامل ونراقبه، فتعرف متى يتعطل شيء قبل أن يلاحظه عميلك.",
      "We document and monitor every integration, so you know when something breaks before a client notices.",
    ],
    gets: [
      ["ربط بوابات الدفع", "Payment gateway integration"],
      [
        "واتساب API للإشعارات والمحادثات",
        "The WhatsApp API for notifications and chats",
      ],
      [
        "ربط بالأنظمة المحاسبية والخارجية",
        "Links to accounting and outside systems",
      ],
      ["مراقبة وتنبيهات", "Monitoring and alerts"],
    ],
  },
  {
    slug: "ui-ux-design",
    side: "built",
    art: "ux",
    title: ["تصميم UI/UX", "UI and UX design"],
    summary: [
      "تجارب استخدام واضحة ومقنعة، تُختبر مع مستخدمين حقيقيين قبل سطر برمجة واحد.",
      "Clear, persuasive product experiences, tested with real users before a single line of code.",
    ],
    lead: [
      "نصمم واجهات المواقع والتطبيقات والأنظمة من رحلة المستخدم إلى آخر تفصيلة بصرية، بنظام تصميم يحافظ على اتساق منتجك.",
      "We design the interfaces of sites, apps and systems, from the user journey down to the last visual detail, with a design system that keeps your product consistent.",
    ],
    why: [
      "نصمم للعربية أولاً لا كترجمة، لأن القراءة من اليمين تغيّر كل شيء في الواجهة.",
      "We design for Arabic first, not as a translation, because reading right to left changes everything in an interface.",
    ],
    gets: [
      ["بحث ورحلات مستخدم", "Research and user journeys"],
      ["نماذج تفاعلية قابلة للاختبار", "Clickable prototypes you can test"],
      ["نظام تصميم ومكتبة مكونات", "A design system and component library"],
      ["ملفات تسليم جاهزة للمطورين", "Developer ready handoff files"],
    ],
  },
  {
    slug: "technical-seo",
    side: "built",
    art: "seo",
    title: ["SEO تقني", "Technical SEO"],
    summary: [
      "نجهّز موقعك تقنياً ليفهمه جوجل ومحركات الذكاء الاصطناعي، ويظهر لمن يبحث عنك.",
      "We set your site up so Google and AI search can understand it, and it shows up for the people looking for you.",
    ],
    lead: [
      "نراجع سرعة موقعك وبنيته وبياناته المنظمة وروابطه بين اللغات، ثم نصلح ما يمنعه من الظهور.",
      "We review your site's speed, structure, structured data and links between languages, then fix what keeps it from showing up.",
    ],
    why: [
      "نقيس قبل وبعد بأرقام من أدوات جوجل نفسها، لا بوعود.",
      "We measure before and after with numbers from Google's own tools, not promises.",
    ],
    gets: [
      ["تدقيق تقني شامل", "A full technical audit"],
      ["تحسين سرعة الصفحات على الجوال", "Faster pages on mobile"],
      [
        "بيانات منظمة وروابط بين اللغات",
        "Structured data and links between languages",
      ],
      ["تقرير متابعة شهري", "A monthly follow up report"],
    ],
  },
  {
    slug: "hosting-and-domains",
    side: "built",
    art: "hosting",
    title: ["الاستضافة وإدارة النطاقات", "Hosting and domains"],
    summary: [
      "استضافة سريعة وآمنة، ونطاقات وبريد مُدار، بدون أن تحمل همّ التفاصيل التقنية.",
      "Fast, secure hosting, plus managed domains and email, without you carrying the technical details.",
    ],
    lead: [
      "نتولى استضافة موقعك ونطاقك وشهادات الأمان والنسخ الاحتياطي، ونراقب الموقع على مدار الساعة.",
      "We look after your site's hosting, domain, security certificates and backups, and watch the site around the clock.",
    ],
    why: [
      "تملك نطاقك وحساباتك باسمك دائماً، ونحن نديرها نيابة عنك.",
      "Your domain and accounts are always in your name; we manage them for you.",
    ],
    gets: [
      ["استضافة على بنية سريعة عالمياً", "Hosting on a fast global network"],
      ["إدارة النطاق والبريد", "Domain and email management"],
      ["نسخ احتياطي ومراقبة", "Backups and monitoring"],
      [
        "شهادات أمان وتجديد تلقائي",
        "Security certificates with automatic renewal",
      ],
    ],
  },
  {
    slug: "support-and-maintenance",
    side: "built",
    art: "support",
    title: ["عقود الدعم والصيانة", "Support and maintenance"],
    summary: [
      "عقد شهري يبقي موقعك وأنظمتك محدّثة وآمنة، مع وقت رد مكتوب.",
      "A monthly contract that keeps your site and systems updated and secure, with a written reply time.",
    ],
    lead: [
      "بعد الإطلاق يبدأ العمل الحقيقي: تحديثات، إصلاحات، وتحسينات صغيرة مستمرة. عقد الصيانة يجعل ذلك منتظماً ومتوقعاً.",
      "After launch the real work starts: updates, fixes, and steady small improvements. A maintenance contract makes that regular and predictable.",
    ],
    why: [
      "وقت الرد مكتوب في العقد، وتعرف دائماً من تكلّم.",
      "The reply time is written into the contract, and you always know who to call.",
    ],
    gets: [
      ["تحديثات أمان دورية", "Regular security updates"],
      [
        "ساعات تطوير شهرية للتحسينات",
        "Monthly development hours for improvements",
      ],
      ["وقت رد محدد في العقد", "A reply time set in the contract"],
      ["تقرير شهري بما تم", "A monthly report of what was done"],
    ],
  },
  {
    slug: "brand-identity",
    side: "seen",
    art: "identity",
    title: ["تصميم الهوية البصرية", "Brand identity design"],
    summary: [
      "نصمم الشعار والألوان والخطوط والتطبيقات للشركات والمؤسسات في اليمن والخليج، بالعربية والإنجليزية معًا. تستلمون الملفات المصدرية ودليلًا يشرح طريقة الاستخدام.",
      "We design the logo, colors, type and applications for companies and organizations in Yemen and the Gulf, in Arabic and English together. You receive the source files and a guide that explains how to use them.",
    ],
    lead: [
      "نبدأ بفهم من أنت ومن تخاطب، ثم نبني هوية تعمل على الشاشة والمطبوعات واللافتات، بالعربية والإنجليزية.",
      "We start by understanding who you are and who you speak to, then build an identity that works on screen, in print and on signs, in Arabic and English.",
    ],
    why: [
      "نصمم الشعار والخط العربي معاً، لا نضيف العربية في النهاية.",
      "We design the Arabic and Latin forms together, never adding the Arabic at the end.",
    ],
    gets: [
      [
        "شعار بنسخ متعددة للأحجام والألوان",
        "A logo in versions for every size and color",
      ],
      [
        "لوحة ألوان وخطوط عربية وإنجليزية",
        "A color palette and Arabic and Latin type",
      ],
      ["دليل استخدام الهوية", "A brand guidelines document"],
      [
        "تطبيقات أساسية: بطاقات، قوالب، وسائل تواصل",
        "Core applications: cards, templates, social media",
      ],
    ],
  },
  {
    slug: "video-production",
    side: "seen",
    art: "video",
    title: ["التصوير وإنتاج الفيديو", "Photography and video production"],
    summary: [
      "ننتج الأفلام التعريفية والإعلانات وصور المنتجات للشركات والمؤسسات في اليمن والخليج، من الفكرة والنص إلى النسخة النهائية. تستلمون نسخًا جاهزة لكل منصة، بالعربية والإنجليزية.",
      "We produce company films, adverts and product photography for companies and organizations in Yemen and the Gulf, from the idea and script to the final version. You receive versions ready for each platform, in Arabic and English.",
    ],
    lead: [
      "نكتب ونصوّر ونخرج أفلاماً تحكي قصتك في دقائق، ونصوّر منتجاتك وفريقك ومكانك بصور تليق بك.",
      "We write, shoot and direct films that tell your story in minutes, and photograph your products, team and space in a way that does you justice.",
    ],
    why: [
      "نخطط كل لقطة قبل يوم التصوير، فيكون اليوم قصيراً والنتيجة أفضل.",
      "We plan every shot before the shoot day, so the day is shorter and the result is better.",
    ],
    gets: [
      ["فكرة وسيناريو ولوحة قصة", "Concept, script and storyboard"],
      ["تصوير بمعدات احترافية", "A shoot with professional equipment"],
      ["مونتاج وتلوين وصوت", "Editing, color and sound"],
      ["نسخ لكل منصة ومقاس", "Versions for every platform and size"],
    ],
  },
  {
    slug: "motion-graphics",
    side: "seen",
    art: "motion",
    title: ["الموشن جرافيك", "Motion graphics"],
    summary: [
      "فيديوهات موشن تشرح خدمتك أو منتجك ببساطة، وتلفت الانتباه في أول ثلاث ثوانٍ.",
      "Motion videos that explain your service or product simply, and catch attention in the first three seconds.",
    ],
    lead: [
      "الأفكار المعقدة تصل أسرع بالحركة. نصمم فيديوهات موشن قصيرة للشرح والإعلان والمنصات الاجتماعية.",
      "Complex ideas land faster in motion. We make short motion videos for explainers, ads and social platforms.",
    ],
    why: [
      "نبني الحركة على هويتك البصرية، فتبدو كل قطعة جزءاً من علامتك.",
      "We build the motion on your visual identity, so every piece feels like part of your brand.",
    ],
    gets: [
      ["سيناريو وتعليق صوتي", "Script and voice over"],
      ["رسوم وتحريك على هويتك", "Illustration and animation in your identity"],
      ["نسخ عربية وإنجليزية", "Arabic and English versions"],
      ["مقاسات لكل منصة", "Sizes for every platform"],
    ],
  },
  {
    slug: "social-media-management",
    side: "seen",
    art: "social",
    title: ["إدارة حسابات التواصل", "Social media management"],
    summary: [
      "ندير حسابات التواصل للشركات والمؤسسات في اليمن والخليج، من خطة الشهر والتصميم إلى النشر والردود. تعتمدون كل منشور قبل نشره، وتستلمون تقريرًا في نهاية كل شهر.",
      "We manage social media accounts for companies and organizations in Yemen and the Gulf, from the monthly plan and design to publishing and replies. You approve every post before it goes out, and you receive a report at the end of each month.",
    ],
    lead: [
      "نتولى حساباتك بالكامل أو بجانب فريقك: نخطط، ننتج، ننشر، ونتابع التفاعل بنبرة تشبهك.",
      "We run your accounts fully or alongside your team: we plan, produce, post and follow engagement in a voice that sounds like you.",
    ],
    why: [
      "كل شهر يبدأ بخطة توافق عليها، وينتهي بتقرير بأرقام حقيقية.",
      "Every month starts with a plan you approve and ends with a report in real numbers.",
    ],
    gets: [
      ["خطة محتوى شهرية", "A monthly content plan"],
      ["تصميم وكتابة ونشر", "Design, writing and posting"],
      ["متابعة الردود والرسائل", "Replies and messages handled"],
      ["تقرير أداء شهري", "A monthly performance report"],
    ],
  },
  {
    slug: "paid-ads",
    side: "seen",
    art: "ads",
    title: ["الإعلانات الممولة", "Paid ads"],
    summary: [
      "حملات ممولة على المنصات الاجتماعية وجوجل، تستهدف عملاءك الفعليين وتقيس كل ريال.",
      "Paid campaigns on social platforms and Google that reach your real clients and measure every riyal.",
    ],
    lead: [
      "نخطط الحملة من الهدف إلى الجمهور إلى الإعلان نفسه، ونجرب ونحسّن أسبوعياً بناءً على النتائج.",
      "We plan each campaign from the goal to the audience to the ad itself, and test and improve it weekly based on results.",
    ],
    why: [
      "نربط الإعلان بما يحدث بعده في موقعك، فتعرف ما الذي جاء بالعملاء فعلاً.",
      "We connect each ad to what happens next on your site, so you know what really brought clients in.",
    ],
    gets: [
      ["استراتيجية واستهداف", "Strategy and targeting"],
      ["تصميم وكتابة الإعلانات", "Ad design and copy"],
      ["تجارب وتحسين مستمر", "Ongoing tests and improvements"],
      ["تقارير واضحة بالنتائج", "Clear reports on results"],
    ],
  },
  {
    slug: "content-writing",
    side: "seen",
    art: "content",
    title: ["كتابة المحتوى", "Content writing"],
    summary: [
      "نصوص مواقع ومقالات ومحتوى تسويقي بعربية سليمة وإنجليزية طبيعية، يقنع ويظهر في البحث.",
      "Website copy, articles and marketing content in sound Arabic and natural English that persuades and ranks.",
    ],
    lead: [
      "الكلمات تبيع قبل الصور. نكتب نصوص موقعك ومقالاتك ومحتواك التسويقي بلغة واضحة تشبه عملاءك.",
      "Words sell before pictures do. We write your website copy, articles and marketing content in clear language your clients recognize.",
    ],
    why: [
      "نكتب بالعربية والإنجليزية مباشرة، ولا نترجم نصاً من لغة لأخرى حرفياً.",
      "We write directly in Arabic and in English, never translating one word for word into the other.",
    ],
    gets: [
      ["نصوص صفحات الموقع", "Website page copy"],
      ["مقالات تخدم البحث", "Articles written for search"],
      ["نصوص إعلانية ومنشورات", "Ad copy and posts"],
      ["دليل نبرة الصوت", "A tone of voice guide"],
    ],
  },
];

const docs = [];

docs.push({
  _id: "siteSettings",
  _type: "siteSettings",
  brandFull: ls(
    "فيوتشر فيجن للخدمات التقنية والإعلامية",
    "Future Vision for Tech & Media Services",
  ),
  brandShort: ls("فيوتشر فيجن | تقنية وإعلام", "Future Vision | Tech & Media"),
  headline: ls("نصنع ما يُبنى… وما يُرى", "Built to work. Made to be seen."),
  supportingLine: lt(
    "مواقع وتطبيقات وأنظمة، وهوية ومحتوى وإنتاج، لشركات ومؤسسات في اليمن والخليج، تحت سقف واحد.",
    "Websites, apps and systems, plus identity, content and production, for companies and organizations in Yemen and the Gulf, under one roof.",
  ),
  doors: {
    built: {
      intro: lt(
        "مواقع وتطبيقات وأنظمة تُبنى لتعمل، وتبقى تعمل بعد الإطلاق.",
        "Websites, apps and systems built to work, and to keep working after launch.",
      ),
    },
    seen: {
      intro: lt(
        "هوية وأفلام ومحتوى يُصنع ليُرى، ويُتذكَّر.",
        "Identity, film and content made to be seen, and remembered.",
      ),
    },
  },
  foundedYear: 2018,
  logo: image("logo.png"),
  address: {
    locality: ls("صنعاء", "Sanaa"),
    region: ls("أمانة العاصمة", "Amanat Al Asimah"),
  },
  // Placeholders: the real channels live in the real dataset.
  email: "hello@example.com",
  phone: "+967700000000",
  whatsapp: "+967700000001",
  socialLinks: [
    {
      _key: "ig",
      _type: "socialLink",
      platform: "instagram",
      url: "https://www.instagram.com/example",
    },
    {
      _key: "li",
      _type: "socialLink",
      platform: "linkedin",
      url: "https://www.linkedin.com/company/example",
    },
    {
      _key: "x",
      _type: "socialLink",
      platform: "x",
      url: "https://x.com/example",
    },
  ],
  defaultSeo: {
    description: lt(
      "فيوتشر فيجن: استوديو تقنية وإعلام للشركات والمؤسسات في اليمن والخليج. مواقع وتطبيقات وأنظمة، وهوية وأفلام ومحتوى.",
      "Future Vision is a tech and media studio for companies and organizations in Yemen and the Gulf: websites, apps and systems, plus identity, film and content.",
    ),
    shareImage: image("showcase/share.jpg"),
  },
  countryMap: {
    show: true,
    heading: ls("نعمل على توقيت مدينتك", "We work on your city's time"),
    intro: lt(
      "اختر مدينتك. نلتقي بك بالفيديو أو عبر واتساب في الوقت الذي يناسب يومك.",
      "Pick your city. We meet by video or on WhatsApp, at an hour that suits your day.",
    ),
  },
  sa: {
    countryMapHeading: ls(
      "نعمل على توقيت مدينتك في السعودية",
      "On your city's time, across Saudi Arabia",
    ),
    countryMapIntro: lt(
      "اختر مدينتك. نلتقي بك بالفيديو أو عبر واتساب ضمن ساعات عملك.",
      "Pick your city. We meet by video or on WhatsApp, inside your working hours.",
    ),
    supportingLine: lt(
      "مواهب يمنية، بمعايير خليجية: مواقع وتطبيقات وأنظمة، وهوية ومحتوى وإنتاج، تحت سقف واحد.",
      "Yemeni talent, Gulf standards: websites, apps and systems, plus identity, content and production, under one roof.",
    ),
  },
});

// The Built layer and the glyph of each service (spec 0019, AC-6).
const doorFields = {
  "web-development": { layer: "interfaces", glyph: "web" },
  "mobile-apps": { layer: "interfaces", glyph: "mobile" },
  "online-stores": { layer: "interfaces", glyph: "store" },
  "ui-ux-design": { layer: "interfaces", glyph: "design" },
  "ai-agents": { layer: "logic", glyph: "agent" },
  "custom-systems": { layer: "logic", glyph: "system" },
  integrations: { layer: "logic", glyph: "integration" },
  "technical-seo": { layer: "logic", glyph: "seo" },
  "hosting-and-domains": { layer: "ground", glyph: "hosting" },
  "support-and-maintenance": { layer: "ground", glyph: "support" },
  "brand-identity": { glyph: "identity" },
  "video-production": { glyph: "film" },
  "motion-graphics": { glyph: "motion" },
  "social-media-management": { glyph: "social" },
  "paid-ads": { glyph: "ads" },
  "content-writing": { glyph: "writing" },
};

// What a service with a main page shows (spec 0023), as [Arabic, English].
const mainPages = {
  "web-development": {
    page: "web-development",
    deliverables: [
      [
        ["الموقع بالعربية والإنجليزية", "The site in Arabic and English"],
        [
          "يعمل على الجوال والحاسوب، ومجهز لمحركات البحث.",
          "Works on phones and computers, and is ready for search engines.",
        ],
      ],
      [
        ["لوحة التحكم", "The dashboard"],
        [
          "حساب لكل شخص في فريقكم، وصلاحيات حسب دوره.",
          "An account for each person on your team, with access that fits their role.",
        ],
      ],
      [
        ["ملفات التصميم والبرمجة", "Design and code files"],
        [
          "نسلّم الملفات المصدرية كاملة عند انتهاء المشروع.",
          "We hand over all source files when the project ends.",
        ],
      ],
      [
        ["النطاق والحسابات", "Domain and accounts"],
        [
          "تُسجّل باسمكم من اليوم الأول.",
          "Registered in your name from the first day.",
        ],
      ],
      [
        ["تدريب الفريق", "Team training"],
        [
          "جلسة عملية على إضافة المحتوى وتعديله ونشره.",
          "A practical session on adding, editing and publishing content.",
        ],
      ],
    ],
    steps: [
      [
        ["جلسة الفهم", "Discovery session"],
        [
          "نتعرف على عملكم وعملائكم وهدف الموقع.",
          "We learn about your work, your clients and the goal of the site.",
        ],
      ],
      [
        ["نطاق العمل", "Scope of work"],
        [
          "نرسل قائمة الصفحات والوظائف والجدول الزمني مكتوبة لاعتمادها.",
          "We send the list of pages, functions and dates in writing for your approval.",
        ],
      ],
      [
        ["التصميم", "Design"],
        [
          "تراجعون تصميم الصفحات الرئيسية بالعربية والإنجليزية.",
          "You review the main pages in Arabic and English.",
        ],
      ],
      [
        ["التطوير", "Development"],
        [
          "نبني الموقع ولوحة التحكم، وتتابعون التقدم على رابط خاص.",
          "We build the site and the dashboard, and you follow progress on a private link.",
        ],
      ],
      [
        ["المراجعة", "Review"],
        [
          "نختبر الموقع على الجوالات والمتصفحات، ونصحح الملاحظات.",
          "We test the site on phones and browsers and fix your notes.",
        ],
      ],
      [
        ["الإطلاق والتدريب", "Launch and training"],
        [
          "ننشر الموقع، وندرب فريقكم، ونسلّم الملفات.",
          "We publish the site, train your team and hand over the files.",
        ],
      ],
    ],
    costFactors: [
      ["عدد الصفحات وأنواعها", "How many pages, and which types"],
      ["لغة واحدة أو لغتان", "One language or two"],
      [
        "كتابة المحتوى والتصوير، إن لم يكونا جاهزين",
        "Writing and photography, if you don't have them ready",
      ],
      [
        "الربط بالدفع أو الحجز أو أنظمتكم الحالية",
        "Links to payment, booking or your current systems",
      ],
      ["نقل محتوى من موقع قديم", "Moving content from an old site"],
    ],
    needs: [
      ["شخص واحد يعتمد القرارات", "One person who approves decisions"],
      ["الشعار وملفات الهوية", "Your logo and brand files"],
      [
        "معلومات خدماتكم وصور حقيقية لعملكم",
        "Information about your services and real photos of your work",
      ],
      [
        "الدخول إلى النطاق الحالي، إن وجد",
        "Access to your current domain, if you have one",
      ],
    ],
    comparison: {
      intro: [
        "نوصي بالقالب الجاهز حين يكفي عملكم، ونوضح ذلك قبل بدء المشروع.",
        "We recommend a ready template when it is enough for your work, and we say so before the project starts.",
      ],
      other: ["قالب جاهز", "Ready template"],
      ours: ["موقع مخصص", "Custom site"],
      // What is compared, the usual choice, our way.
      rows: [
        [
          ["يناسب", "Good for"],
          ["صفحات قليلة ومحتوى بسيط", "A few pages and simple content"],
          [
            "محتوى كثير أو لغتين أو وظائف خاصة",
            "A lot of content, two languages or special functions",
          ],
        ],
        [
          ["التصميم", "Design"],
          ["شكل مشترك مع مواقع أخرى", "A look shared with other sites"],
          ["تصميم من هوية شركتكم", "A design made from your brand"],
        ],
        [
          ["اللغة العربية", "Arabic"],
          [
            "تختلف جودتها من قالب إلى آخر",
            "Quality varies from one template to another",
          ],
          [
            "مصممة من اليمين منذ البداية",
            "Designed from the right since the start",
          ],
        ],
        [
          ["الربط بأنظمتكم", "Links to your systems"],
          ["محدود بما يدعمه القالب", "Limited to what the template supports"],
          ["يُبنى حسب أنظمتكم", "Built for the systems you use"],
        ],
        [
          ["بدء العمل", "Getting started"],
          ["أسرع", "Faster"],
          ["يحتاج إلى مرحلة تصميم", "Needs a design stage"],
        ],
      ],
    },
    kinds: [
      {
        plan: "company",
        title: ["موقع شركة", "Company site"],
        text: [
          "يعرّف بالشركة وخدماتها وأعمالها، ويوصل الزائر إلى التواصل.",
          "Presents the company, its services and its work, and leads the visitor to get in touch.",
        ],
        parts: [
          ["التعريف بالشركة", "About the company"],
          ["الخدمات", "Services"],
          ["الأعمال", "Work"],
          ["الفريق", "Team"],
          ["طلب التواصل", "Contact request"],
        ],
      },
      {
        plan: "charity",
        title: ["موقع مؤسسة خيرية", "Charity site"],
        text: [
          "يعرض البرامج والتقارير، ويسهّل التبرع والتطوع.",
          "Shows programs and reports, and makes it easy to donate and volunteer.",
        ],
        parts: [
          ["رسالة المؤسسة", "The mission"],
          ["البرامج", "Programs"],
          ["التقارير", "Reports"],
          ["الأخبار", "News"],
          ["التبرع والتطوع", "Donate and volunteer"],
        ],
      },
      {
        plan: "booking",
        title: ["موقع حجوزات", "Booking site"],
        text: [
          "يعرض المواعيد المتاحة للعيادات والفنادق، ويستقبل الحجز مباشرة.",
          "Shows available times for clinics and hotels, and takes the booking directly.",
        ],
        parts: [
          ["الخدمة والفرع", "Service and branch"],
          ["المواعيد المتاحة", "Available times"],
          ["الأطباء أو الغرف", "Doctors or rooms"],
          ["شروط الإلغاء", "Cancellation terms"],
          ["تأكيد الحجز", "Confirm the booking"],
        ],
      },
      {
        plan: "campaign",
        title: ["صفحة حملة", "Campaign page"],
        text: [
          "صفحة واحدة لعرض واحد، ترتبط بالإعلان وتقيس نتيجته.",
          "One page for one offer, linked to the ad and measuring its result.",
        ],
        parts: [
          ["العرض", "The offer"],
          ["فيديو قصير", "A short video"],
          ["التفاصيل", "Details"],
          ["الأسئلة", "Questions"],
          ["نموذج التسجيل", "Sign up form"],
        ],
      },
      {
        plan: "magazine",
        title: ["موقع أخبار أو مجلة", "News site or magazine"],
        text: [
          "ينشر المقالات بسرعة، ويرتبها حسب القسم والكاتب.",
          "Publishes articles quickly and sorts them by section and writer.",
        ],
        parts: [
          ["الخبر الرئيسي", "Lead story"],
          ["أحدث المقالات", "Latest articles"],
          ["الأقسام", "Sections"],
          ["الكتّاب", "Writers"],
          ["الاشتراك", "Subscribe"],
        ],
      },
      {
        plan: "event",
        title: ["موقع فعالية", "Event site"],
        text: [
          "يجمع البرنامج والمتحدثين والمكان والتسجيل.",
          "Brings together the program, speakers, venue and registration.",
        ],
        parts: [
          ["عنوان الفعالية وموعدها", "Event name and date"],
          ["البرنامج", "Program"],
          ["المتحدثون", "Speakers"],
          ["المكان", "Venue"],
          ["التسجيل", "Registration"],
        ],
      },
    ],
    // The last one speaks to clients in Saudi Arabia, so only they see it.
    questions: [
      {
        market: "all",
        question: ["كم يستغرق تطوير الموقع؟", "How long does a website take?"],
        answer: [
          "تعتمد المدة على عدد الصفحات وجاهزية المحتوى. نكتب الجدول الزمني في نطاق العمل قبل البدء.",
          "It depends on the number of pages and how ready the content is. We write the dates into the scope of work before we start.",
        ],
      },
      {
        market: "all",
        question: [
          "هل نستطيع تعديل الموقع بأنفسنا؟",
          "Can we edit the site ourselves?",
        ],
        answer: [
          "نعم. تعدّلون النصوص والصور والصفحات من لوحة التحكم، ونترك لكم دليلًا مختصرًا بعد التدريب.",
          "Yes. You edit text, pictures and pages from the dashboard, and we leave you a short guide after the training.",
        ],
      },
      {
        market: "all",
        question: [
          "هل سيظهر الموقع في نتائج Google؟",
          "Will the site appear on Google?",
        ],
        answer: [
          "نجهز الموقع ليقرأه Google ويفهرسه: السرعة، والعناوين، والبيانات المنظمة، والربط بين اللغتين. ترتيب النتائج يقرره Google، ولا نستطيع ضمانه.",
          "We prepare the site for Google to read and index: speed, headings, structured data and links between the two languages. Google decides the order of results, and we can't guarantee it.",
        ],
      },
      {
        market: "all",
        question: [
          "لدينا موقع قديم. هل ننقله؟",
          "We have an old site. Can you move it?",
        ],
        answer: [
          "ننقل المحتوى المفيد، ونحوّل الروابط القديمة إلى الجديدة حتى يصل إليها الزوار.",
          "We move the useful content and redirect the old links to the new ones so visitors still reach them.",
        ],
      },
      {
        market: "all",
        question: [
          "من يملك الموقع بعد التسليم؟",
          "Who owns the site after handover?",
        ],
        answer: [
          "أنتم. النطاق والحسابات والملفات المصدرية باسمكم.",
          "You do. The domain, accounts and source files are in your name.",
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
  },
  "online-stores": onlineStores,
  "mobile-apps": mobileApps,
  "ai-agents": aiAgents,
  "custom-systems": customSystems,
  "brand-identity": brandIdentity,
  "video-production": videoProduction,
  "social-media-management": socialMedia,
};

const keyed = (name, list, toItem) =>
  list.map((entry, index) => ({
    _key: `${name}-${index + 1}`,
    ...toItem(entry),
  }));
const titledList = (name, list) =>
  keyed(name, list, ([title, text]) => ({
    _type: name,
    title: ls(...title),
    text: lt(...text),
  }));
const lineList = (name, list) => keyed(name, list, (text) => ls(...text));

/** The dashboard fields of a main page; the questions are documents. */
const mainPageFields = (main) => ({
  page: main.page,
  deliverables: titledList("deliverable", main.deliverables),
  steps: titledList("step", main.steps),
  costFactors: lineList("cost", main.costFactors),
  needs: lineList("need", main.needs),
  comparison: {
    intro: lt(...main.comparison.intro),
    other: ls(...main.comparison.other),
    ours: ls(...main.comparison.ours),
    rows: keyed("row", main.comparison.rows, ([label, other, ours]) => ({
      _type: "row",
      label: ls(...label),
      other: ls(...other),
      ours: ls(...ours),
    })),
  },
  kinds: keyed("kind", main.kinds ?? [], ({ plan, title, text, parts }) => ({
    _type: "kind",
    plan,
    title: ls(...title),
    text: lt(...text),
    parts: lineList("part", parts),
  })),
});

services.forEach((service, index) => {
  const [arTitle, enTitle] = service.title;
  docs.push({
    _id: `showcase-service-${service.slug}`,
    _type: "service",
    title: ls(arTitle, enTitle),
    slug: { _type: "slug", current: service.slug },
    side: service.side,
    ...doorFields[service.slug],
    ...(mainPages[service.slug] ? mainPageFields(mainPages[service.slug]) : {}),
    summary: lt(...service.summary),
    body: {
      _type: "localeBlockContent",
      ar: body("ar", {
        lead: service.lead[0],
        why: service.why[0],
        gets: service.gets.map((g) => g[0]),
      }),
      en: body("en", {
        lead: service.lead[1],
        why: service.why[1],
        gets: service.gets.map((g) => g[1]),
      }),
    },
    coverImage: {
      _type: "accessibleImage",
      image: image(`showcase/${service.art}.jpg`),
      alt: ls(
        `تكوين بصري بحرف V لخدمة ${arTitle}`,
        `An abstract V composition for ${enTitle}`,
      ),
      decorative: false,
    },
    showOnHome: index % 3 === 0,
    market: "all",
    visible: true,
    orderRank: `0|${String(100000 + index * 1000).padStart(6, "0")}:`,
  });
});

// The questions of each main page.
for (const [slug, { questions }] of Object.entries(mainPages)) {
  questions.forEach(({ market, question, answer }, index) => {
    docs.push({
      _id: `showcase-faq-${slug}-${index + 1}`,
      _type: "faq",
      question: ls(...question),
      answer: {
        _type: "localeBlockContent",
        ar: [block(answer[0])],
        en: [block(answer[1])],
      },
      services: [
        {
          _key: "service",
          _type: "reference",
          _ref: `showcase-service-${slug}`,
        },
      ],
      market,
      visible: true,
      orderRank: `0|${String(100000 + index * 1000).padStart(6, "0")}:`,
    });
  });
}

const out = join(root, "seed", "showcase.ndjson");
writeFileSync(out, `${docs.map((d) => JSON.stringify(d)).join("\n")}\n`);
console.log(`wrote ${docs.length} documents to ${out}`);
