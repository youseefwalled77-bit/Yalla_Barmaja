"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, BadgeCheck, Bot, Check, ChevronDown, Code2, CreditCard, Cpu, Gamepad2, Globe, Loader2,
  MessageCircle, Rocket, RotateCcw, SearchCheck, ShieldCheck, Smartphone, Sparkles, Star, Trophy, Users,
} from "lucide-react";
import { brand } from "@/lib/brand";
import { getCourse, money, type Course } from "@/lib/courses";

export type OnBook = (c?: Course | null, t?: "trial" | "course") => void;

export function SectionHead({
  kicker, title, sub, dark = false, center = false,
}: { kicker: string; title: React.ReactNode; sub?: string; dark?: boolean; center?: boolean }) {
  return (
    <div className={`max-w-3xl ${center ? "mx-auto text-center" : ""}`}>
      <span className={`inline-block -rotate-1 rounded-md border-2 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.16em] ${dark ? "border-[#22ACE8] text-[#22ACE8]" : "border-[#0B0E14] bg-[#7FD4F7]"}`} dir="ltr">
        {kicker}
      </span>
      <h2 className={`mt-4 text-[34px] font-black leading-[1.18] tracking-tight sm:text-5xl sm:leading-[1.15] ${dark ? "text-[#F5FAFF]" : ""}`}>{title}</h2>
      {sub && <p className={`mt-4 text-[17px] font-semibold leading-8 ${dark ? "text-white/60" : "text-[#0B0E14]/62"}`}>{sub}</p>}
    </div>
  );
}

/* ---------------------------------- quiz ---------------------------------- */

type Answer = { age?: string; exp?: string; interest?: string; goal?: string };

const QUESTIONS: {
  id: keyof Answer; q: string; hint: string;
  options: { v: string; t: string; s?: string; c: string; Icon?: typeof Bot }[];
}[] = [
  {
    id: "age", q: "الطالب عنده كام سنة؟", hint: "ده بيحدّد إيقاع الشرح والدفعة المناسبة",
    options: [
      { v: "7-10", t: "7 – 10 سنين", s: "بداية اللعب والاكتشاف", c: "#7FD4F7" },
      { v: "11-14", t: "11 – 14 سنة", s: "سن البناء والتجربة", c: "#22ACE8" },
      { v: "15-18", t: "15 – 18 سنة", s: "مشاريع جدية ومهارات حقيقية", c: "#7ED3F7" },
      { v: "18+", t: "18 سنة فأكتر", s: "مسار مهني لسوق الشغل", c: "#4C7DFF" },
    ],
  },
  {
    id: "exp", q: "جرّب برمجة قبل كده؟", hint: "متقلقش، أغلب طلابنا بيبدأوا من الصفر التام",
    options: [
      { v: "zero", t: "لأ، من الصفر خالص", s: "أول مرة هيسمع كلمة كود", c: "#22ACE8" },
      { v: "some", t: "جرب حاجات بسيطة", s: "فيديوهات أو سكراتش في المدرسة", c: "#7FD4F7" },
      { v: "good", t: "عنده أساسيات كويسة", s: "كتب كود قبل كده وعايز يكمّل", c: "#7ED3F7" },
    ],
  },
  {
    id: "interest", q: "إيه أكتر حاجة شدّاه؟", hint: "اختار اللي بيخلّي عينيه تلمع",
    options: [
      { v: "games", t: "الألعاب", s: "يلعب كتير ونفسه يصنع لعبته", c: "#4C7DFF", Icon: Gamepad2 },
      { v: "web", t: "المواقع والتصميم", s: "بيحب الشكل والألوان والإنترنت", c: "#7ED3F7", Icon: Globe },
      { v: "ai", t: "الذكاء الاصطناعي", s: "مبهور بالشات بوتس والروبوتات الذكية", c: "#AAB8FF", Icon: Bot },
      { v: "robots", t: "الروبوتات والأجهزة", s: "بيحب يفك ويركّب ويشوف النتيجة بإيده", c: "#5ED6C4", Icon: Cpu },
      { v: "apps", t: "تطبيقات الموبايل", s: "عنده فكرة تطبيق ونفسه ينفّذها", c: "#9BE0FF", Icon: Smartphone },
    ],
  },
  {
    id: "goal", q: "والهدف من التعلّم إيه؟", hint: "هنوجّه الترشيح على أساسه",
    options: [
      { v: "fun", t: "هواية مفيدة ووقت شاشة أذكى", c: "#7FD4F7" },
      { v: "school", t: "تفوّق دراسي ومسابقات", c: "#22ACE8" },
      { v: "future", t: "مهارة للمستقبل وشغل حقيقي", c: "#7ED3F7" },
    ],
  },
];

function recommend(a: Answer): Course {
  const { age, exp, interest } = a;
  let slug = "python-from-zero";
  if (age === "7-10") slug = "scratch-stars";
  else if (age === "11-14") {
    slug = interest === "games" ? "roblox-game-dev" : interest === "web" ? "web-makers" : interest === "robots" ? "arduino-robotics" : interest === "ai" && exp === "good" ? "ai-explorers" : "python-from-zero";
  } else if (age === "15-18") {
    slug = interest === "ai" ? "ai-explorers" : interest === "apps" ? "flutter-apps" : interest === "robots" ? "arduino-robotics" : interest === "games" ? "roblox-game-dev" : exp === "zero" ? "web-makers" : "python-from-zero";
  } else if (age === "18+") {
    slug = interest === "ai" ? (exp === "zero" ? "python-from-zero" : "python-data-ai") : interest === "apps" ? "flutter-apps" : "frontend-pro";
  }
  return getCourse(slug)!;
}

export function Quiz({ onBook }: { onBook: OnBook }) {
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answer>({});
  const done = i >= QUESTIONS.length;
  const course = done ? recommend(a) : null;

  const pick = (v: string) => {
    setA({ ...a, [QUESTIONS[i].id]: v });
    setI(i + 1);
  };

  return (
    <section id="quiz" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:py-24">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <SectionHead
            kicker="PLACEMENT QUIZ"
            title={<>مش عارف تبدأ منين؟ <span className="text-[#0B7BC4]">جاوب 4 أسئلة</span> وإحنا نقولك</>}
            sub="مش كل طالب بيبدأ من نفس النقطة، ومش كل كورس مناسب لكل حد. الاختبار ده بياخد أقل من دقيقة، وبيرشّحلك البداية الصح على أساس السن والخبرة والاهتمام."
          />
          <ul className="mt-7 space-y-3 font-extrabold">
            {["ترشيح مبني على سنّك وخبرتك واهتمامك", "ولو الترشيح مش أدق حاجة، المدرّب بيظبطه في الحصة التجريبية", "من غير تسجيل ومن غير ما نطلب رقمك"].map((t) => (
              <li key={t} className="flex gap-2.5"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 border-[#0B0E14] bg-[#22ACE8]"><Check className="h-3.5 w-3.5" strokeWidth={3.5} /></span>{t}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-[28px] border-2 border-[#0B0E14] bg-white p-6 shadow-[8px_8px_0_#0B0E14] sm:p-8">
          {!done ? (
            <div key={i} className="animate-pop">
              <div className="flex items-center justify-between font-mono text-[12px] font-bold tracking-wider" dir="ltr">
                <span>QUESTION 0{i + 1} / 0{QUESTIONS.length}</span>
                <span>{Math.round((i / QUESTIONS.length) * 100)}%</span>
              </div>
              <div className="mt-2.5 h-3 overflow-hidden rounded-full border-2 border-[#0B0E14] bg-[#E4F4FD]">
                <div className="h-full bg-[#0B7BC4] transition-all duration-500" style={{ width: `${(i / QUESTIONS.length) * 100}%` }} />
              </div>
              <h3 className="mt-6 text-2xl font-black sm:text-[28px]">{QUESTIONS[i].q}</h3>
              <p className="mt-1 font-bold text-[#0B0E14]/50">{QUESTIONS[i].hint}</p>
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {QUESTIONS[i].options.map((o) => (
                  <button
                    key={o.v}
                    onClick={() => pick(o.v)}
                    className="group flex items-center gap-3 rounded-2xl border-2 border-[#0B0E14] bg-[#F5FAFF] px-4 py-3.5 text-start transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[4px_4px_0_#0B0E14]"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14]" style={{ background: o.c }}>
                      {o.Icon ? <o.Icon className="h-5 w-5" /> : <span className="font-mono text-sm font-bold">{o.t.split(" ")[0]}</span>}
                    </span>
                    <span>
                      <span className="block font-black leading-6">{o.t}</span>
                      {o.s && <span className="block text-[13px] font-bold leading-5 text-[#0B0E14]/50">{o.s}</span>}
                    </span>
                  </button>
                ))}
              </div>
              {i > 0 && (
                <button onClick={() => setI(i - 1)} className="mt-5 font-extrabold text-[#0B0E14]/50 underline decoration-2 underline-offset-4 hover:text-[#0B0E14]">
                  رجوع للسؤال اللي فات
                </button>
              )}
            </div>
          ) : course && (
            <div className="animate-pop">
              <p className="flex items-center gap-2 font-black text-[#3E7A00]"><Sparkles className="h-5 w-5" /> لقينا البداية المناسبة</p>
              <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#0B0E14]">
                <div className="dots flex items-center justify-between px-5 py-4" style={{ background: course.color }}>
                  <span className="font-mono text-[11px] font-bold tracking-[0.16em]" dir="ltr">{course.english}</span>
                  <span className="rounded-full border-2 border-[#0B0E14] bg-white px-3 py-0.5 text-[13px] font-black">{course.ageLabel}</span>
                </div>
                <div className="bg-[#F5FAFF] p-5">
                  <h3 className="text-3xl font-black">{course.title}</h3>
                  <p className="mt-1.5 font-bold leading-7 text-[#0B0E14]/65">{course.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {course.skills.slice(0, 4).map((s) => (
                      <span key={s} className="rounded-full border-2 border-[#0B0E14] bg-white px-3 py-1 text-[13px] font-extrabold">{s}</span>
                    ))}
                  </div>
                  <p className="mt-4 text-[15px] font-extrabold">
                    {course.weeks} أسابيع · {course.sessions} حصة مباشرة · يبدأ {course.nextStart} ·{" "}
                    <span className="text-[#0B7BC4]">{money(course.price)} ج.م</span> والحصة الأولى مجانية
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => onBook(course, "trial")} className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] px-5 py-3.5 font-black text-white shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                  احجز الحصة المجانية <ArrowLeft className="h-5 w-5" />
                </button>
                <Link href={`/courses/${course.slug}`} className="rounded-2xl border-2 border-[#0B0E14] bg-white px-5 py-3.5 font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                  منهج الكورس
                </Link>
                <button onClick={() => { setI(0); setA({}); }} aria-label="أعد الاختبار" className="grid w-[54px] place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#7FD4F7] shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                  <RotateCcw className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- mentors --------------------------------- */

const MENTORS = [
  { n: "مريم سامح", r: "برمجة الأطفال · سكراتش", c: "#7FD4F7", i: "م س", q: "الطفل اللي بيضحك وهو بيبرمج، مستحيل يكره التكنولوجيا بعد كده.", m: "6 سنين · 900+ طالب" },
  { n: "كريم عادل", r: "بايثون · علوم الحاسب", c: "#22ACE8", i: "ك ع", q: "مفيش حد ضعيف في البرمجة، فيه بس شرح ما وصلوش بالطريقة الصح.", m: "مهندس برمجيات · 8 سنين" },
  { n: "سلمى رضوان", r: "ذكاء اصطناعي · بيانات", c: "#AAB8FF", i: "س ر", q: "بعلّم طلابي يبنوا الـ AI ويفهموه، مش بس يستخدموه وينبهروا بيه.", m: "باحثة AI · ماجستير تعلم آلة" },
  { n: "يوسف هاني", r: "تطوير ألعاب · Roblox", c: "#4C7DFF", i: "ي ه", q: "لعبتي وصلت 200 ألف زيارة، وطلابي بينشروا ألعابهم من تاني شهر.", m: "مطوّر ألعاب مستقل · 5 سنين" },
];

export function Mentors() {
  return (
    <section id="mentors" className="scroll-mt-28 border-y-2 border-[#0B0E14] bg-[#E4F4FD]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead kicker="THE MENTORS" title={<>بيعلّموك ناس بتشتغل في المجال، <span className="text-[#0B7BC4]">مش ناس حافظة منهج</span></>} />
          <p className="flex items-center gap-2 rounded-full border-2 border-[#0B0E14] bg-white px-4 py-2 font-black shadow-[3px_3px_0_#0B0E14]">
            <BadgeCheck className="h-5 w-5 text-[#3E7A00]" /> كل مدرّب بيعدّي 3 مراحل اختيار وحصة تجريبية
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {MENTORS.map((m, idx) => (
            <article key={m.n} className={`rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1.5 ${idx % 2 ? "xl:translate-y-5" : ""}`}>
              <div className="dots grid h-24 place-items-center rounded-2xl border-2 border-[#0B0E14]" style={{ background: m.c }}>
                <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#0B0E14] text-xl font-black text-[#F5FAFF]">{m.i}</span>
              </div>
              <h3 className="mt-5 text-xl font-black">أ. {m.n}</h3>
              <p className="font-extrabold text-[#0B7BC4]">{m.r}</p>
              <p className="mt-3 min-h-[84px] font-semibold leading-7 text-[#0B0E14]/65">«{m.q}»</p>
              <p className="mt-4 border-t-2 border-dashed border-[#0B0E14]/15 pt-3.5 text-[13px] font-extrabold text-[#0B0E14]/50">{m.m}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- pricing --------------------------------- */

export function Pricing({ onBook }: { onBook: OnBook }) {
  const plans = [
    {
      name: "الحصة التجريبية", en: "FREE TRIAL", price: "مجاني", unit: "حصة كاملة، مش عرض بيعي", c: "#22ACE8",
      feats: ["حصة مباشرة كاملة مع مدرّب حقيقي", "تقييم مستوى وتقرير بيوصلك بعدها", "مشروع صغير بيتبني في الحصة نفسها", "من غير بيانات دفع ومن غير التزام"],
      cta: "احجزها دلوقتي", type: "trial" as const, hot: false,
    },
    {
      name: "كورس واحد", en: "SINGLE COURSE", price: "1,900", unit: "ج.م من أول، حسب الكورس", c: "#0B7BC4",
      feats: ["16 – 32 حصة مباشرة بمجموعة أقصاها 8", "تسجيلات الحصص وموادها على طول", "تقرير للأهل بعد كل حصة", "مشروع تخرج ومعرض مشاريع وشهادة", "تقسيط على دفعتين من غير فوائد"],
      cta: "اختار كورسك", type: "course" as const, hot: true,
    },
    {
      name: "باقة المسار الكامل", en: "FULL PATH", price: "خصم 25%", unit: "3 كورسات متتابعة على مدار السنة", c: "#7ED3F7",
      feats: ["كل مزايا الكورس الواحد، تلات مرات", "خطة تعلم شخصية بيراجعها مشرف أكاديمي", "أولوية الحجز في الدفعات والمواعيد", "جلسات مراجعة فردية قبل المسابقات", "تقسيط شهري مريح"],
      cta: "كلّمنا عن الباقة", type: "course" as const, hot: false,
    },
  ];
  return (
    <section id="prices" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:py-24">
      <SectionHead center kicker="PRICING" title={<>أسعار واضحة على الصفحة، <span className="text-[#0B7BC4]">مش «ابعت رسالة ونقولك»</span></>} sub="كل كورس سعره مكتوب عليه. ولو بعد أول حصتين حسيت إن الموضوع مش مناسب، بنرجّعلك فلوسك كاملة من غير أسئلة محرجة." />
      <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <article key={p.name} className={`relative flex flex-col rounded-[26px] border-2 border-[#0B0E14] p-7 ${p.hot ? "bg-[#0B0E14] text-[#F5FAFF] shadow-[8px_8px_0_#0B7BC4] lg:-translate-y-3" : "bg-white shadow-[6px_6px_0_#0B0E14]"}`}>
            {p.hot && <span className="absolute -top-4 start-6 -rotate-2 rounded-lg border-2 border-[#0B0E14] bg-[#22ACE8] px-3 py-1 text-[13px] font-black text-[#0B0E14]">الاختيار الأشهر</span>}
            <p className="font-mono text-[11px] font-bold tracking-[0.18em]" style={{ color: p.hot ? "#22ACE8" : "#0B7BC4" }} dir="ltr">{p.en}</p>
            <h3 className="mt-2 text-2xl font-black">{p.name}</h3>
            <p className="mt-5 text-[44px] font-black leading-none">{p.price}</p>
            <p className={`mt-1.5 font-bold ${p.hot ? "text-white/55" : "text-[#0B0E14]/50"}`}>{p.unit}</p>
            <ul className="mt-6 flex-1 space-y-3 border-t-2 border-dashed pt-6 font-bold leading-6" style={{ borderColor: p.hot ? "rgba(255,255,255,.18)" : "rgba(11,14,20,.14)" }}>
              {p.feats.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-5.5 w-5.5 shrink-0 place-items-center rounded-md border-2 border-[#0B0E14]" style={{ background: p.c }}><Check className="h-3 w-3 text-[#0B0E14]" strokeWidth={4} /></span>
                  <span className={p.hot ? "text-white/85" : "text-[#0B0E14]/75"}>{f}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => onBook(null, p.type)}
              className={`mt-7 w-full rounded-2xl border-2 py-3.5 font-black transition hover:-translate-y-0.5 ${p.hot ? "border-[#22ACE8] bg-[#22ACE8] text-[#0B0E14]" : "border-[#0B0E14] bg-[#F5FAFF] shadow-[4px_4px_0_#0B0E14]"}`}
            >
              {p.cta}
            </button>
          </article>
        ))}
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { Icon: ShieldCheck, c: "#22ACE8", t: "ضمان أول حصتين", s: "مش مناسب؟ فلوسك بترجع كاملة، وخلاص." },
          { Icon: CreditCard, c: "#7FD4F7", t: "تقسيط من غير فوائد", s: "فيزا، فودافون كاش، إنستاباي، أو تحويل بنكي." },
          { Icon: Users, c: "#7ED3F7", t: "خصم 15% للإخوات", s: "ولو جبت صاحبك، ليك وليه حصة فردية هدية." },
        ].map(({ Icon, c, t, s }) => (
          <div key={t} className="flex gap-3.5 rounded-2xl border-2 border-[#0B0E14] bg-white p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14]" style={{ background: c }}><Icon className="h-6 w-6" /></span>
            <span><span className="block font-black">{t}</span><span className="mt-0.5 block font-semibold leading-6 text-[#0B0E14]/60">{s}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ testimonials ------------------------------ */

const VOICES = [
  { q: "آدم كان بيقعد على Roblox بالساعات وكنت متضايقة. دلوقتي هو اللي بيبني الألعاب وصحابه بيلعبوها، وبيشرحلي هو عمل إيه بالظبط. نفس الشاشة، بس عقل تاني خالص.", n: "دينا عبد الرحمن", r: "أم آدم، 12 سنة · كورس Roblox", c: "#4C7DFF", i: "د" },
  { q: "جربت فيديوهات كتير قبل كده وكنت بسيبها في النص. الفرق هنا إن فيه حد بيراجع الكود بتاعي بنفسه وبيسألني لو غبت. خلّصت مسار الواجهات وبنيت بورتفوليو، ودلوقتي بشتغل فريلانس.", n: "محمود سامي", r: "24 سنة · احتراف تطوير الواجهات", c: "#22ACE8", i: "م" },
  { q: "أكتر حاجة ريّحتني التقرير اللي بيجيلي بعد كل حصة: بنتي اتعلمت إيه، وتفوّقت في إيه، وايه اللي محتاج تقوية. حاسّة إني حاضرة معاها من غير ما أقعد جنبها.", n: "هبة الشناوي", r: "أم ليلى، 9 سنين · نجوم سكراتش", c: "#7FD4F7", i: "ه" },
];

export function Voices() {
  return (
    <section className="border-y-2 border-[#0B0E14] bg-[#0B0E14]">
      <div className="dots-light">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
          <SectionHead dark kicker="STUDENT STORIES" title={<>اسمعها من اللي <span className="text-[#22ACE8]">جرّبوا بنفسهم</span></>} />
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {VOICES.map((v, idx) => (
              <figure key={v.n} className={`rounded-[24px] border-2 border-[#0B0E14] bg-[#F5FAFF] p-7 shadow-[6px_6px_0_rgba(34,172,232,.9)] ${idx === 1 ? "lg:-translate-y-4" : ""}`}>
                <div className="flex gap-1">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-5 w-5 fill-[#7FD4F7] text-[#0B0E14]" />)}</div>
                <blockquote className="mt-4 min-h-[168px] text-[17px] font-bold leading-8">«{v.q}»</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t-2 border-dashed border-[#0B0E14]/15 pt-4.5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[#0B0E14] text-lg font-black" style={{ background: v.c }}>{v.i}</span>
                  <span><span className="block font-black">{v.n}</span><span className="block text-[13px] font-bold text-[#0B0E14]/50">{v.r}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------- faq ---------------------------------- */

const FAQS = [
  { q: "الحصص أونلاين ولا في مكان؟", a: "كل حصصنا مباشرة أونلاين عبر زووم، عشان الطالب يقدر يحضر من أي محافظة أو أي دولة. المجموعة أقصاها 8 طلاب، والمدرّب بيشارك شاشته وبيشوف شاشة كل طالب وهو بيشتغل، فالمتابعة أقرب ما تكون للحصة الحضورية." },
  { q: "ابني عمره ما مسك لابتوب، ينفع يبدأ؟", a: "ينفع جداً، وأغلب طلابنا كده في الأول. كورسات الصفر بتبدأ من أساسيات استخدام الجهاز نفسه، والمدرّب بيمشي على إيقاع المجموعة مش إيقاع المنهج. الحصة التجريبية المجانية معمولة بالظبط عشان نتأكد معاك إن البداية مناسبة." },
  { q: "إيه الأجهزة اللي هنحتاجها؟", a: "لابتوب أو كمبيوتر بإنترنت مستقر وكاميرا ومايك، وده كل حاجة تقريباً. التابلت والموبايل مش كفاية لأن الطالب بيكتب كود بنفسه. كورس الروبوتات بس هو اللي ليه حقيبة أردوينو بنبعتها لحد البيت وهي داخلة في سعر الكورس." },
  { q: "لو فاتتنا حصة، بتروح علينا؟", a: "لأ. كل حصة بتتسجل وبتوصلك مع مادتها والواجب بتاعها، ولو الغياب لظرف قهري بنرتّب حصة تعويضية مع المدرّب. إحنا عارفين إن الحياة مع الأطفال مش دايماً ماشية حسب الجدول." },
  { q: "الدفع والتقسيط عاملين إزاي؟", a: "الحصة التجريبية مجانية ومن غير أي بيانات دفع. لو قررت تكمّل، تقدر تدفع بالفيزا أو فودافون كاش أو إنستاباي أو تحويل بنكي، والتقسيط على دفعتين متاح من غير فوائد في كل الكورسات. وباقة المسار الكامل ليها تقسيط شهري." },
  { q: "فيه شهادة في الآخر؟ وايه اللي بيطلع بيه الطالب؟", a: "فيه شهادة إتمام، بس الأهم منها المشروع: كل طالب بيخلّص بمشروع تخرج شغّال فعلاً — لعبة منشورة، موقع برابط حقيقي، تطبيق على الموبايل، أو روبوت بيتحرك — وبيعرضه في معرض مشاريع بيحضره الأهل. الشهادة بتتعلّق على الحيطة، والمشروع هو اللي بيفتخر بيه." },
  { q: "الكبار ليهم مكان، ولا الموقع كله للأطفال؟", a: "ليهم مسارات كاملة لوحدهم: احتراف تطوير الواجهات وبايثون للبيانات والذكاء الاصطناعي، بمشاريع بمستوى الشركات ومراجعة كود شخصية وتحضير للمقابلات. المجموعات منفصلة تماماً حسب السن، فمفيش حد بيحس إنه في المكان الغلط." },
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:py-24">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHead kicker="FAQ" title={<>الأسئلة اللي بتتسأل <span className="text-[#0B7BC4]">قبل ما حد يسجّل</span></>} sub="لو سؤالك مش هنا، ابعته في نموذج التواصل اللي تحت أو كلّمنا واتساب، وبنرد في نفس اليوم على طول." />
          <a href={brand.whatsapp} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3.5 font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
            <MessageCircle className="h-5 w-5" /> اسألنا واتساب
          </a>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className={`overflow-hidden rounded-2xl border-2 border-[#0B0E14] transition ${open === i ? "bg-white shadow-[5px_5px_0_#0B0E14]" : "bg-white/60"}`}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-6 py-4.5 text-start" aria-expanded={open === i}>
                <span className="text-[17px] font-black">{f.q}</span>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-[#0B0E14] transition ${open === i ? "rotate-180 bg-[#0B7BC4] text-white" : "bg-[#7FD4F7]"}`}>
                  <ChevronDown className="h-5 w-5" />
                </span>
              </button>
              {open === i && <p className="animate-pop px-6 pb-6 font-semibold leading-8 text-[#0B0E14]/68">{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- track + contact ----------------------------- */

export const STATUS: Record<string, { t: string; c: string }> = {
  new: { t: "استلمناه، وبنراجعه", c: "#7FD4F7" },
  contacted: { t: "تواصلنا معاكم", c: "#7ED3F7" },
  confirmed: { t: "مؤكّد، نشوفكم في الحصة", c: "#22ACE8" },
  cancelled: { t: "ملغي", c: "#4C7DFF" },
};

export function TrackContact() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<Record<string, string | number> | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [msg, setMsg] = useState({ name: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);
  const [mErr, setMErr] = useState("");
  const [mBusy, setMBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("yalla-bookings") || "[]");
        if (saved[0]) { setCode(saved[0].code); setPhone(saved[0].phone); }
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function track() {
    setErr(""); setRes(null); setBusy(true);
    try {
      const r = await fetch("/api/enrollments", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, phone }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setRes(j.enrollment);
    } catch (e) { setErr(e instanceof Error ? e.message : "حصلت مشكلة"); } finally { setBusy(false); }
  }

  async function send() {
    setMErr(""); setMBusy(true);
    try {
      const r = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(msg) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSent(true);
    } catch (e) { setMErr(e instanceof Error ? e.message : "حصلت مشكلة"); } finally { setMBusy(false); }
  }

  const inp = "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-semibold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14] transition-shadow";

  return (
    <section id="track" className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-20 sm:px-6 lg:pb-24">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="accent-surface rounded-[26px] border-2 border-[#0B0E14] bg-[#7ED3F7] p-7 shadow-[7px_7px_0_#0B0E14] sm:p-9">
          <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-white shadow-[3px_3px_0_#0B0E14]"><SearchCheck className="h-7 w-7" /></span>
          <h3 className="mt-5 text-3xl font-black">تابع حجزك</h3>
          <p className="mt-2 font-bold leading-7 text-[#0B0E14]/70">عندك كود حجز من تسجيلك؟ دخّله مع رقم موبايلك وشوف وصلنا لفين في تأكيده.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <input className={`${inp} font-mono uppercase`} dir="ltr" style={{ textAlign: "right" }} placeholder="YLA-XXXXX" value={code} onChange={(e) => setCode(e.target.value)} />
            <input className={inp} dir="ltr" style={{ textAlign: "right" }} inputMode="tel" placeholder="رقم الموبايل" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <button onClick={track} disabled={busy} className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14] px-7 py-3.5 font-black text-[#22ACE8] shadow-[4px_4px_0_rgba(11,14,20,.35)] transition hover:-translate-y-0.5 disabled:opacity-60">
            {busy && <Loader2 className="h-5 w-5 animate-spin" />} شوف حالة الحجز
          </button>
          {err && <p className="animate-pop mt-4 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 font-extrabold text-[#8F2408]">{err}</p>}
          {res && (
            <div className="animate-pop mt-5 rounded-2xl border-2 border-[#0B0E14] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span dir="ltr" className="font-mono text-xl font-bold tracking-widest">{String(res.code)}</span>
                <span className="rounded-full border-2 border-[#0B0E14] px-3.5 py-1 text-[13px] font-black" style={{ background: STATUS[String(res.status)]?.c || "#7FD4F7" }}>
                  {STATUS[String(res.status)]?.t || String(res.status)}
                </span>
              </div>
              <dl className="mt-4 space-y-1.5 font-bold">
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">الطالب</dt><dd>{String(res.studentName)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">الكورس</dt><dd>{String(res.courseTitle)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">النوع</dt><dd>{res.bookingType === "trial" ? "حصة تجريبية مجانية" : "اشتراك كامل"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">المعاد</dt><dd>{String(res.preferredDate)} · {String(res.preferredTime)}</dd></div>
              </dl>
            </div>
          )}
        </div>

        <div className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-7 shadow-[7px_7px_0_#0B0E14] sm:p-9">
          <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#7FD4F7] shadow-[3px_3px_0_#0B0E14]"><MessageCircle className="h-7 w-7" /></span>
          <h3 className="mt-5 text-3xl font-black">عندك سؤال؟ ابعته</h3>
          <p className="mt-2 font-bold leading-7 text-[#0B0E14]/60">محتار بين كورسين، أو عايز موعد خاص، أو بتسأل عن مجموعة مدرسة كاملة؟ اكتبلنا وبنرد في نفس اليوم.</p>
          {sent ? (
            <div className="animate-pop mt-6 rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC] p-6 text-center">
              <Trophy className="mx-auto h-9 w-9" />
              <p className="mt-3 text-xl font-black">رسالتك وصلت، شكراً ليك</p>
              <p className="mt-1 font-bold text-[#0B0E14]/60">هنكلّمك على الرقم اللي سبتُه في أقرب وقت.</p>
              <button onClick={() => { setSent(false); setMsg({ name: "", phone: "", message: "" }); }} className="mt-4 font-extrabold underline decoration-2 underline-offset-4">ابعت رسالة تانية</button>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <input className={inp} placeholder="اسمك" value={msg.name} onChange={(e) => setMsg({ ...msg, name: e.target.value })} />
                <input className={inp} dir="ltr" style={{ textAlign: "right" }} inputMode="tel" placeholder="رقم الموبايل" value={msg.phone} onChange={(e) => setMsg({ ...msg, phone: e.target.value })} />
              </div>
              <textarea className={`${inp} mt-3 min-h-[96px] resize-none`} placeholder="رسالتك…" value={msg.message} onChange={(e) => setMsg({ ...msg, message: e.target.value })} />
              {mErr && <p className="mt-3 rounded-xl border-2 border-[#0B0E14] bg-[#FFD9D0] px-4 py-2.5 font-extrabold text-[#8F2408]">{mErr}</p>}
              <button onClick={send} disabled={mBusy} className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] px-7 py-3.5 font-black text-white shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-60">
                {mBusy && <Loader2 className="h-5 w-5 animate-spin" />} ابعت الرسالة
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ onBook }: { onBook: OnBook }) {
  return (
    <section className="accent-surface border-t-2 border-[#0B0E14] bg-[#22ACE8]">
      <div className="dots">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:py-24">
          <p className="font-mono text-[13px] font-bold tracking-[0.2em]" dir="ltr">{"// your first line of code starts here"}</p>
          <h2 className="mx-auto mt-5 max-w-3xl text-[38px] font-black leading-[1.16] tracking-tight sm:text-6xl sm:leading-[1.12]">
            أول سطر كود أصعب من كل اللي بعده. <span className="bg-[#0B0E14] px-3 text-[#22ACE8]">تعالى نكتبه سوا.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg font-bold leading-8 text-[#0B0E14]/70">
            الحصة التجريبية مجانية، ومن غير أي التزام. أسوأ حاجة ممكن تحصل إنك تطلع بمشروع صغير من صنع إيدك وتعرف إن الموضوع مش ليك.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <button onClick={() => onBook(null, "trial")} className="flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] px-8 py-4 text-lg font-black text-white shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#0B0E14]">
              <Rocket className="h-5 w-5" /> احجز حصة مجانية
            </button>
            <Link href="/#courses" className="rounded-2xl border-2 border-[#0B0E14] bg-white px-8 py-4 text-lg font-black shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1">
              اتفرّج على الكورسات
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- platform teacher ---------------------------- */

export function Instructor({ onBook }: { onBook: OnBook }) {
  return (
    <section id="instructor" className="scroll-mt-28 border-y-2 border-[#0B0E14] bg-[#0B0E14]">
      <div className="dots-light">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <SectionHead
              dark
              kicker="YOUR INSTRUCTOR"
              title={<>مدرّس من فريق <span className="text-[#22ACE8]">يلا برمجة</span></>}
              sub="مدرّس برمجة ضمن فريق المنصة، بيشرح الكورس وبيتابع تطبيق الطالب خطوة بخطوة أثناء الحصة."
            />
            <p className="mt-7 max-w-xl text-[17px] font-semibold leading-9 text-white/65">
              في الحصة المباشرة الطالب بيكتب الكود ويجرّبه بنفسه، والمدرّس بيساعده يفهم الفكرة ويحلّ المشكلة بدل ما يكتفي بمشاهدة الشرح. كل طالب بيختار المسار المناسب لسنّه ومستواه من قائمة كورسات المنصة.
            </p>
            <p className="mt-4 max-w-xl text-[17px] font-semibold leading-9 text-white/65">
              لو حابب تتعرّف على طريقة الشرح قبل ما تسجّل، احجز حصة تجريبية مجانية. هتقدر تختار الكورس والموعد المناسب، وتتابع حالة الحجز من حسابك.
            </p>

            <div className="mt-8 flex items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-[#22ACE8] bg-[#22ACE8]/15 font-black text-[#22ACE8]">
                <Code2 className="h-8 w-8" />
              </span>
              <span>
                <span className="block text-xl font-black text-[#F5FAFF]">{brand.instructorName}</span>
                <span className="block font-bold text-white/50">{brand.instructorRole}</span>
              </span>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {["شرح باللغة العربية", "تطبيق عملي أثناء الحصة", "مسارات تناسب السن والمستوى"].map((item) => (
                <span key={item} className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 font-bold text-white/75">
                  <span className="me-2 text-[#22ACE8]">✓</span>{item}
                </span>
              ))}
            </div>

            <button
              onClick={() => onBook(null, "trial")}
              className="mt-9 flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-8 py-4 text-lg font-black text-[#0B0E14] shadow-[5px_5px_0_#7FD4F7] transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#7FD4F7]"
            >
              جرّب حصة مجانية <ArrowLeft className="h-5 w-5" />
            </button>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border-2 border-[#22ACE8] bg-[#101D2E] shadow-[10px_10px_0_rgba(34,172,232,0.35)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.instructorPhoto} alt={`مدرّس ${brand.name}`} className="h-full w-full object-cover object-top" loading="lazy" />
            </div>
            <div className="absolute -bottom-6 end-3 flex -rotate-2 items-center gap-2.5 rounded-2xl border-2 border-[#0B0E14] bg-[#F5FAFF] px-4 py-3 shadow-[5px_5px_0_#22ACE8]">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22ACE8] opacity-70" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-[#22ACE8]" />
              </span>
              <span className="leading-5"><span className="block text-[14px] font-black">الحصة التجريبية متاحة</span><span className="block text-[12px] font-bold text-[#0B0E14]/55">اختار كورسك ومعادك</span></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
