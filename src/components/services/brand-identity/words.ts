import type { Locale } from "@/lib/i18n/editions";

import type { AnswersWords, Note } from "../shared/words";
import type { GlassName, Group } from "./glass";
import type { Told } from "./glass-state";
import type { Fact, Reading } from "./letters-state";
import type { UseName } from "./logo-uses";
import type { Person } from "./people";
import type { WindowName } from "./pictures";

// Every word of the Brand identity page that belongs to a control, a heading
// or an example (spec 0023.6). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under the headings of
// `answers`.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. Lawza is invented, and the page
// says so. The page fills {n}, {group}, {glass}, {shape}, {a}, {b}, {c}, {x}
// and {y}.

export interface BenchWords {
  invite: string;
  note: string;
  /** Under the name on the card. */
  trade: string;
  shape: string;
  shapes: Record<WindowName, string>;
  groups: Record<Group, string>;
  glass: Record<GlassName, string>;
  suggest: string;
  /** What the picture shows: the sign, the card and the box. */
  things: readonly [string, string, string];
  check: { title: string; ratio: string; clear: string; weak: string };
  say: Record<Told["kind"] | "near", string>;
  /** What is true instead where the picture of the room cannot change. */
  still: { invite: string; color: string; shape: string };
}

export interface RoomWords {
  quote: string;
  bench: BenchWords;
}

export interface LettersWords extends Note {
  thick: string;
  /** The two ends of the range. */
  thin: string;
  thickest: string;
  /** The English word, and the two ways to write it. */
  word: string;
  drawn: string;
  ready: string;
  match: string;
  back: string;
  drag: string;
  facts: Record<Fact, string>;
  say: Record<Reading, string>;
}

export interface LogoWords extends Note {
  open: string;
  close: string;
  parts: Record<"wings" | "eye" | "direction", Note>;
  size: string;
  uses: Record<UseName, Note>;
  /** The short name beside the mark. */
  brand: string;
}

export interface FileWords {
  who: string;
  file: string;
  use: string;
  know: string;
}

export interface FilesWords extends Note {
  ask: string;
  labels: Omit<FileWords, "who">;
  people: Record<Person, FileWords>;
}

export interface IdentityWords {
  room: RoomWords;
  how: readonly [string, string, string];
  letters: LettersWords;
  logo: LogoWords;
  files: FilesWords;
  answers: AnswersWords;
}

export const identityWords: Record<Locale, IdentityWords> = {
  ar: {
    room: {
      quote: "اطلبوا عرض سعر",
      bench: {
        invite:
          "غيّروا زجاج النافذة وتابعوا الهوية على اللافتة والبطاقة والعلبة",
        note: "مثال توضيحي مرسوم بالحاسوب. «لوزة» اسم محل حلويات غير حقيقي صممنا له هذه الهوية.",
        trade: "حلويات ومكسرات",
        shape: "شكل النافذة",
        shapes: {
          flower: "الزهرة",
          branch: "الغصن",
          lattice: "الشبكة",
        },
        groups: {
          a: "اللون الأول",
          b: "اللون الثاني",
          c: "اللون الثالث",
        },
        glass: {
          ruby: "رمّاني",
          coral: "مرجاني",
          honey: "عسلي",
          leaf: "أخضر",
          sea: "فيروزي",
          night: "كحلي",
          plum: "بنفسجي",
          ink: "أخضر داكن",
        },
        suggest: "اقتراح ألوان",
        things: ["اللافتة", "البطاقة", "العلبة"],
        check: {
          title: "وضوح الاسم على اللافتة",
          ratio: "{n} إلى 1",
          clear: "واضح",
          weak: "ضعيف",
        },
        say: {
          start: "النافذة والعلامة ونقش العلبة من شكل واحد، هو حبة اللوز.",
          color: "{group}: {glass}. تغيّر على اللافتة والبطاقة والعلبة.",
          shape: "شكل {shape}. تغيّرت العلامة ونقش العلبة معه.",
          set: "ألوان مقترحة: {a} و{b} و{c}.",
          near: "{x} و{y} متقاربان، فتضيع تفاصيل النقش.",
        },
        still: {
          invite: "غيّروا زجاج النافذة وتابعوا ألوان النقش والاسم",
          color: "{group}: {glass}. تغيّر في النافذة والنقش.",
          shape: "شكل {shape}. تغيّر النقش معه.",
        },
      },
    },
    how: [
      "العلامة والنقش من شكل واحد.",
      "لكل لون دور محدد.",
      "القواعد نفسها تعمل على اللافتة والبطاقة والعلبة.",
    ],
    letters: {
      title: "الاسم العربي والإنجليزي في رسم واحد",
      text: "نرسم الاسم باللغتين في الوقت نفسه. تشترك الكلمتان في الدائرة والسُّمك وخط الأساس، فتبدوان من عائلة واحدة.",
      thick: "سُمك الحروف",
      thin: "رفيع",
      thickest: "سميك",
      word: "الكلمة الإنجليزية",
      drawn: "رسم مشترك",
      ready: "خط إنجليزي جاهز",
      match: "طابقوا الواو مع حرف a",
      back: "أعيدوا الكلمة إلى مكانها",
      drag: "اسحبوا الكلمة الإنجليزية فوق العربية",
      facts: {
        circle: "الدائرة نفسها في الواو والتاء المربوطة وحرف a",
        height: "ارتفاع واحد للام وحرف l",
        baseline: "خط أساس واحد",
        dots: "النقاط على شكل حبة لوز",
      },
      say: {
        together: "غيّروا السُّمك، فتتغير الكلمتان معًا.",
        ready: "الخط الجاهز مقروء، لكن سُمكه ودوائره تختلف عن الاسم العربي.",
        matched: "الدائرة واحدة في الحرفين، وتضيف الواو ذيلًا تحت السطر.",
      },
    },
    logo: {
      title: "مثال حقيقي: شعار فيوتشر فيجن",
      text: "هذا شعارنا المستخدم في الموقع. يتكون من أربعة مثلثات وعين، وتبقى زواياه ثابتة في كل استخدام.",
      open: "فتح أجزاء الشعار",
      close: "جمع أجزاء الشعار",
      parts: {
        wings: {
          title: "الجناحان",
          text: "أربعة مثلثات بلونين، الفيروزي والأخضر الداكن. الجناح الأيمن أعلى من الأيسر.",
        },
        eye: {
          title: "العين",
          text: "حلقة وبؤبؤ بينهما مساحة ضوء. تظهر العين فوق الجناحين فقط.",
        },
        direction: {
          title: "الاتجاه",
          text: "لا يُقلب الشعار في الصفحات العربية.",
        },
      },
      size: "حجم الشعار",
      uses: {
        tab: {
          title: "أيقونة المتصفح",
          text: "العلامة وحدها دون اسم، لأن الاسم لا يُقرأ في هذا الحجم.",
        },
        header: {
          title: "رأس الموقع",
          text: "العلامة بجانب الاسم المختصر.",
        },
        phone: {
          title: "أيقونة الجوال",
          text: "مساحة فارغة حول العلامة حتى لا يقصها إطار الأيقونة.",
        },
        front: {
          title: "واجهة الموقع",
          text: "المثلثات نفسها مرسومة بالزجاج والضوء.",
        },
      },
      brand: "فيوتشر فيجن",
    },
    files: {
      title: "ملفات الهوية واستخدام كل ملف",
      text: "اختاروا من يطلب الملف لتعرفوا ما ترسلونه إليه.",
      ask: "من يطلب الملف؟",
      labels: {
        file: "الملف",
        use: "يُستخدم في",
        know: "معلومة",
      },
      people: {
        printer: {
          who: "المطبعة",
          file: "PDF للطباعة",
          use: "البطاقات والورق الرسمي والتغليف",
          know: "ألوان CMYK، وأرقام Pantone عند الحاجة.",
        },
        signMaker: {
          who: "محل اللافتات",
          file: "AI أو PDF متجه",
          use: "اللافتات والواجهات ولوحات السيارات",
          know: "حدود حادة يمكن قصها بأي مقاس.",
        },
        developer: {
          who: "مطوّر الموقع",
          file: "SVG",
          use: "الموقع والتطبيق",
          know: "ملف صغير يبقى واضحًا على كل شاشة.",
        },
        social: {
          who: "مدير الحسابات",
          file: "PNG والقوالب",
          use: "المنشورات والصور الشخصية للحسابات",
          know: "خلفية شفافة وقوالب قابلة للتعديل.",
        },
        employee: {
          who: "الموظف",
          file: "Word وPowerPoint",
          use: "الخطابات والعروض",
          know: "الشعار والألوان والخطوط مجهزة داخل الملف.",
        },
        designer: {
          who: "مصمم جديد",
          file: "دليل الهوية",
          use: "أي تصميم قادم",
          know: "القواعد مع أمثلة صحيحة وأخرى خاطئة.",
        },
      },
    },
    answers: {
      compare: {
        title: "شعار فقط أو هوية كاملة",
      },
      receive: {
        title: "ما يستلمه فريقكم",
      },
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
      steps: {
        title: "مراحل تصميم الهوية",
      },
      work: {
        title: "أعمال مرتبطة",
      },
      faq: {
        title: "أسئلة العملاء عن الهوية البصرية",
      },
      quote: {
        title: "اطلبوا عرض سعر لهويتكم",
        text: "اكتبوا لنا اسم الشركة وما تقدمه وأول مكان سيظهر فيه الشعار. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
        whatsapp: "تواصلوا عبر واتساب",
        email: "أرسلوا بريدًا إلكترونيًا",
      },
      others: {
        title: "خدمات ترتبط بالهوية",
      },
    },
  },
  en: {
    room: {
      quote: "Request a quote",
      bench: {
        invite:
          "Change the glass in the window and watch the identity on the sign, the card and the box",
        note: "A sample drawn by computer. “Lawza” is an invented sweets shop, and we designed this identity for it.",
        trade: "Sweets and nuts",
        shape: "Shape of the window",
        shapes: {
          flower: "Flower",
          branch: "Branch",
          lattice: "Lattice",
        },
        groups: {
          a: "First color",
          b: "Second color",
          c: "Third color",
        },
        glass: {
          ruby: "Pomegranate",
          coral: "Coral",
          honey: "Honey",
          leaf: "Green",
          sea: "Turquoise",
          night: "Navy",
          plum: "Purple",
          ink: "Dark green",
        },
        suggest: "Suggest colors",
        things: ["The sign", "The card", "The box"],
        check: {
          title: "Contrast of the name on the sign",
          ratio: "{n} to 1",
          clear: "Clear",
          weak: "Weak",
        },
        say: {
          start:
            "The window, the mark and the pattern on the box are all made from one shape, the almond.",
          color:
            "{group}: {glass}. It changed on the sign, the card and the box.",
          shape:
            "{shape}. The mark and the pattern on the box changed with it.",
          set: "Suggested colors: {a}, {b} and {c}.",
          near: "{x} and {y} are close to each other, so the details of the pattern get lost.",
        },
        still: {
          invite:
            "Change the glass in the window and watch the colors of the pattern and the name",
          color: "{group}: {glass}. It changed in the window and the pattern.",
          shape: "{shape}. The pattern changed with it.",
        },
      },
    },
    how: [
      "The mark and the pattern come from one shape.",
      "Each color has a set role.",
      "The same rules work on the sign, the card and the box.",
    ],
    letters: {
      title: "The Arabic and English name in one drawing",
      text: "We draw the name in both languages at the same time. The two words share a circle, a thickness and a baseline, so they look like one family.",
      thick: "Thickness of the letters",
      thin: "Thin",
      thickest: "Thick",
      word: "The English word",
      drawn: "Drawn together",
      ready: "A ready made English font",
      match: "Lay the letter a over the Arabic waw",
      back: "Put the word back",
      drag: "Drag the English word over the Arabic one",
      facts: {
        circle:
          "The same circle in the Arabic waw and teh marbuta and in the letter a",
        height: "One height for the Arabic lam and the letter l",
        baseline: "One baseline",
        dots: "Dots in the shape of an almond",
      },
      say: {
        together: "Change the thickness and both words change together.",
        ready:
          "The ready made font is readable, but its thickness and circles differ from the Arabic name.",
        matched:
          "Both letters use the same circle. The waw adds a tail below the line.",
      },
    },
    logo: {
      title: "A real example: the Future Vision logo",
      text: "This is our own logo, the one this site uses. It is made of four triangles and an eye, and its angles stay the same in every use.",
      open: "Open the parts of the logo",
      close: "Close the parts of the logo",
      parts: {
        wings: {
          title: "The wings",
          text: "Four triangles in two colors, turquoise and deep teal. The right wing rises higher than the left.",
        },
        eye: {
          title: "The eye",
          text: "A ring and a pupil with a point of light between them. The eye shows only above the wings.",
        },
        direction: {
          title: "The direction",
          text: "The logo is never mirrored on Arabic pages.",
        },
      },
      size: "Size of the logo",
      uses: {
        tab: {
          title: "Browser icon",
          text: "The mark alone without a name, because a name can't be read at this size.",
        },
        header: {
          title: "Site header",
          text: "The mark beside the short name.",
        },
        phone: {
          title: "Phone icon",
          text: "Empty space around the mark, so the icon's frame doesn't cut it.",
        },
        front: {
          title: "The site's front page",
          text: "The same triangles, drawn in glass and light.",
        },
      },
      brand: "Future Vision",
    },
    files: {
      title: "The identity files and what each one is for",
      text: "Pick who is asking for a file to see what to send them.",
      ask: "Who is asking?",
      labels: {
        file: "File",
        use: "Used for",
        know: "Good to know",
      },
      people: {
        printer: {
          who: "The print shop",
          file: "PDF for print",
          use: "Cards, letterheads and packaging",
          know: "CMYK colors, and Pantone numbers when needed.",
        },
        signMaker: {
          who: "The sign maker",
          file: "AI or vector PDF",
          use: "Signs, shop fronts and vehicle graphics",
          know: "Sharp outlines that can be cut at any size.",
        },
        developer: {
          who: "The web developer",
          file: "SVG",
          use: "The website and the app",
          know: "A small file that stays clear on every screen.",
        },
        social: {
          who: "The social media manager",
          file: "PNG and templates",
          use: "Posts and profile pictures",
          know: "A transparent background and templates you can edit.",
        },
        employee: {
          who: "An employee",
          file: "Word and PowerPoint",
          use: "Letters and presentations",
          know: "The logo, colors and fonts are already set up in the file.",
        },
        designer: {
          who: "A new designer",
          file: "The brand guide",
          use: "Any future design",
          know: "The rules, with right and wrong examples.",
        },
      },
    },
    answers: {
      compare: {
        title: "A logo only or a full identity",
      },
      receive: {
        title: "What your team receives",
      },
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
      steps: {
        title: "The stages of your identity",
      },
      work: {
        title: "Related work",
      },
      faq: {
        title: "What clients ask about brand identity",
      },
      quote: {
        title: "Request a quote for your identity",
        text: "Tell us the company's name, what it offers and the first place the logo will appear. We'll reply with our next questions or a written scope of work.",
        whatsapp: "Message us on WhatsApp",
        email: "Send us an email",
      },
      others: {
        title: "Services that work with your identity",
      },
    },
  },
};
