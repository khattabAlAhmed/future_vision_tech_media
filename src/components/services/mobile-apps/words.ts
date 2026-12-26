import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { Message } from "./booking-state";
import type { PartName } from "./pictures";

// Every word of the Mobile apps page that belongs to a control, a heading or
// an example (spec 0023.3). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings.
//
// Only the page file reads this. The others import types and get their words
// as props, so a visitor never downloads the other language. `words.test.ts`
// checks that.

/** The sample app. The service center is invented, and the page says so. */
export interface AppWords {
  name: string;
  pick: string;
  minutes: string;
  services: Record<PartName, { name: string; minutes: number }>;
  service: string;
  day: string;
  time: string;
  today: string;
  tomorrow: string;
  confirm: string;
  back: string;
  /** A booking the center has, and one the phone keeps. */
  done: Note;
  kept: Note;
  see: string;
  tabs: { book: string; mine: string };
  none: string;
  cancel: string;
  got: string;
  wait: string;
  banner: string;
}

export interface StageWords {
  /** The breadcrumb's name in a screen reader's list of navigations. */
  path: string;
  quote: string;
  try: string;
  note: string;
  internet: string;
  on: string;
  off: string;
  open: string;
  close: string;
  /** The sheet of what has reached the center. */
  center: { title: string; empty: string; off: string };
  messages: Record<Message, string>;
  app: AppWords;
}

export interface SystemsWords extends Note {
  drag: string;
  names: { ios: string; android: string };
  list: readonly Note[];
  /** The one screen both systems draw. */
  screen: { title: string; remind: string };
}

export interface RouteWords extends Note {
  start: Note;
  stores: Record<"a" | "b", { name: string; stops: readonly Note[] }>;
  live: Note;
  after: string;
  updates: readonly Note[];
  note: string;
}

export interface AppsWords {
  stage: StageWords;
  /** With the internet on, off, and on again. */
  how: readonly [string, string, string];
  systems: SystemsWords;
  route: RouteWords;
  answers: AnswersWords;
}

const note = (title: string, text: string): Note => ({ title, text });

export const appsWords: Record<Locale, AppsWords> = {
  ar: {
    stage: {
      path: "مسار الصفحة",
      quote: "اطلبوا عرض سعر",
      try: "احجزوا موعدًا، ثم اقطعوا الإنترنت واحجزوا مرة أخرى",
      note: "تطبيق تجريبي لمركز صيانة سيارات. لا تُرسل المواعيد إلى أحد.",
      internet: "الإنترنت",
      on: "متصل",
      off: "مقطوع",
      open: "فتح التطبيق على كامل الشاشة",
      close: "إغلاق التطبيق",
      center: {
        title: "ما وصل إلى المركز",
        empty: "لا توجد مواعيد جديدة.",
        off: "لا يصل شيء أثناء الانقطاع.",
      },
      messages: {
        start: "اختاروا خدمة ووقتًا من التطبيق.",
        sent: "وصل الموعد إلى المركز. اقطعوا الإنترنت الآن واحجزوا موعدًا آخر.",
        cut: "انقطع الإنترنت. ما زال التطبيق يعرض الخدمات والمواعيد المحفوظة على الهاتف.",
        kept: "حُفظ الموعد على الهاتف. أعيدوا الاتصال وسيُرسل تلقائيًا.",
        back: "عاد الاتصال، ووصل الموعد المحفوظ إلى المركز.",
        idle: "عاد الاتصال.",
      },
      app: {
        name: "مركز الصيانة",
        pick: "اختيار الخدمة",
        minutes: "دقيقة",
        services: {
          oil: { name: "تغيير الزيت", minutes: 30 },
          tire: { name: "فحص الإطارات", minutes: 20 },
          battery: { name: "فحص البطارية", minutes: 15 },
        },
        service: "الخدمة",
        day: "اليوم",
        time: "الوقت",
        today: "اليوم",
        tomorrow: "غدًا",
        confirm: "تأكيد الموعد",
        back: "رجوع",
        done: note("تم حجز الموعد", "وصل الموعد إلى المركز."),
        kept: note(
          "حُفظ الموعد على الهاتف",
          "سيُرسل إلى المركز عند عودة الاتصال.",
        ),
        see: "عرض مواعيدي",
        tabs: { book: "الحجز", mine: "مواعيدي" },
        none: "لا توجد مواعيد بعد.",
        cancel: "إلغاء الموعد",
        got: "وصل إلى المركز",
        wait: "بانتظار الاتصال",
        banner: "لا يوجد اتصال. يمكنكم متابعة الحجز.",
      },
    },
    how: [
      "يعرض التطبيق الخدمات والمواعيد المحفوظة على الهاتف.",
      "يُحفظ الحجز على الهاتف عند انقطاع الاتصال.",
      "يُرسل الحجز إلى المركز تلقائيًا عند عودة الاتصال.",
    ],
    systems: {
      title: "تطبيق واحد على iPhone وAndroid",
      text: "نكتب التطبيق مرة واحدة، ثم نضبط ما يختلف بين النظامين. اسحبوا المقبض لمقارنة الشاشة نفسها.",
      drag: "مقارنة iPhone وAndroid",
      names: { ios: "iPhone", android: "Android" },
      list: [
        note(
          "الرجوع",
          "سحب من حافة الشاشة في iPhone، وإيماءة النظام أو زره في Android.",
        ),
        note(
          "عناصر التحكم",
          "التبويبات والأزرار وقوائم الاختيار بالشكل المعتاد في كل نظام.",
        ),
        note(
          "الأذونات والإشعارات",
          "نطلب كل إذن عند الحاجة إليه، حسب قواعد النظام.",
        ),
        note(
          "أحجام الشاشات",
          "من الهواتف الصغيرة إلى القابلة للطي والأجهزة اللوحية.",
        ),
      ],
      screen: { title: "موعد جديد", remind: "تذكير قبل الموعد" },
    },
    route: {
      title: "من التطوير إلى المتجرين",
      text: "لكل متجر متطلباته. نتولى المسارين بحسابات باسم شركتكم.",
      start: note("التطوير", "نسخة تجريبية تصل إلى هواتف فريقكم."),
      stores: {
        a: {
          name: "App Store",
          stops: [
            note(
              "حساب Apple للمطورين",
              "باسم المنشأة. يحتاج إلى رقم D-U-N-S وموقع إلكتروني يعمل، وشخص مفوض بالتوقيع.",
            ),
            note("TestFlight", "تجربة التطبيق على أجهزة iPhone قبل النشر."),
            note(
              "صفحة التطبيق",
              "الصور والوصف وبيانات الخصوصية بالعربية والإنجليزية.",
            ),
            note("مراجعة Apple", "نعالج الملاحظات إن وُجدت ونعيد الإرسال."),
          ],
        },
        b: {
          name: "Google Play",
          stops: [
            note(
              "حساب Google Play للمنشأة",
              "يحتاج إلى رقم D-U-N-S وموقع وبيانات تواصل موثقة.",
            ),
            note(
              "الاختبار المغلق",
              "إلزامي للحسابات الشخصية الجديدة: 12 مختبرًا لمدة 14 يومًا.",
            ),
            note("صفحة التطبيق", "الصور والوصف ونموذج سلامة البيانات."),
            note("مراجعة Google", "نعالج الملاحظات إن وُجدت ونعيد الإرسال."),
          ],
        },
      },
      live: note("التطبيق في المتجرين", "يبحث عنه عملاؤكم وينزّلونه."),
      after: "بعد الإطلاق",
      updates: [
        note(
          "إصدارات الأنظمة",
          "تطلب Google Play أن تستهدف التحديثات إصدارًا حديثًا من Android. منذ 31 أغسطس 2026 المطلوب هو Android 16.",
        ),
        note(
          "إصلاح الأعطال",
          "تصلنا تقارير الأعطال من التطبيق، ونصلحها في التحديث التالي.",
        ),
        note("المحتوى", "تعدّلونه من لوحة الإدارة، ويظهر دون تحديث التطبيق."),
        note("وظائف جديدة", "تُضاف بنطاق عمل مكتوب."),
      ],
      note: "تقرر Apple وGoogle قبول التطبيق ومدة المراجعة. رقم D-U-N-S معرّف للشركات تصدره Dun & Bradstreet، وهو مجاني في معظم الدول.",
    },
    answers: {
      compare: { title: "موقع للجوال أو تطبيق" },
      receive: { title: "ما يستلمه فريقكم" },
      cost: {
        cost: note("ما يحدد التكلفة", "نرسل عرض السعر بعد أن نعرف هذه النقاط:"),
        needs: note(
          "ما نحتاجه منكم",
          "وجود هذه الأشياء من البداية يختصر وقت المشروع:",
        ),
      },
      steps: { title: "مراحل العمل على تطبيقكم" },
      work: { title: "أعمال مرتبطة" },
      faq: { title: "أسئلة العملاء عن التطبيقات" },
      quote: {
        title: "اطلبوا عرض سعر لتطبيقكم",
        text: "اكتبوا لنا من سيستخدم التطبيق وماذا سيفعل فيه، وهل يرتبط بنظام قائم. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
        whatsapp: "تواصلوا عبر واتساب",
        email: "أرسلوا بريدًا إلكترونيًا",
      },
      others: { title: "خدمات ترتبط بالتطبيقات" },
    },
  },
  en: {
    stage: {
      path: "Path to this page",
      quote: "Request a quote",
      try: "Book an appointment, then turn the internet off and book again",
      note: "A sample app for a car service center. The bookings are not sent to anyone.",
      internet: "Internet",
      on: "On",
      off: "Off",
      open: "Open the app full screen",
      close: "Close the app",
      center: {
        title: "What has reached the center",
        empty: "No new bookings.",
        off: "Nothing arrives while the internet is off.",
      },
      messages: {
        start: "Pick a service and a time in the app.",
        sent: "The booking reached the center. Now turn the internet off and book another one.",
        cut: "The internet is off. The app still shows the services and times saved on the phone.",
        kept: "The booking is saved on the phone. Turn the internet back on and it sends by itself.",
        back: "The internet is back, and the saved booking has reached the center.",
        idle: "The internet is back.",
      },
      app: {
        name: "Service center",
        pick: "Choose a service",
        minutes: "min",
        services: {
          oil: { name: "Oil change", minutes: 30 },
          tire: { name: "Tire check", minutes: 20 },
          battery: { name: "Battery check", minutes: 15 },
        },
        service: "Service",
        day: "Day",
        time: "Time",
        today: "Today",
        tomorrow: "Tomorrow",
        confirm: "Confirm booking",
        back: "Back",
        done: note("Booked", "The booking has reached the center."),
        kept: note(
          "Saved on the phone",
          "It will be sent to the center when the internet is back.",
        ),
        see: "See my bookings",
        tabs: { book: "Book", mine: "My bookings" },
        none: "No bookings yet.",
        cancel: "Cancel booking",
        got: "Received by the center",
        wait: "Waiting for the internet",
        banner: "No internet. You can keep booking.",
      },
    },
    how: [
      "The app shows the services and times saved on the phone.",
      "When the internet drops, the booking is saved on the phone.",
      "When it returns, the booking is sent to the center automatically.",
    ],
    systems: {
      title: "One app on iPhone and Android",
      text: "We write the app once, then adjust what differs between the two systems. Drag the handle to compare the same screen.",
      drag: "Compare iPhone and Android",
      names: { ios: "iPhone", android: "Android" },
      list: [
        note(
          "Going back",
          "A swipe from the edge of the screen on iPhone, and the system's gesture or button on Android.",
        ),
        note(
          "Controls",
          "Tabs, buttons and pickers in the form people know on each system.",
        ),
        note(
          "Permissions and notifications",
          "We ask for each permission when it is needed, by the system's rules.",
        ),
        note("Screen sizes", "From small phones to foldables and tablets."),
      ],
      screen: { title: "New booking", remind: "Remind me before" },
    },
    route: {
      title: "From development to both stores",
      text: "Each store has its own requirements. We handle both routes, under accounts in your company's name.",
      start: note("Development", "A test version reaches your team's phones."),
      stores: {
        a: {
          name: "App Store",
          stops: [
            note(
              "Apple developer account",
              "In the organization's name. It needs a D-U-N-S number, a working website and a person with authority to sign.",
            ),
            note("TestFlight", "The app is tried on iPhones before release."),
            note(
              "The app's page",
              "Pictures, description and privacy details in Arabic and English.",
            ),
            note("Apple's review", "We fix any notes and send it again."),
          ],
        },
        b: {
          name: "Google Play",
          stops: [
            note(
              "Google Play organization account",
              "It needs a D-U-N-S number, a website and verified contact details.",
            ),
            note(
              "Closed testing",
              "Required for new personal accounts: 12 testers for 14 days.",
            ),
            note(
              "The app's page",
              "Pictures, description and the data safety form.",
            ),
            note("Google's review", "We fix any notes and send it again."),
          ],
        },
      },
      live: note(
        "The app is on both stores",
        "Your customers can find it and install it.",
      ),
      after: "After launch",
      updates: [
        note(
          "System versions",
          "Google Play asks updates to target a recent version of Android. Since August 31, 2026 that is Android 16.",
        ),
        note(
          "Fixing crashes",
          "Crash reports reach us from the app, and we fix them in the next update.",
        ),
        note(
          "Content",
          "You edit it from the dashboard, and it shows without an app update.",
        ),
        note("New functions", "Added under a written scope of work."),
      ],
      note: "Apple and Google decide whether an app is accepted and how long the review takes. A D-U-N-S number is a company identifier issued by Dun & Bradstreet. It is free in most countries.",
    },
    answers: {
      compare: { title: "A mobile website or an app" },
      receive: { title: "What your team receives" },
      cost: {
        cost: note(
          "What affects the cost",
          "We send a quote once we know these points:",
        ),
        needs: note(
          "What we need from you",
          "Having these from the start shortens the project:",
        ),
      },
      steps: { title: "The stages of your app" },
      work: { title: "Related work" },
      faq: { title: "What clients ask about apps" },
      quote: {
        title: "Request a quote for your app",
        text: "Tell us who will use the app, what they will do in it, and whether it connects to a system you have. We'll reply with our next questions or a written scope of work.",
        whatsapp: "Message us on WhatsApp",
        email: "Send us an email",
      },
      others: { title: "Services that work with your app" },
    },
  },
};
