import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { FieldName, PartName, SayName } from "./machine-state";
import type { RowState } from "./rows";

// Every word of the Custom systems page that belongs to a control, a heading
// or an example (spec 0023.5). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings. The
// numbers of the examples are in samples.ts, one time for both languages.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. {part}, {parts}, {field} and
// {role} are names the page fills.

type Two = readonly [string, string];
type Three = readonly [string, string, string];
type Four = readonly [string, string, string, string];

/** What one field shows on the machine's screens. */
export interface FieldWords {
  name: string;
  /** What the big button enters. */
  event: string;
  /** The first one sees everything. */
  roles: Three;
  /** When, who or what, and the kind. `add` is what an entry brings. */
  book: { name: string; rows: readonly Three[]; add: Three };
  people: { name: string; rows: readonly Two[]; add: Two };
  stock: { name: string; rows: Three };
  /** What is paid, and what is waiting. */
  money: { name: string; labels: Two };
  tasks: { name: string; rows: readonly Two[]; add: Two };
  alerts: { name: string; last: string; add: string };
  report: { name: string; label: string };
}

/** The sheet that the machine prints. */
export interface PaperWords {
  title: string;
  field: string;
  parts: string;
  roles: string;
  note: string;
  whatsapp: string;
  email: string;
  /** In their place, when site settings holds neither. */
  contact: string;
  again: string;
}

export interface MachineWords {
  try: string;
  note: string;
  field: string;
  parts: string;
  add: string;
  remove: string;
  role: string;
  hidden: string;
  now: string;
  week: string;
  left: string;
  /** The report, when it is the only part. */
  alone: string;
  print: string;
  paper: PaperWords;
  say: Record<SayName, string>;
  about: Record<PartName, string>;
  fields: Record<FieldName, FieldWords>;
}

export interface StageWords {
  quote: string;
  machine: MachineWords;
}

export interface SheetWords extends Note {
  /** How to move the roller, for a page with code. */
  hint: string;
  /** The name of the roller's control. */
  drag: string;
  file: string;
  record: string;
  columns: Four;
  /** Each row as it came, and clean. Its state is in rows.ts. */
  rows: readonly { raw: Four; clean: Four }[];
  states: Record<RowState, string>;
  tally: Record<RowState, string>;
  say: Record<"start" | "part" | "done", string>;
}

export interface FieldsWords extends Note {
  columns: Three;
  rows: readonly Three[];
}

export interface LinksWords extends Note {
  items: readonly Note[];
}

export interface SystemWords extends AnswersWords {
  stage: StageWords;
  how: Three;
  sheet: SheetWords;
  fields: FieldsWords;
  links: LinksWords;
}

export const systemWords: Record<Locale, SystemWords> = {
  ar: {
    stage: {
      quote: "اطلبوا عرض سعر",
      machine: {
        try: "اختاروا مجالكم وركّبوا نظامكم",
        note: "مثال توضيحي. الأسماء والأرقام غير حقيقية.",
        field: "المجال",
        parts: "أجزاء النظام",
        add: "إضافة",
        remove: "إزالة",
        role: "المفتاح",
        hidden: "لا يظهر لهذا الدور",
        now: "الآن",
        week: "آخر سبعة أيام",
        left: "بقي",
        alone: "أضيفوا جزءًا آخر ليقرأ منه التقرير.",
        print: "طباعة ورقة الطلب",
        paper: {
          title: "نظام مخصص",
          field: "المجال",
          parts: "الأجزاء",
          roles: "الأدوار",
          note: "لا يصلنا شيء حتى تضغطوا الإرسال.",
          whatsapp: "إرسال عبر واتساب",
          email: "إرسال بالبريد",
          contact: "افتحوا صفحة التواصل",
          again: "تعديل النظام",
        },
        say: {
          start: "أضيفوا الأجزاء التي تحتاجون إليها، ثم اضغطوا الزر البرتقالي.",
          add: "أُضيف جزء {part}. اضغطوا الزر البرتقالي لتجربته.",
          remove: "أُزيل جزء {part}.",
          field: "تغيّر المجال إلى {field}. الأجزاء نفسها، والمحتوى مختلف.",
          event: "أُدخلت المعلومة مرة واحدة، ووصلت إلى: {parts}.",
          none: "لا توجد أجزاء بعد. أضيفوا جزءًا واحدًا على الأقل.",
          role: "المفتاح على دور {role}. أُغلقت الأجزاء التي لا تخص هذا الدور.",
          boss: "المفتاح على دور {role}. كل الأجزاء ظاهرة.",
          paper: "ورقة الطلب جاهزة، وفيها اختياراتكم.",
        },
        about: {
          book: "من سيحضر ومتى",
          people: "بيانات كل شخص وسجله",
          stock: "ما بقي وما يجب طلبه",
          money: "ما دُفع وما ينتظر الدفع",
          tasks: "من سيفعل ماذا",
          alerts: "رسائل تذكير وتأكيد",
          report: "أرقام اليوم والأسبوع",
        },
        fields: {
          clinic: {
            name: "عيادة",
            event: "وصول حجز جديد",
            roles: ["المدير", "الاستقبال", "المحاسب"],
            book: {
              name: "المواعيد",
              rows: [
                ["9:00", "أمل ن.", "كشف"],
                ["9:30", "سالم ع.", "متابعة"],
                ["10:15", "هدى م.", "كشف"],
              ],
              add: ["11:00", "ناصر ق.", "كشف"],
            },
            people: {
              name: "المرضى",
              rows: [
                ["سالم ع.", "آخر زيارة قبل شهر"],
                ["هدى م.", "ملف جديد"],
              ],
              add: ["ناصر ق.", "ملف جديد"],
            },
            stock: { name: "المستلزمات", rows: ["قفازات", "شاش", "إبر"] },
            money: { name: "المدفوعات", labels: ["مدفوعة", "بانتظار الدفع"] },
            tasks: {
              name: "المهام",
              rows: [
                ["تجهيز غرفة 2", "منى"],
                ["الاتصال بالمختبر", "وليد"],
              ],
              add: ["تجهيز ملف ناصر ق.", "منى"],
            },
            alerts: {
              name: "التنبيهات",
              last: "تذكير بموعد هدى م. الساعة 10:15",
              add: "تأكيد موعد ناصر ق. الساعة 11:00",
            },
            report: { name: "التقارير", label: "المواعيد" },
          },
          charity: {
            name: "مؤسسة خيرية",
            event: "تسجيل مستفيد جديد",
            roles: ["المدير", "الباحث الميداني", "المحاسب"],
            book: {
              name: "الزيارات",
              rows: [
                ["8:30", "أسرة ع. م.", "زيارة أولى"],
                ["10:00", "أسرة س. ح.", "متابعة"],
                ["11:30", "أسرة ن. أ.", "تسليم"],
              ],
              add: ["1:00", "أسرة ر. ص.", "زيارة أولى"],
            },
            people: {
              name: "المستفيدون",
              rows: [
                ["أسرة س. ح.", "5 أفراد"],
                ["أسرة ن. أ.", "7 أفراد"],
              ],
              add: ["أسرة ر. ص.", "4 أفراد"],
            },
            stock: {
              name: "السلال الغذائية",
              rows: ["سلة صغيرة", "سلة كبيرة", "حليب أطفال"],
            },
            money: { name: "التبرعات", labels: ["مستلمة", "بانتظار التحويل"] },
            tasks: {
              name: "المهام",
              rows: [
                ["توزيع السلال", "فؤاد"],
                ["مراجعة الملفات", "سمية"],
              ],
              add: ["زيارة أسرة ر. ص.", "فؤاد"],
            },
            alerts: {
              name: "التنبيهات",
              last: "موعد التسليم لأسرة ن. أ. الساعة 11:30",
              add: "موعد الزيارة لأسرة ر. ص. الساعة 1:00",
            },
            report: { name: "التقارير", label: "المستفيدون" },
          },
          store: {
            name: "محل تجاري",
            event: "وصول طلب جديد",
            roles: ["المدير", "البائع", "المحاسب"],
            book: {
              name: "التوصيل",
              rows: [
                ["12:00", "طلب 318", "قيد التجهيز"],
                ["1:30", "طلب 319", "مع المندوب"],
                ["3:00", "طلب 320", "جديد"],
              ],
              add: ["4:30", "طلب 321", "جديد"],
            },
            people: {
              name: "العملاء",
              rows: [
                ["بشير ك.", "6 طلبات"],
                ["لمياء د.", "طلب واحد"],
              ],
              add: ["عمّار ف.", "عميل جديد"],
            },
            stock: { name: "المخزون", rows: ["عطر", "بخور", "مبخرة"] },
            money: { name: "المبيعات", labels: ["مدفوعة", "عند الاستلام"] },
            tasks: {
              name: "المهام",
              rows: [
                ["جرد الرف 3", "رائد"],
                ["تصوير المنتجات", "شيماء"],
              ],
              add: ["تجهيز طلب 321", "رائد"],
            },
            alerts: {
              name: "التنبيهات",
              last: "طلب 319 مع المندوب الآن",
              add: "تأكيد طلب 321 للعميل",
            },
            report: { name: "التقارير", label: "الطلبات" },
          },
          events: {
            name: "قاعة مناسبات",
            event: "وصول حجز جديد",
            roles: ["المدير", "المنسق", "المحاسب"],
            book: {
              name: "الحجوزات",
              rows: [
                ["الخميس", "زفاف", "القاعة الكبرى"],
                ["الجمعة", "حفل تخرج", "القاعة 2"],
                ["السبت", "مؤتمر", "القاعة الكبرى"],
              ],
              add: ["الأحد", "ورشة عمل", "القاعة 2"],
            },
            people: {
              name: "العملاء",
              rows: [
                ["ياسر ب.", "حجزان"],
                ["شركة تدريب", "4 حجوزات"],
              ],
              add: ["أروى ج.", "عميل جديد"],
            },
            stock: { name: "التجهيزات", rows: ["كراسي", "طاولات", "سماعات"] },
            money: { name: "الدفعات", labels: ["مدفوعة", "دفعة ثانية"] },
            tasks: {
              name: "المهام",
              rows: [
                ["ترتيب القاعة 2", "حمزة"],
                ["تأكيد الضيافة", "رنا"],
              ],
              add: ["تجهيز ورشة الأحد", "حمزة"],
            },
            alerts: {
              name: "التنبيهات",
              last: "تذكير بالدفعة الثانية لحجز الجمعة",
              add: "تأكيد حجز الأحد للعميل",
            },
            report: { name: "التقارير", label: "الحجوزات" },
          },
        },
      },
    },
    how: [
      "يُدخل الموظف المعلومة مرة واحدة.",
      "تصل إلى كل جزء يحتاج إليها في النظام.",
      "يرى كل شخص ما يسمح به دوره.",
    ],
    sheet: {
      title: "من ملفات Excel إلى سجل مرتب",
      text: "ننقل بياناتكم الحالية إلى النظام ونراجعها معكم.",
      hint: "اسحبوا الأسطوانة إلى أسفل لتروا ما يحدث لكل صف.",
      drag: "تمرير الأسطوانة على الصفوف",
      file: "العملاء نسخة 3 نهائي.xlsx",
      record: "سجل العملاء",
      columns: ["الاسم", "الهاتف", "المدينة", "آخر زيارة"],
      rows: [
        {
          raw: ["احمد  صالح", "0777•••412", "صنعا", "3-7-26"],
          clean: ["أحمد صالح", "+967 777 ••• 412", "صنعاء", "3 يوليو 2026"],
        },
        {
          raw: ["أحمد صالح", "777•••412", "Sanaa", "2026/7/3"],
          clean: ["أحمد صالح", "+967 777 ••• 412", "صنعاء", "3 يوليو 2026"],
        },
        {
          raw: ["منى عبدالله", "00967733•••905", "عدن ", "12/6/2026"],
          clean: ["منى عبد الله", "+967 733 ••• 905", "عدن", "12 يونيو 2026"],
        },
        {
          raw: ["شركة النور", "", "تعز", "يونيو"],
          clean: ["شركة النور", "الرقم ناقص", "تعز", "اليوم ناقص"],
        },
        {
          raw: ["خالد  يحيى", "+967 71•••• 338", "الحديده", "1.5.26"],
          clean: ["خالد يحيى", "+967 71• ••• 338", "الحديدة", "1 مايو 2026"],
        },
        {
          raw: ["سعاد محمد", "0770•••160", "إب", "28-4-2026"],
          clean: ["سعاد محمد", "+967 770 ••• 160", "إب", "28 أبريل 2026"],
        },
        {
          raw: ["محمد", "0735•••771", "؟", "9/9/25"],
          clean: ["محمد", "+967 735 ••• 771", "المدينة ناقصة", "9 سبتمبر 2025"],
        },
      ],
      states: {
        ok: "جاهز",
        merged: "دُمج مع الصف المكرر",
        check: "بانتظار قراركم",
      },
      tally: {
        ok: "صفوف جاهزة",
        merged: "صفوف مكررة دُمجت",
        check: "صفوف بانتظار قراركم",
      },
      say: {
        start: "سبعة صفوف كما وصلت من الملف.",
        part: "تُصحح الأسماء والأرقام والتواريخ مع مرور الأسطوانة.",
        done: "لا نحذف صفًا ولا نكمل معلومة ناقصة دون موافقتكم.",
      },
    },
    fields: {
      title: "أمثلة حسب المجال",
      text: "نبدأ من عملكم اليومي. هذه أمثلة على ما يجمعه النظام في كل مجال.",
      columns: ["المجال", "ما يديره النظام", "من يستخدمه"],
      rows: [
        [
          "العيادات والمراكز الطبية",
          "المواعيد وملفات المرضى والمستلزمات والمدفوعات",
          "الاستقبال والأطباء والمحاسب",
        ],
        [
          "المؤسسات الخيرية",
          "المستفيدون والزيارات والتوزيع والتبرعات",
          "الباحثون الميدانيون والمخزن والإدارة",
        ],
        [
          "المحلات وشركات التوزيع",
          "الطلبات والمخزون والتوصيل والمبيعات",
          "البائعون والمندوبون والمحاسب",
        ],
        [
          "قاعات المناسبات",
          "الحجوزات والتجهيزات والدفعات والمهام",
          "المنسقون والمحاسب",
        ],
        [
          "مراكز التدريب والمدارس",
          "التسجيل والجداول والحضور والرسوم",
          "شؤون الطلاب والمدربون",
        ],
        [
          "شركات الصيانة والمقاولات",
          "أوامر العمل والفنيون وقطع الغيار والعقود",
          "المشرفون والفنيون",
        ],
      ],
    },
    links: {
      title: "يرتبط بما تستخدمونه",
      text: "نتحقق من إمكانية الربط مع كل نظام قبل اعتماد نطاق العمل.",
      items: [
        {
          title: "واتساب والرسائل القصيرة",
          text: "تأكيد المواعيد والتذكير بها.",
        },
        {
          title: "بوابات الدفع والمحافظ",
          text: "تسجيل الدفعة عند وصولها، إذا وفّر المزوّد واجهة ربط.",
        },
        { title: "برنامج المحاسبة", text: "ترحيل الفواتير دون إدخالها مرتين." },
        { title: "أجهزة البصمة", text: "الحضور والانصراف في ملف كل موظف." },
        {
          title: "منصة فاتورة في السعودية",
          text: "ربط الفواتير الإلكترونية للمنشآت المشمولة بمرحلة الربط والتكامل.",
        },
        {
          title: "الموقع والمتجر والتطبيق",
          text: "يصل الطلب إلى النظام عند إرساله.",
        },
      ],
    },
    compare: { title: "برنامج جاهز أو نظام مخصص" },
    receive: { title: "ما يستلمه فريقكم" },
    cost: {
      cost: {
        title: "ما يحدد التكلفة",
        text: "نرسل عرض السعر بعد أن نعرف هذه النقاط:",
      },
      needs: {
        title: "ما نحتاجه منكم",
        text: "وجود هذه الأشياء من البداية يختصر وقت المشروع:",
      },
    },
    steps: { title: "مراحل بناء النظام" },
    work: { title: "أعمال مرتبطة" },
    faq: { title: "أسئلة العملاء عن الأنظمة" },
    quote: {
      title: "اطلبوا عرض سعر لنظامكم",
      text: "اكتبوا لنا ما يفعله فريقكم اليوم على الورق أو في Excel. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
      whatsapp: "تواصلوا عبر واتساب",
      email: "أرسلوا بريدًا إلكترونيًا",
    },
    others: { title: "خدمات ترتبط بالأنظمة" },
  },
  en: {
    stage: {
      quote: "Request a quote",
      machine: {
        try: "Choose your field and build your system",
        note: "An example. The names and numbers are made up.",
        field: "Field",
        parts: "Parts of the system",
        add: "Add",
        remove: "Remove",
        role: "Key",
        hidden: "Not shown to this role",
        now: "Now",
        week: "Last seven days",
        left: "left",
        alone: "Add another part for the report to read from.",
        print: "Print the request sheet",
        paper: {
          title: "Custom system",
          field: "Field",
          parts: "Parts",
          roles: "Roles",
          note: "Nothing reaches us until you press send.",
          whatsapp: "Send on WhatsApp",
          email: "Send by email",
          contact: "Open the contact page",
          again: "Change the system",
        },
        say: {
          start: "Add the parts you need, then press the orange button.",
          add: "{part} was added. Press the orange button to try it.",
          remove: "{part} was removed.",
          field:
            "The field is now {field}. The same parts, with different content.",
          event: "Entered once, and it reached: {parts}.",
          none: "There are no parts yet. Add at least one.",
          role: "The key is on {role}. Parts outside this role are closed.",
          boss: "The key is on {role}. Every part is open.",
          paper: "The request sheet is ready with your choices.",
        },
        about: {
          book: "Who is coming, and when",
          people: "Each person's details and history",
          stock: "What is left and what to order",
          money: "What is paid and what is waiting",
          tasks: "Who does what",
          alerts: "Reminders and confirmations",
          report: "Today's and this week's numbers",
        },
        fields: {
          clinic: {
            name: "Clinic",
            event: "A new booking arrives",
            roles: ["Manager", "Reception", "Accountant"],
            book: {
              name: "Appointments",
              rows: [
                ["9:00", "Amal N.", "Checkup"],
                ["9:30", "Salem A.", "Follow up"],
                ["10:15", "Huda M.", "Checkup"],
              ],
              add: ["11:00", "Nasser Q.", "Checkup"],
            },
            people: {
              name: "Patients",
              rows: [
                ["Salem A.", "Last visit a month ago"],
                ["Huda M.", "New file"],
              ],
              add: ["Nasser Q.", "New file"],
            },
            stock: { name: "Supplies", rows: ["Gloves", "Gauze", "Needles"] },
            money: { name: "Payments", labels: ["Paid", "Waiting"] },
            tasks: {
              name: "Tasks",
              rows: [
                ["Prepare room 2", "Mona"],
                ["Call the lab", "Waleed"],
              ],
              add: ["Prepare Nasser Q.'s file", "Mona"],
            },
            alerts: {
              name: "Alerts",
              last: "Reminder for Huda M. at 10:15",
              add: "Confirmed: Nasser Q. at 11:00",
            },
            report: { name: "Reports", label: "Appointments" },
          },
          charity: {
            name: "Charity",
            event: "A new beneficiary is registered",
            roles: ["Manager", "Field worker", "Accountant"],
            book: {
              name: "Visits",
              rows: [
                ["8:30", "Family A. M.", "First visit"],
                ["10:00", "Family S. H.", "Follow up"],
                ["11:30", "Family N. A.", "Delivery"],
              ],
              add: ["1:00", "Family R. S.", "First visit"],
            },
            people: {
              name: "Beneficiaries",
              rows: [
                ["Family S. H.", "5 people"],
                ["Family N. A.", "7 people"],
              ],
              add: ["Family R. S.", "4 people"],
            },
            stock: {
              name: "Food baskets",
              rows: ["Small basket", "Large basket", "Baby milk"],
            },
            money: { name: "Donations", labels: ["Received", "Waiting"] },
            tasks: {
              name: "Tasks",
              rows: [
                ["Hand out baskets", "Fuad"],
                ["Review the files", "Sumaya"],
              ],
              add: ["Visit family R. S.", "Fuad"],
            },
            alerts: {
              name: "Alerts",
              last: "Delivery to family N. A. at 11:30",
              add: "Visit to family R. S. at 1:00",
            },
            report: { name: "Reports", label: "Beneficiaries" },
          },
          store: {
            name: "Shop",
            event: "A new order arrives",
            roles: ["Manager", "Salesperson", "Accountant"],
            book: {
              name: "Deliveries",
              rows: [
                ["12:00", "Order 318", "Being packed"],
                ["1:30", "Order 319", "With the courier"],
                ["3:00", "Order 320", "New"],
              ],
              add: ["4:30", "Order 321", "New"],
            },
            people: {
              name: "Customers",
              rows: [
                ["Basheer K.", "6 orders"],
                ["Lamia D.", "1 order"],
              ],
              add: ["Ammar F.", "New customer"],
            },
            stock: { name: "Stock", rows: ["Perfume", "Incense", "Burner"] },
            money: { name: "Sales", labels: ["Paid", "On delivery"] },
            tasks: {
              name: "Tasks",
              rows: [
                ["Count shelf 3", "Raed"],
                ["Photograph products", "Shaima"],
              ],
              add: ["Pack order 321", "Raed"],
            },
            alerts: {
              name: "Alerts",
              last: "Order 319 is with the courier",
              add: "Order 321 confirmed to the customer",
            },
            report: { name: "Reports", label: "Orders" },
          },
          events: {
            name: "Event hall",
            event: "A new booking arrives",
            roles: ["Manager", "Coordinator", "Accountant"],
            book: {
              name: "Bookings",
              rows: [
                ["Thursday", "Wedding", "Main hall"],
                ["Friday", "Graduation", "Hall 2"],
                ["Saturday", "Conference", "Main hall"],
              ],
              add: ["Sunday", "Workshop", "Hall 2"],
            },
            people: {
              name: "Clients",
              rows: [
                ["Yasser B.", "2 bookings"],
                ["Training company", "4 bookings"],
              ],
              add: ["Arwa J.", "New client"],
            },
            stock: {
              name: "Equipment",
              rows: ["Chairs", "Tables", "Speakers"],
            },
            money: { name: "Payments", labels: ["Paid", "Second payment"] },
            tasks: {
              name: "Tasks",
              rows: [
                ["Arrange hall 2", "Hamza"],
                ["Confirm catering", "Rana"],
              ],
              add: ["Set up Sunday's workshop", "Hamza"],
            },
            alerts: {
              name: "Alerts",
              last: "Reminder: second payment for Friday",
              add: "Sunday's booking confirmed to the client",
            },
            report: { name: "Reports", label: "Bookings" },
          },
        },
      },
    },
    how: [
      "An employee enters the information once.",
      "It reaches every part of the system that needs it.",
      "Each person sees what their role allows.",
    ],
    sheet: {
      title: "From Excel files to a clean record",
      text: "We move your current data into the system and review it with you.",
      hint: "Drag the roller down to see what happens to each row.",
      drag: "Move the roller over the rows",
      file: "clients copy 3 final.xlsx",
      record: "Client record",
      columns: ["Name", "Phone", "City", "Last visit"],
      rows: [
        {
          raw: ["ahmed  saleh", "0777•••412", "Sanaa ", "3-7-26"],
          clean: ["Ahmed Saleh", "+967 777 ••• 412", "Sana'a", "3 July 2026"],
        },
        {
          raw: ["Ahmed Saleh", "777•••412", "صنعاء", "2026/7/3"],
          clean: ["Ahmed Saleh", "+967 777 ••• 412", "Sana'a", "3 July 2026"],
        },
        {
          raw: ["Mona abdullah", "00967733•••905", "ADEN", "12/6/2026"],
          clean: ["Mona Abdullah", "+967 733 ••• 905", "Aden", "12 June 2026"],
        },
        {
          raw: ["Alnoor co", "", "Taiz", "June"],
          clean: ["Alnoor Co.", "Number missing", "Taiz", "Day missing"],
        },
        {
          raw: ["Khaled  yahya", "+967 71•••• 338", "Hodeida", "1.5.26"],
          clean: ["Khaled Yahya", "+967 71• ••• 338", "Hodeidah", "1 May 2026"],
        },
        {
          raw: ["suad mohammed", "0770•••160", "ibb", "28-4-2026"],
          clean: ["Suad Mohammed", "+967 770 ••• 160", "Ibb", "28 April 2026"],
        },
        {
          raw: ["Mohammed", "0735•••771", "?", "9/9/25"],
          clean: [
            "Mohammed",
            "+967 735 ••• 771",
            "City missing",
            "9 September 2025",
          ],
        },
      ],
      states: {
        ok: "Ready",
        merged: "Merged with its duplicate",
        check: "Waiting for your decision",
      },
      tally: {
        ok: "rows ready",
        merged: "duplicates merged",
        check: "rows waiting for your decision",
      },
      say: {
        start: "Seven rows as they came in the file.",
        part: "Names, numbers and dates are corrected as the roller passes.",
        done: "We don't delete a row or fill in missing information without your approval.",
      },
    },
    fields: {
      title: "Examples by field",
      text: "We start from your daily work. These are examples of what the system brings together in each field.",
      columns: ["Field", "What the system runs", "Who uses it"],
      rows: [
        [
          "Clinics and medical centers",
          "Appointments, patient files, supplies and payments",
          "Reception, doctors and the accountant",
        ],
        [
          "Charities",
          "Beneficiaries, visits, distribution and donations",
          "Field workers, the warehouse and management",
        ],
        [
          "Shops and distributors",
          "Orders, stock, delivery and sales",
          "Salespeople, couriers and the accountant",
        ],
        [
          "Event halls",
          "Bookings, equipment, payments and tasks",
          "Coordinators and the accountant",
        ],
        [
          "Training centers and schools",
          "Registration, timetables, attendance and fees",
          "Student affairs and trainers",
        ],
        [
          "Maintenance and contracting",
          "Work orders, technicians, spare parts and contracts",
          "Supervisors and technicians",
        ],
      ],
    },
    links: {
      title: "It connects to what you use",
      text: "We check that each system can be connected before the scope is approved.",
      items: [
        {
          title: "WhatsApp and SMS",
          text: "Confirming bookings and sending reminders.",
        },
        {
          title: "Payment gateways and wallets",
          text: "Recording a payment when it arrives, if the provider offers a way to connect.",
        },
        {
          title: "Accounting software",
          text: "Passing invoices on without entering them twice.",
        },
        {
          title: "Fingerprint devices",
          text: "Attendance in each employee's file.",
        },
        {
          title: "The Fatoora platform in Saudi Arabia",
          text: "Connecting electronic invoices for businesses included in the integration phase.",
        },
        {
          title: "Your website, store and app",
          text: "The order reaches the system when it is sent.",
        },
      ],
    },
    compare: { title: "Ready made software or a custom system" },
    receive: { title: "What your team receives" },
    cost: {
      cost: {
        title: "What affects the cost",
        text: "We send a quote once we know these points:",
      },
      needs: {
        title: "What we need from you",
        text: "Having these from the start shortens the project:",
      },
    },
    steps: { title: "The stages of your system" },
    work: { title: "Related work" },
    faq: { title: "What clients ask about systems" },
    quote: {
      title: "Request a quote for your system",
      text: "Tell us what your team does today on paper or in Excel. We'll reply with our next questions or a written scope of work.",
      whatsapp: "Message us on WhatsApp",
      email: "Send us an email",
    },
    others: { title: "Services that work with your system" },
  },
};
