import type { Locale, Market } from "@/lib/i18n/editions";

import type { AnswersWords } from "../shared/words";
import type { Side, Verdict } from "./balance";
import type { GoodName } from "./pictures";
import type { Said } from "./shop-state";

// Every word of the Online stores page that belongs to a control, a heading or
// an example (spec 0023.2). What an editor would change comes from the
// dashboard: the title, the summary, and the lists under these headings.
//
// Server components only: a client component takes its section's words as props
// and imports nothing from here but types, so a visitor never downloads the
// other language. `words.test.ts` checks that. {n} is a number the page fills.

type Three = readonly [string, string, string];
type Four = readonly [string, string, string, string];

export interface ShopWords {
  /** The customer's side, the owner's side, and the switch between countries. */
  front: string;
  back: string;
  country: string;
  countries: Record<Market, string>;
  money: Record<Market, string>;
  /** The currency's full name, for a screen reader. */
  moneyName: Record<Market, string>;
  items: Record<GoodName, { name: string; size: string }>;
  add: string;
  less: string;
  more: string;
  out: string;
  basket: string;
  empty: string;
  total: string;
  pay: string;
  ship: string;
  place: string;
  pays: Record<Market, readonly string[]>;
  ships: Record<Market, readonly string[]>;
  got: string;
  again: string;
  /** Received, being packed, on its way, delivered. */
  stages: Four;
  stock: string;
  left: string;
  low: string;
  none: string;
  refill: string;
  orders: string;
  noOrders: string;
  order: string;
  sales: string;
  /** The owner's button at each stage but the last. */
  acts: Three;
  say: Record<Said, string>;
}

export interface CounterWords {
  quote: string;
  /** The line that invites to try, and what the example is. */
  invite: string;
  note: string;
  shop: ShopWords;
}

export interface LandsWords {
  title: string;
  text: string;
  rows: Three;
  /** What holds, and what it depends on. */
  lands: Record<
    Market,
    { name: string; cells: readonly (readonly [string, string])[] }
  >;
}

export interface ScaleWords {
  title: string;
  text: string;
  sides: Record<Side, string>;
  reasons: Record<Side, Four>;
  say: Record<Verdict, string>;
  empty: string;
}

export interface StoreWords extends AnswersWords {
  counter: CounterWords;
  how: Three;
  lands: LandsWords;
  scale: ScaleWords;
}

export const storeWords: Readonly<Record<Locale, StoreWords>> = {
  ar: {
    counter: {
      quote: "اطلبوا عرض سعر",
      invite: "جرّبوا الشراء وتابعوا الطلب عند صاحب المتجر",
      note: "متجر عسل تجريبي. الأسعار افتراضية، ولا يُدفع أي مبلغ.",
      shop: {
        front: "المتجر كما يراه العميل",
        back: "شاشة صاحب المتجر",
        country: "بلد المتجر",
        countries: {
          ye: "اليمن",
          sa: "السعودية",
        },
        money: {
          ye: "ر.ي",
          sa: "ر.س",
        },
        moneyName: {
          ye: "ريال يمني",
          sa: "ريال سعودي",
        },
        items: {
          jar: {
            name: "عسل سدر",
            size: "مرطبان 500 غرام",
          },
          comb: {
            name: "عسل بشمعه",
            size: "قرص 400 غرام",
          },
          gift: {
            name: "علبة هدية",
            size: "مرطبانان صغيران",
          },
        },
        add: "إضافة إلى السلة",
        less: "تقليل الكمية",
        more: "زيادة الكمية",
        out: "نفدت الكمية",
        basket: "السلة",
        empty: "السلة فارغة. اختاروا منتجًا.",
        total: "الإجمالي",
        pay: "طريقة الدفع",
        ship: "طريقة التوصيل",
        place: "إرسال الطلب التجريبي",
        pays: {
          ye: ["الدفع عند الاستلام", "محفظة إلكترونية", "حوالة مع صورة السند"],
          sa: ["بطاقة مدى", "Apple Pay", "الدفع عند الاستلام"],
        },
        ships: {
          ye: ["مندوب داخل المدينة", "شركة نقل إلى محافظة أخرى"],
          sa: ["شركة شحن مع رقم تتبع", "استلام من الفرع"],
        },
        got: "وصل طلبكم رقم {n}",
        again: "شراء مرة أخرى",
        stages: ["تم الاستلام", "قيد التجهيز", "في الطريق", "تم التوصيل"],
        stock: "المخزون",
        left: "بقي {n}",
        low: "قارب على النفاد",
        none: "نفد",
        refill: "إضافة كمية",
        orders: "الطلبات",
        noOrders: "لا توجد طلبات بعد. يظهر الطلب هنا فور إرساله.",
        order: "طلب {n}",
        sales: "مبيعات اليوم",
        acts: ["بدء التجهيز", "تسليم للمندوب", "تأكيد التوصيل"],
        say: {
          start: "اختاروا منتجًا وأرسلوا الطلب.",
          basket: "اختاروا طريقة الدفع والتوصيل، ثم أرسلوا الطلب.",
          placed: "وصل الطلب إلى صاحب المتجر ونقص المخزون. اضغطوا بدء التجهيز.",
          packing: "يرى العميل الآن أن طلبه قيد التجهيز. سلّموه للمندوب.",
          moving: "خرج الطلب من المتجر. أكّدوا التوصيل عند وصوله.",
          done: "اكتمل الطلب وأضيف إلى مبيعات اليوم.",
          country: "تغيّرت العملة وطرق الدفع والتوصيل.",
          refill: "اكتمل المخزون من جديد.",
          waiting: "الطلب بانتظاركم. اضغطوا بدء التجهيز.",
          packed: "الطلب جاهز. سلّموه للمندوب.",
          leaving: "الطلب في الطريق. أكّدوا التوصيل عند وصوله.",
        },
      },
    },
    how: [
      "يختار العميل المنتج وطريقة الدفع والتوصيل.",
      "يصل الطلب إلى شاشتكم، وينقص المخزون في اللحظة نفسها.",
      "تغيّرون حالة الطلب، ويراها العميل في المتجر.",
    ],
    lands: {
      title: "الدفع والتوصيل في اليمن والسعودية",
      text: "نجهز المتجر لبلد البيع. ويمكن أن يخدم متجر واحد البلدين بعملتين.",
      rows: ["الدفع", "التوصيل", "ما يخص البلد"],
      lands: {
        ye: {
          name: "اليمن",
          cells: [
            [
              "الدفع عند الاستلام، والحوالة أو الإيداع مع رفع صورة السند، والمحافظ الإلكترونية.",
              "يعتمد الربط المباشر بالمحفظة على ما يوفره مزودها للتجار. نتحقق من ذلك قبل اعتماد نطاق العمل.",
            ],
            [
              "مندوب داخل المدينة، وشركات النقل بين المحافظات، والاستلام من المحل.",
              "تحددون رسوم كل منطقة من شاشة المتجر.",
            ],
            [
              "قد يختلف سعر صرف الريال من منطقة إلى أخرى، فيعرض المتجر السعر حسب منطقة العميل.",
              "صفحات خفيفة تفتح على الاتصال البطيء، وسلة تبقى محفوظة إذا انقطع.",
            ],
          ],
        },
        sa: {
          name: "السعودية",
          cells: [
            [
              "مدى والبطاقات الائتمانية وApple Pay وSTC Pay عبر بوابة دفع سعودية، والدفع عند الاستلام.",
              "تطلب بوابات الدفع عادةً سجلًا تجاريًا سعوديًا أو وثيقة عمل حر، وحسابًا بنكيًا تجاريًا مرتبطًا بها.",
            ],
            [
              "شركات الشحن مع رقم تتبع يصل إلى العميل، والاستلام من الفرع.",
              "يصدر رقم التتبع من المتجر عند تسليم الطلب لشركة الشحن.",
            ],
            [
              "فاتورة بضريبة القيمة المضافة للمنشآت المسجلة فيها.",
              "توثّقون المتجر لدى المركز السعودي للأعمال، ونضيف رقم التوثيق إلى صفحاته.",
            ],
          ],
        },
      },
    },
    scale: {
      title: "منصة جاهزة أو متجر مخصص",
      text: "اختاروا ما ينطبق على عملكم، وسيميل الميزان إلى الخيار الأنسب. نوصي بالمنصة الجاهزة حين تكفي.",
      sides: {
        a: "منصة جاهزة",
        b: "متجر مخصص",
      },
      reasons: {
        a: [
          "منتجاتنا قليلة وبسيطة",
          "نريد البدء خلال وقت قصير",
          "نبيع داخل السعودية فقط",
          "لا يوجد لدينا نظام نربطه بالمتجر",
        ],
        b: [
          "نحتاج ربطًا بنظام المحاسبة أو المخزون",
          "نبيع في اليمن بطرق دفع محلية",
          "لدينا أسعار مختلفة للجملة والتجزئة",
          "نريد تجربة شراء خاصة بعلامتنا",
        ],
      },
      say: {
        none: "الميزان متعادل. اختاروا ما ينطبق عليكم.",
        a: "المنصة الجاهزة تناسبكم. نجهزها بهويتكم وندرّب فريقكم عليها.",
        b: "المتجر المخصص يناسبكم. نبدأ بقائمة الأنظمة التي سيرتبط بها.",
        even: "الخياران ممكنان. نقارن التكلفة والوقت معكم قبل القرار.",
      },
      empty: "إفراغ الميزان",
    },
    compare: {
      title: "منصة جاهزة أو متجر مخصص",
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
      title: "مراحل العمل على متجركم",
    },
    work: {
      title: "أعمال مرتبطة",
    },
    faq: {
      title: "أسئلة العملاء عن المتاجر",
    },
    quote: {
      title: "اطلبوا عرض سعر لمتجركم",
      text: "اكتبوا لنا ماذا تبيعون، وفي أي بلد، وعدد المنتجات تقريبًا. سنعود إليكم بالأسئلة التالية أو بنطاق عمل مكتوب.",
      whatsapp: "تواصلوا عبر واتساب",
      email: "أرسلوا بريدًا إلكترونيًا",
    },
    others: {
      title: "خدمات ترتبط بالمتاجر",
    },
  },
  en: {
    counter: {
      quote: "Request a quote",
      invite: "Buy something, then follow the order on the owner's side",
      note: "A sample honey shop. The prices are made up and nothing is charged.",
      shop: {
        front: "The store, as a customer sees it",
        back: "The owner's screen",
        country: "Store country",
        countries: {
          ye: "Yemen",
          sa: "Saudi Arabia",
        },
        money: {
          ye: "YER",
          sa: "SAR",
        },
        moneyName: {
          ye: "Yemeni rial",
          sa: "Saudi riyal",
        },
        items: {
          jar: {
            name: "Sidr honey",
            size: "500 g jar",
          },
          comb: {
            name: "Honeycomb",
            size: "400 g piece",
          },
          gift: {
            name: "Gift box",
            size: "Two small jars",
          },
        },
        add: "Add to basket",
        less: "One less",
        more: "One more",
        out: "Sold out",
        basket: "Basket",
        empty: "The basket is empty. Pick a product.",
        total: "Total",
        pay: "Payment",
        ship: "Delivery",
        place: "Place the sample order",
        pays: {
          ye: [
            "Cash on delivery",
            "Mobile wallet",
            "Transfer with a photo of the receipt",
          ],
          sa: ["mada card", "Apple Pay", "Cash on delivery"],
        },
        ships: {
          ye: [
            "Courier within the city",
            "Transport company to another governorate",
          ],
          sa: [
            "Shipping company with a tracking number",
            "Pick up from the branch",
          ],
        },
        got: "Order {n} received",
        again: "Buy again",
        stages: ["Received", "Being packed", "On its way", "Delivered"],
        stock: "Stock",
        left: "{n} left",
        low: "Running low",
        none: "None left",
        refill: "Restock",
        orders: "Orders",
        noOrders:
          "No orders yet. An order appears here as soon as it is placed.",
        order: "Order {n}",
        sales: "Sales today",
        acts: ["Start packing", "Hand to the courier", "Confirm delivery"],
        say: {
          start: "Pick a product and place the order.",
          basket: "Choose payment and delivery, then place the order.",
          placed:
            "The order reached the owner and the stock went down. Press Start packing.",
          packing:
            "The customer now sees that the order is being packed. Hand it to the courier.",
          moving:
            "The order has left the shop. Confirm delivery when it arrives.",
          done: "The order is complete and counted in today's sales.",
          country: "The currency, payment and delivery methods changed.",
          refill: "The stock is full again.",
          waiting: "An order is waiting. Press Start packing.",
          packed: "The order is packed. Hand it to the courier.",
          leaving: "The order is on its way. Confirm delivery when it arrives.",
        },
      },
    },
    how: [
      "The customer picks a product, a payment method and a delivery method.",
      "The order reaches your screen, and the stock goes down at the same moment.",
      "You change the order's status, and the customer sees it in the store.",
    ],
    lands: {
      title: "Payment and delivery in Yemen and Saudi Arabia",
      text: "We set the store up for the country you sell in. One store can also serve both, with two currencies.",
      rows: ["Payment", "Delivery", "Specific to the country"],
      lands: {
        ye: {
          name: "Yemen",
          cells: [
            [
              "Cash on delivery, a transfer or deposit with a photo of the receipt, and mobile wallets.",
              "A direct link to a wallet depends on what its provider offers merchants. We check this before the scope of work is agreed.",
            ],
            [
              "Couriers within the city, transport companies between governorates, and pick up from the shop.",
              "You set the fee for each area from the store's screen.",
            ],
            [
              "The rial's exchange rate can differ from one area to another, so the store shows the price for the customer's area.",
              "Light pages that open on a slow connection, and a basket that stays saved if it drops.",
            ],
          ],
        },
        sa: {
          name: "Saudi Arabia",
          cells: [
            [
              "mada, credit cards, Apple Pay and STC Pay through a Saudi payment gateway, and cash on delivery.",
              "Payment gateways usually ask for a Saudi commercial registration or freelance license, and a commercial bank account linked to it.",
            ],
            [
              "Shipping companies with a tracking number sent to the customer, and pick up from the branch.",
              "The store issues the tracking number when the order goes to the shipping company.",
            ],
            [
              "Invoices with VAT for businesses registered for it.",
              "You register the store with the Saudi Business Center, and we add its certificate number to the pages.",
            ],
          ],
        },
      },
    },
    scale: {
      title: "A ready made platform or a custom store",
      text: "Choose what applies to your business and the scale tips toward the better fit. We recommend a ready made platform when it is enough.",
      sides: {
        a: "Ready made platform",
        b: "Custom store",
      },
      reasons: {
        a: [
          "We have a few simple products",
          "We want to start soon",
          "We sell only inside Saudi Arabia",
          "We have no other system to connect",
        ],
        b: [
          "We need a link to our accounting or stock system",
          "We sell in Yemen with local payment methods",
          "We have separate wholesale and retail prices",
          "We want a buying experience of our own",
        ],
      },
      say: {
        none: "The scale is level. Choose what applies to you.",
        a: "A ready made platform suits you. We set it up in your brand and train your team on it.",
        b: "A custom store suits you. We start with the list of systems it will connect to.",
        even: "Both are possible. We compare cost and time with you before you decide.",
      },
      empty: "Empty the scale",
    },
    compare: {
      title: "A ready made platform or a custom store",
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
      title: "The stages of your store",
    },
    work: {
      title: "Related work",
    },
    faq: {
      title: "What clients ask about online stores",
    },
    quote: {
      title: "Request a quote for your store",
      text: "Tell us what you sell, in which country, and roughly how many products. We'll reply with our next questions or a written scope of work.",
      whatsapp: "Message us on WhatsApp",
      email: "Send us an email",
    },
    others: {
      title: "Services that work with your store",
    },
  },
};
