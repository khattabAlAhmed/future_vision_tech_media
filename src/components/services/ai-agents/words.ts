import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { ChannelName, SystemName } from "./board-names";
import type { Said } from "./desk-state";
import type { AskName, HandedAsk, PaperName, Step } from "./showroom";

// Every word of the AI agents page that belongs to a control, a heading or an
// example (spec 0023.4). What an editor would change comes from the dashboard:
// the title, the summary, and the lists under the headings of `answers`.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. The showroom is invented, and
// the page says so. The page fills {file}, {to} and {gist}.

export interface AskWords {
  /** Which Arabic it is written in. */
  tongue: string;
  text: string;
  /** The message as the customer wrote it, where `text` is its translation. */
  original?: string;
  /** What the assistant understood. */
  gist: string;
  reply: string;
}

/** A conversation that goes to a person: to whom, and with what summary. */
export interface PassWords {
  to: string;
  summary: string;
}

export interface SheetWords {
  name: string;
  lines: readonly [string, string, string];
}

export interface ExampleWords {
  invite: string;
  /** Shown where the lamp can be moved by hand. */
  hint: string;
  note: string;
  /** The names of the parts. */
  messages: string;
  papers: string;
  reply: string;
  tape: string;
  team: string;
  noSlips: string;
  source: string;
  line: string;
  take: string;
  back: string;
  /** On the empty place of a paper. */
  gone: string;
  fixed: string;
  live: string;
  again: string;
  say: Record<Said["key"], string>;
  /** What the tape says before each thing the assistant did. */
  did: Record<Step["did"], string>;
  sheets: Record<PaperName, SheetWords>;
  asks: Record<AskName, AskWords>;
  passes: Record<HandedAsk, PassWords>;
  /** The paper with the answer is away. */
  missing: PassWords & { reply: string; noOrders: string };
}

export interface DeskWords {
  quote: string;
  example: ExampleWords;
}

export interface BoardWords {
  title: string;
  text: string;
  sides: { channel: string; system: string };
  /** `when` and a system's `then` are the two halves of one sentence. */
  channels: Record<ChannelName, { name: string; when: string; note: string }>;
  systems: Record<SystemName, { name: string; then: string }>;
}

export interface LimitsWords {
  title: string;
  text: string;
  /** Does by itself, passes to the team, does not do. */
  lists: readonly { title: string; items: readonly string[] }[];
  mistakes: string;
}

export interface ConversationsWords {
  title: string;
  text: string;
  points: readonly Note[];
}

export interface AgentWords {
  desk: DeskWords;
  how: readonly string[];
  board: BoardWords;
  limits: LimitsWords;
  conversations: ConversationsWords;
  answers: AnswersWords;
}

export const agentWords: Record<Locale, AgentWords> = {
  ar: {
    desk: {
      quote: "اطلبوا عرض سعر",
      example: {
        invite: "اختاروا سؤالًا وتابعوا المساعد وهو يبحث عن الجواب",
        hint: "حرّكوا المصباح فوق الملفات",
        note: "مثال توضيحي لمعرض أجهزة منزلية. الأسئلة والأجوبة مكتوبة مسبقًا لشرح طريقة العمل.",
        messages: "رسائل العملاء",
        papers: "ملفات المعرض",
        reply: "رد المساعد",
        tape: "ما فعله المساعد",
        team: "ما وصل إلى الفريق",
        noSlips: "لا توجد محادثات محوّلة.",
        source: "المصدر",
        line: "السطر",
        take: "إبعاد الملف",
        back: "إعادة الملف",
        gone: "أُبعد عن الطاولة",
        fixed: "تعليمات ثابتة",
        live: "نظام متصل",
        again: "اسألوا مرة أخرى",
        say: {
          read: "يقرأ المساعد الرسالة ويبحث في الملفات.",
          answer:
            "وجد المساعد الجواب في {file}. أبعدوا هذا الملف عن الطاولة واسألوا مرة أخرى.",
          hand: "حوّل المساعد المحادثة إلى {to} مع ملخصها.",
          missing:
            "ملف {file} ليس على الطاولة. لم يجد المساعد الجواب، فحوّل السؤال إلى الفريق.",
          taken: "أُبعد ملف {file}. اسألوا عنه الآن.",
          back: "عاد ملف {file} إلى الطاولة.",
        },
        did: {
          read: "فهم الرسالة",
          look: "بحث في",
          found: "وجد",
          rule: "التعليمات",
          none: "لم يجد الجواب في الملفات",
          reply: "ردّ على العميل",
          hand: "حوّل المحادثة إلى",
        },
        sheets: {
          delivery: {
            name: "التوصيل والتركيب",
            lines: [
              "التوصيل داخل المدينة خلال يومي عمل.",
              "التوصيل إلى إب وتعز خلال 5 أيام عمل.",
              "تركيب الغسالة والثلاجة مشمول مع التوصيل.",
            ],
          },
          returns: {
            name: "الاستبدال والاسترجاع",
            lines: [
              "الاسترجاع خلال 7 أيام والكرتون مغلق.",
              "المنتج المفتوح يُستبدل إذا كان فيه عيب مصنعي.",
              "الفاتورة مطلوبة في الحالتين.",
            ],
          },
          warranty: {
            name: "الضمان",
            lines: [
              "الثلاجات والغسالات: سنتان.",
              "الأجهزة الصغيرة: سنة واحدة.",
              "لا يشمل الضمان الكسر أو تذبذب الكهرباء.",
            ],
          },
          branches: {
            name: "الفروع وأوقات العمل",
            lines: [
              "السبت إلى الخميس من 9 صباحًا إلى 9 مساءً.",
              "الجمعة من 4 عصرًا إلى 9 مساءً.",
              "مواقف السيارات خلف المعرض.",
            ],
          },
          rules: {
            name: "تعليمات للمساعد",
            lines: [
              "الخصم يقرره فريق المبيعات فقط.",
              "الشكاوى والكسر تُحوّل إلى خدمة العملاء.",
              "لا تجب عن موضوع خارج المعرض.",
            ],
          },
          orders: {
            name: "نظام الطلبات",
            lines: [
              "4182: خرج من المستودع، التسليم غدًا من 4 إلى 8 مساءً.",
              "4190: قيد التجهيز.",
              "4201: تم التسليم.",
            ],
          },
        },
        asks: {
          deliver: {
            tongue: "لهجة يمنية",
            text: "بتوصلوا لا إب؟ وكم يوم يشتي؟",
            gist: "سؤال عن التوصيل إلى إب ومدته",
            reply:
              "نعم، نوصل إلى إب خلال 5 أيام عمل. تركيب الغسالة والثلاجة مشمول مع التوصيل.",
          },
          return: {
            tongue: "لهجة خليجية",
            text: "أبغى أرجّع الخلاط، ما فتحته للحين. يصير؟",
            gist: "طلب استرجاع منتج لم يُفتح",
            reply:
              "نعم، يمكنكم إرجاعه خلال 7 أيام من الشراء ما دام الكرتون مغلقًا ومعكم الفاتورة.",
          },
          warranty: {
            tongue: "لهجة يمنية",
            text: "الثلاجة حقي خربت بعد سنة ونص، عادها على الضمان؟",
            gist: "سؤال عن ضمان ثلاجة بعد سنة ونصف",
            reply:
              "ضمان الثلاجات سنتان، فما زالت ضمن المدة. لا يشمل الضمان الأعطال الناتجة عن الكسر أو تذبذب الكهرباء، ويحدد الفني السبب عند الفحص.",
          },
          track: {
            tongue: "لهجة خليجية",
            text: "وين وصل طلبي؟ رقمه 4182",
            gist: "متابعة الطلب رقم 4182",
            reply:
              "خرج طلبكم رقم 4182 من المستودع، والتسليم غدًا بين 4 و8 مساءً.",
          },
          discount: {
            tongue: "لهجة يمنية",
            text: "راعوني بالسعر وباشلّها اليوم",
            gist: "طلب خصم مع استعداد للشراء اليوم",
            reply:
              "الخصم يقرره فريق المبيعات. حوّلت طلبكم إليهم الآن وسيردون عليكم هنا.",
          },
          broken: {
            tongue: "لهجة خليجية",
            text: "الشاشة وصلتني مكسورة وأبي أحد يكلمني",
            gist: "شكوى من كسر، ويطلب التحدث مع شخص",
            reply:
              "نعتذر عمّا حدث. حوّلت الشكوى إلى خدمة العملاء، ويمكنكم إرسال صورة الكسر هنا ليبدؤوا بها.",
          },
        },
        passes: {
          discount: {
            to: "فريق المبيعات",
            summary:
              "يريد العميل خصمًا وهو مستعد للشراء اليوم. لم يحصل على أي وعد.",
          },
          broken: {
            to: "خدمة العملاء",
            summary:
              "وصلت الشاشة مكسورة ويريد العميل التحدث مع شخص. طُلبت منه صورة.",
          },
        },
        missing: {
          reply:
            "لم أجد جواب سؤالكم في ملفات المعرض. حوّلته إلى الفريق وسيرد عليكم هنا.",
          noOrders:
            "لا أستطيع الوصول إلى نظام الطلبات الآن. حوّلت رقم طلبكم إلى الفريق وسيرد عليكم هنا.",
          to: "الفريق",
          summary: "سؤال بلا جواب في الملفات: {gist}.",
        },
      },
    },
    how: [
      "يبحث المساعد عن الجواب في ملفات شركتكم وأنظمتها.",
      "يرد على العميل، ويسجل المصدر الذي أخذ منه الجواب.",
      "إذا لم يجد الجواب، يحوّل المحادثة إلى فريقكم مع ملخصها.",
    ],
    board: {
      title: "أين يعمل المساعد وبماذا يرتبط",
      text: "اختاروا قناة من جهة ونظامًا من الجهة الأخرى، وسيظهر ما يستطيع المساعد فعله بينهما.",
      sides: { channel: "القنوات", system: "الأنظمة" },
      channels: {
        site: {
          name: "الموقع",
          when: "يكتب العميل في موقعكم،",
          note: "نافذة محادثة داخل الموقع، تظهر في الصفحات التي تختارونها.",
        },
        whatsapp: {
          name: "واتساب",
          when: "يكتب العميل على واتساب،",
          note: "عبر WhatsApp Business Platform. يمكن الرد بحرية خلال 24 ساعة من آخر رسالة للعميل، وبعدها تُستخدم رسائل معتمدة من WhatsApp.",
        },
        instagram: {
          name: "إنستغرام",
          when: "يكتب العميل في رسائل إنستغرام،",
          note: "يرد على الرسائل الخاصة في الحساب المهني لشركتكم.",
        },
        staff: {
          name: "فريقكم",
          when: "يسأل الموظف من الداخل،",
          note: "مساعد لموظفيكم فقط، يبحث في السياسات والملفات الداخلية.",
        },
      },
      systems: {
        files: {
          name: "ملفات الشركة",
          then: "فيجيب المساعد من السياسات والكتيبات ويذكر المصدر.",
        },
        orders: {
          name: "نظام الطلبات",
          then: "فيقرأ المساعد حالة الطلب ويذكر موعد التسليم.",
        },
        dates: {
          name: "جدول المواعيد",
          then: "فيعرض المساعد الأوقات المتاحة ويحجز الوقت المختار.",
        },
        people: {
          name: "الموظفون",
          then: "فيحوّل المساعد المحادثة إلى الشخص المناسب مع ملخصها.",
        },
      },
    },
    limits: {
      title: "حدود المساعد",
      text: "نكتب هذه الحدود معكم قبل التشغيل، ويمكنكم تعديلها لاحقًا.",
      lists: [
        {
          title: "يفعله وحده",
          items: [
            "يجيب من ملفاتكم",
            "يسأل عن التفاصيل الناقصة",
            "يجمع بيانات الطلب أو الموعد",
            "يرد خارج أوقات العمل",
          ],
        },
        {
          title: "يحوّله إلى فريقكم",
          items: [
            "الشكاوى والحالات الحساسة",
            "الخصومات والاستثناءات",
            "الأسئلة التي لا يجد لها جوابًا",
            "كل عميل يطلب التحدث مع شخص",
          ],
        },
        {
          title: "لا يفعله",
          items: [
            "الوعد بسعر أو خصم",
            "إخفاء أنه ذكاء اصطناعي",
            "طلب كلمات المرور أو أرقام البطاقات",
            "تعديل سجل دون صلاحية تحددونها",
          ],
        },
      ],
      mistakes:
        "كل مساعد ذكي قد يخطئ. لذلك نربط الجواب بمصدره، ونختبره بأسئلة حقيقية قبل الإطلاق، ونراجع المحادثات بعده.",
    },
    conversations: {
      title: "الخصوصية وحفظ المحادثات",
      text: "نوضح هذه النقاط كتابةً قبل بدء المشروع.",
      points: [
        {
          title: "ما يعرفه العميل",
          text: "تبدأ المحادثة برسالة توضح أنه يتحدث مع ذكاء اصطناعي.",
        },
        {
          title: "مزوّد الذكاء الاصطناعي",
          text: "تُعالج الرسائل لدى مزوّد خارجي. نكتب اسمه وشروط بياناته في نطاق العمل.",
        },
        {
          title: "تدريب النماذج",
          text: "نستخدم خدمات مدفوعة تنص شروطها على عدم استخدام محادثاتكم في التدريب.",
        },
        {
          title: "الحفظ والحذف",
          text: "تحددون مدة حفظ المحادثات ومن يستطيع قراءتها.",
        },
        {
          title: "البيانات في السعودية",
          text: "يضع نظام حماية البيانات الشخصية شروطًا على نقل البيانات خارج المملكة. نراجعها مع مستشاركم القانوني قبل اختيار الاستضافة.",
        },
      ],
    },
    answers: {
      compare: { title: "ردود جاهزة أو مساعد ذكي" },
      receive: { title: "ما يستلمه فريقكم" },
      cost: {
        cost: {
          title: "ما يحدد التكلفة",
          text: "نرسل عرض السعر بعد أن نعرف هذه النقاط. رسوم مزوّد الذكاء الاصطناعي وواتساب منفصلة، ونوضحها قبل البدء:",
        },
        needs: {
          title: "ما نحتاجه منكم",
          text: "وجود هذه الأشياء من البداية يختصر وقت المشروع:",
        },
      },
      steps: { title: "مراحل بناء المساعد" },
      work: { title: "أعمال مرتبطة" },
      faq: { title: "أسئلة العملاء عن المساعد الذكي" },
      quote: {
        title: "اطلبوا عرض سعر لمساعدكم الذكي",
        text: "اكتبوا لنا الأسئلة التي تتكرر عند عملائكم والقناة التي تصل منها. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
        whatsapp: "تواصلوا عبر واتساب",
        email: "أرسلوا بريدًا إلكترونيًا",
      },
      others: { title: "خدمات ترتبط بالمساعد الذكي" },
    },
  },
  en: {
    desk: {
      quote: "Request a quote",
      example: {
        invite: "Pick a question and watch the assistant look for the answer",
        hint: "Move the lamp over the files",
        note: "An example for a made up home appliance showroom. The questions and answers are written in advance to show how it works.",
        messages: "Customer messages",
        papers: "The showroom's files",
        reply: "The assistant's reply",
        tape: "What the assistant did",
        team: "What reached the team",
        noSlips: "No conversations handed over.",
        source: "Source",
        line: "Line",
        take: "Take the file away",
        back: "Put the file back",
        gone: "Off the table",
        fixed: "Fixed instructions",
        live: "Connected system",
        again: "Ask again",
        say: {
          read: "The assistant reads the message and searches the files.",
          answer:
            "The assistant found the answer in {file}. Take that file off the table and ask again.",
          hand: "The assistant passed the conversation to {to} with a summary.",
          missing:
            "{file} is not on the table. The assistant found no answer, so it passed the question to the team.",
          taken: "{file} is off the table. Ask about it now.",
          back: "{file} is back on the table.",
        },
        did: {
          read: "Understood the message",
          look: "Searched",
          found: "Found",
          rule: "Instructions",
          none: "Found no answer in the files",
          reply: "Replied to the customer",
          hand: "Passed the conversation to",
        },
        sheets: {
          delivery: {
            name: "Delivery and installation",
            lines: [
              "Delivery inside the city within 2 working days.",
              "Delivery to Ibb and Taiz within 5 working days.",
              "Washing machine and fridge installation is included with delivery.",
            ],
          },
          returns: {
            name: "Exchanges and returns",
            lines: [
              "Returns within 7 days, in the sealed box.",
              "An opened product is exchanged if it has a factory fault.",
              "The invoice is needed in both cases.",
            ],
          },
          warranty: {
            name: "Warranty",
            lines: [
              "Fridges and washing machines: two years.",
              "Small appliances: one year.",
              "Breakage and power surges are not covered.",
            ],
          },
          branches: {
            name: "Branches and hours",
            lines: [
              "Saturday to Thursday, 9 AM to 9 PM.",
              "Friday, 4 PM to 9 PM.",
              "Parking is behind the showroom.",
            ],
          },
          rules: {
            name: "Instructions for the assistant",
            lines: [
              "Only the sales team decides discounts.",
              "Complaints and breakage go to customer service.",
              "Do not answer about anything outside the showroom.",
            ],
          },
          orders: {
            name: "Order system",
            lines: [
              "4182: left the warehouse, delivery tomorrow from 4 to 8 PM.",
              "4190: being prepared.",
              "4201: delivered.",
            ],
          },
        },
        asks: {
          deliver: {
            tongue: "Written in Yemeni Arabic",
            text: "Do you deliver to Ibb? How many days does it take?",
            original: "بتوصلوا لا إب؟ وكم يوم يشتي؟",
            gist: "A question about delivery to Ibb and how long it takes",
            reply:
              "Yes, we deliver to Ibb within 5 working days. Installing a washing machine or fridge is included with delivery.",
          },
          return: {
            tongue: "Written in Gulf Arabic",
            text: "I want to return the blender. I haven't opened it yet. Is that okay?",
            original: "أبغى أرجّع الخلاط، ما فتحته للحين. يصير؟",
            gist: "A request to return an unopened product",
            reply:
              "Yes, you can return it within 7 days of purchase as long as the box is sealed and you have the invoice.",
          },
          warranty: {
            tongue: "Written in Yemeni Arabic",
            text: "My fridge broke after a year and a half. Is it still under warranty?",
            original: "الثلاجة حقي خربت بعد سنة ونص، عادها على الضمان؟",
            gist: "A question about a fridge's warranty after a year and a half",
            reply:
              "Fridges have a two year warranty, so yours is still within the period. Breakage and power surges are not covered, and the technician identifies the cause during the check.",
          },
          track: {
            tongue: "Written in Gulf Arabic",
            text: "Where is my order? The number is 4182",
            original: "وين وصل طلبي؟ رقمه 4182",
            gist: "Tracking order number 4182",
            reply:
              "Your order 4182 has left the warehouse. Delivery is tomorrow between 4 and 8 PM.",
          },
          discount: {
            tongue: "Written in Yemeni Arabic",
            text: "Give me a better price and I'll take it today",
            original: "راعوني بالسعر وباشلّها اليوم",
            gist: "Asks for a discount and is ready to buy today",
            reply:
              "The sales team decides discounts. I have passed your request to them, and they will reply to you here.",
          },
          broken: {
            tongue: "Written in Gulf Arabic",
            text: "The screen arrived broken and I want someone to talk to me",
            original: "الشاشة وصلتني مكسورة وأبي أحد يكلمني",
            gist: "A complaint about breakage, asking to talk to a person",
            reply:
              "We are sorry this happened. I passed the complaint to customer service, and you can send a photo of the damage here so they can start with it.",
          },
        },
        passes: {
          discount: {
            to: "the sales team",
            summary:
              "The customer wants a discount and is ready to buy today. No promise was made.",
          },
          broken: {
            to: "customer service",
            summary:
              "The screen arrived broken and the customer wants to talk to a person. A photo was requested.",
          },
        },
        missing: {
          reply:
            "I couldn't find the answer to your question in the showroom's files. I passed it to the team, and they will reply to you here.",
          noOrders:
            "I can't reach the order system right now. I passed your order number to the team, and they will reply to you here.",
          to: "the team",
          summary: "A question with no answer in the files: {gist}.",
        },
      },
    },
    how: [
      "The assistant looks for the answer in your company's files and systems.",
      "It replies to the customer and records the source of the answer.",
      "If it finds no answer, it passes the conversation to your team with a summary.",
    ],
    board: {
      title: "Where the assistant works and what it connects to",
      text: "Pick a channel on one side and a system on the other to see what the assistant can do between them.",
      sides: { channel: "Channels", system: "Systems" },
      channels: {
        site: {
          name: "Website",
          when: "A customer writes on your website,",
          note: "A chat window inside the site, on the pages you choose.",
        },
        whatsapp: {
          name: "WhatsApp",
          when: "A customer writes on WhatsApp,",
          note: "Through the WhatsApp Business Platform. Free replies are allowed for 24 hours after the customer's last message. After that, templates approved by WhatsApp are used.",
        },
        instagram: {
          name: "Instagram",
          when: "A customer writes in Instagram messages,",
          note: "It replies to private messages in your company's professional account.",
        },
        staff: {
          name: "Your team",
          when: "An employee asks from the inside,",
          note: "An assistant for your staff only, searching internal policies and files.",
        },
      },
      systems: {
        files: {
          name: "Company files",
          then: "and the assistant answers from your policies and guides and names the source.",
        },
        orders: {
          name: "Order system",
          then: "and the assistant reads the order's status and gives the delivery time.",
        },
        dates: {
          name: "Appointments",
          then: "and the assistant shows the free times and books the chosen one.",
        },
        people: {
          name: "Your staff",
          then: "and the assistant passes the conversation to the right person with a summary.",
        },
      },
    },
    limits: {
      title: "The assistant's limits",
      text: "We write these limits with you before it goes live, and you can change them later.",
      lists: [
        {
          title: "Does by itself",
          items: [
            "Answers from your files",
            "Asks for missing details",
            "Collects the details of a request or booking",
            "Replies outside working hours",
          ],
        },
        {
          title: "Passes to your team",
          items: [
            "Complaints and sensitive cases",
            "Discounts and exceptions",
            "Questions it finds no answer to",
            "Any customer who asks for a person",
          ],
        },
        {
          title: "Does not do",
          items: [
            "Promise a price or a discount",
            "Hide that it is AI",
            "Ask for passwords or card numbers",
            "Change a record without a permission you set",
          ],
        },
      ],
      mistakes:
        "Any AI assistant can make mistakes. So we tie each answer to its source, test it with real questions before launch, and review the conversations after it.",
    },
    conversations: {
      title: "Privacy and stored conversations",
      text: "We put these points in writing before the project starts.",
      points: [
        {
          title: "What the customer knows",
          text: "The conversation opens with a message that says they are talking to AI.",
        },
        {
          title: "The AI provider",
          text: "Messages are processed by an outside provider. We write its name and data terms in the scope of work.",
        },
        {
          title: "Model training",
          text: "We use paid services whose terms say your conversations are not used for training.",
        },
        {
          title: "Storage and deletion",
          text: "You decide how long conversations are kept and who can read them.",
        },
        {
          title: "Data in Saudi Arabia",
          text: "The Personal Data Protection Law sets conditions on moving data outside the Kingdom. We go through them with your legal adviser before choosing the hosting.",
        },
      ],
    },
    answers: {
      compare: { title: "Ready replies or an AI assistant" },
      receive: { title: "What your team receives" },
      cost: {
        cost: {
          title: "What affects the cost",
          text: "We send a quote once we know these points. Fees from the AI provider and WhatsApp are separate, and we explain them before the start:",
        },
        needs: {
          title: "What we need from you",
          text: "Having these from the start shortens the project:",
        },
      },
      steps: { title: "The stages of your assistant" },
      work: { title: "Related work" },
      faq: { title: "What clients ask about AI assistants" },
      quote: {
        title: "Request a quote for your assistant",
        text: "Tell us the questions your customers repeat and the channel they come from. We'll reply with our next questions or a written scope of work.",
        whatsapp: "Message us on WhatsApp",
        email: "Send us an email",
      },
      others: { title: "Services that work with your assistant" },
    },
  },
};
