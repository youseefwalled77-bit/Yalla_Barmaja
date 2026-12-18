export const SOUTH_SINAI_CITIES = [
  "شرم الشيخ",
  "دهب",
  "نويبع",
  "طابا",
  "الطور",
  "رأس سدر",
  "أبو رديس",
  "أبو زنيمة",
  "سانت كاترين",
];

export const DELIVERY_FEE = 60;
export const GOVERNORATE = "جنوب سيناء";

export type Product = {
  slug: string;
  title: string;
  type: "book" | "notes" | "kit";
  subject: string;
  audience: string;
  description: string;
  pages: number;
  price: number;
  oldPrice: number;
  stock: number;
  color: string;
  glyph: string;
};

export const productTypeLabel = (t: string) => (t === "notes" ? "ملزمة" : t === "kit" ? "بوكس هدايا" : "كتاب");

export const seedProducts: Product[] = [
  {
    slug: "python-from-zero-book",
    title: "كتاب بايثون من الصفر",
    type: "book",
    subject: "بايثون",
    audience: "11 سنة فأكتر",
    description: "مرجع عملي بياخدك من أول سطر كود لحد بناء برامج كاملة: متغيرات، شروط، حلقات، دوال، ومشاريع تطبيقية بعد كل فصل مع تمارين محلولة.",
    pages: 240,
    price: 350,
    oldPrice: 450,
    stock: 40,
    color: "#22ACE8",
    glyph: "Py",
  },
  {
    slug: "web-html-css-book",
    title: "كتاب بناء المواقع بـ HTML وCSS",
    type: "book",
    subject: "تطوير ويب",
    audience: "11 سنة فأكتر",
    description: "اتعلم تبني صفحات ويب حقيقية وتنسّقها باحتراف: التخطيط، الألوان، التجاوب مع الموبايل، ومشروع موقع كامل في نهاية الكتاب.",
    pages: 210,
    price: 320,
    oldPrice: 420,
    stock: 35,
    color: "#7FD4F7",
    glyph: "</>",
  },
  {
    slug: "kids-thinking-book",
    title: "كتاب التفكير البرمجي للأطفال",
    type: "book",
    subject: "أساسيات",
    audience: "7 – 10 سنين",
    description: "أنشطة وألغاز وقصص مصورة بتعلّم الطفل التفكير المنطقي وحل المشكلات قبل ما يمسك الكيبورد، مع أنشطة يقدر يعملها مع الأهل في البيت.",
    pages: 140,
    price: 280,
    oldPrice: 360,
    stock: 50,
    color: "#7ED3F7",
    glyph: "Sc",
  },
  {
    slug: "ai-basics-book",
    title: "كتاب أساسيات الذكاء الاصطناعي",
    type: "book",
    subject: "ذكاء اصطناعي",
    audience: "14 سنة فأكتر",
    description: "يعني إيه نموذج ذكاء اصطناعي؟ بيتدرب إزاي؟ شرح مبسط بالعربي لأهم المفاهيم مع أمثلة من الحياة وتجارب يقدر الطالب ينفذها بنفسه.",
    pages: 190,
    price: 420,
    oldPrice: 540,
    stock: 25,
    color: "#AAB8FF",
    glyph: "AI",
  },
  {
    slug: "scratch-notes",
    title: "ملزمة سكراتش خطوة بخطوة",
    type: "notes",
    subject: "سكراتش",
    audience: "7 – 10 سنين",
    description: "ملزمة مرافقة لكورس نجوم سكراتش: شرح مصور لكل درس، وخطوات تنفيذ المشاريع الثلاثة، وأوراق عمل للتدريب بين الحصص.",
    pages: 64,
    price: 150,
    oldPrice: 200,
    stock: 80,
    color: "#7FD4F7",
    glyph: "Sc",
  },
  {
    slug: "python-exercises-notes",
    title: "ملزمة بايثون: تمارين ومشاريع",
    type: "notes",
    subject: "بايثون",
    audience: "11 سنة فأكتر",
    description: "أكتر من 120 تمرين متدرج مع الحلول، وتحديات أسبوعية ومشاريع صغيرة بتلخّص كل وحدة من وحدات كورس بايثون من الصفر.",
    pages: 88,
    price: 180,
    oldPrice: 240,
    stock: 70,
    color: "#22ACE8",
    glyph: "Py",
  },
  {
    slug: "javascript-notes",
    title: "ملزمة JavaScript التفاعلية",
    type: "notes",
    subject: "تطوير ويب",
    audience: "12 سنة فأكتر",
    description: "ملخص عملي لأهم مفاهيم جافاسكريبت مع أمثلة كود قصيرة وتمارين على التفاعل مع الصفحة، مناسبة لطلاب كورس صُنّاع الويب.",
    pages: 76,
    price: 200,
    oldPrice: 260,
    stock: 60,
    color: "#7ED3F7",
    glyph: "JS",
  },
  {
    slug: "roblox-lua-notes",
    title: "ملزمة Roblox وLua لصناعة الألعاب",
    type: "notes",
    subject: "ألعاب",
    audience: "10 – 15 سنة",
    description: "أساسيات لغة Lua جوه Roblox Studio بشرح مبسط، وأكواد جاهزة للتجربة، وخطوات بناء أول لعبة باركور ونشرها للأصدقاء.",
    pages: 72,
    price: 170,
    oldPrice: 220,
    stock: 55,
    color: "#4C7DFF",
    glyph: "Rb",
  },
];

// تمت إضافته ضمن الاقتراحات: Starter Kit كهدية عملية داخل جنوب سيناء
export const starterKit: Product = {
  slug: "starter-kit",
  title: "بوكس المبرمج الصغير",
  type: "kit",
  subject: "هدية",
  audience: "7 سنة فأكتر",
  description: "بوكس فيه كتاب سكراتش أو بايثون + تيشيرت يلا برمجة + ستيكرات لابتوب + ميدالية بطل الكود. هدية مثالية لعيد الميلاد.",
  pages: 0,
  price: 650,
  oldPrice: 850,
  stock: 20,
  color: "#0B7BC4",
  glyph: "🎁",
};
