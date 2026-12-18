"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpLeft, BookOpenCheck, CalendarClock, Check, Clapperboard, Clock3, Flame,
  GraduationCap, Play, RotateCcw, Search, SlidersHorizontal, Sparkles, Star, Trophy, Users, Video, X, Zap,
} from "lucide-react";
import { ageGroups, categories, courses, money, type Course } from "@/lib/courses";
import { Footer, Header } from "./chrome";
import BookingModal from "./BookingModal";
import { Faq, FinalCta, Instructor, Mentors, Pricing, Quiz, SectionHead, TrackContact, Voices, type OnBook } from "./Sections";

/* ---------------------------------- robot --------------------------------- */

function Robot({ color, power, runKey }: { color: string; power: string; runKey: number }) {
  return (
    <div key={runKey} className={runKey ? "animate-jump" : ""}>
      <svg viewBox="0 0 200 190" className="h-36 w-36 sm:h-40 sm:w-40" role="img" aria-label="الروبوت اللي برمجته">
        {/* antenna */}
        <line x1="100" y1="38" x2="100" y2="16" stroke="#0B0E14" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="12" r="9" fill="#0B7BC4" stroke="#0B0E14" strokeWidth="4" />
        {/* arms */}
        <rect x="14" y="86" width="18" height="58" rx="9" fill={color} stroke="#0B0E14" strokeWidth="4" transform={power === "يرقص" ? "rotate(-34 23 90)" : "rotate(12 23 90)"} />
        <rect x="168" y="86" width="18" height="58" rx="9" fill={color} stroke="#0B0E14" strokeWidth="4" transform={power === "يرقص" ? "rotate(34 177 90)" : power === "يطلق ليزر" ? "rotate(-72 177 90)" : "rotate(-12 177 90)"} />
        {power === "يطلق ليزر" && runKey > 0 && <line x1="186" y1="58" x2="200" y2="34" stroke="#0B7BC4" strokeWidth="6" strokeLinecap="round" />}
        {/* body */}
        <rect x="42" y="36" width="116" height="112" rx="26" fill={color} stroke="#0B0E14" strokeWidth="5" />
        <rect x="58" y="54" width="84" height="62" rx="16" fill="#0B0E14" />
        {/* eyes */}
        {power === "يطلق ليزر" ? (
          <>
            <circle cx="82" cy="82" r="8" fill="#0B7BC4" /><circle cx="118" cy="82" r="8" fill="#0B7BC4" />
          </>
        ) : power === "يرقص" ? (
          <>
            <path d="M72 86 Q82 74 92 86" fill="none" stroke="#22ACE8" strokeWidth="5" strokeLinecap="round" />
            <path d="M108 86 Q118 74 128 86" fill="none" stroke="#22ACE8" strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="82" cy="82" r="9" fill="#22ACE8" /><circle cx="118" cy="82" r="9" fill="#22ACE8" />
            <circle cx="85" cy="79" r="3" fill="#0B0E14" /><circle cx="121" cy="79" r="3" fill="#0B0E14" />
          </>
        )}
        <path d={power === "يرقص" ? "M84 100 Q100 112 116 100" : "M86 103 Q100 110 114 103"} fill="none" stroke="#F5FAFF" strokeWidth="5" strokeLinecap="round" />
        {/* chest */}
        <circle cx="100" cy="132" r="9" fill="#F5FAFF" stroke="#0B0E14" strokeWidth="4" />
        <path d="M100 126 L94 134 H99 L97 140 L106 131 H101 Z" fill="#0B7BC4" />
        {/* feet / flames */}
        {power === "يطير" && runKey > 0 ? (
          <>
            <path d="M66 150 Q60 174 72 186 Q82 172 78 150 Z" fill="#7FD4F7" stroke="#0B0E14" strokeWidth="3.5" />
            <path d="M122 150 Q116 174 128 186 Q138 172 134 150 Z" fill="#0B7BC4" stroke="#0B0E14" strokeWidth="3.5" />
          </>
        ) : (
          <>
            <rect x="60" y="148" width="30" height="14" rx="7" fill="#0B0E14" />
            <rect x="110" y="148" width="30" height="14" rx="7" fill="#0B0E14" />
          </>
        )}
      </svg>
    </div>
  );
}

const ROBOT_COLORS = [
  { c: "#22ACE8", n: "ليموني" }, { c: "#0B7BC4", n: "برتقالي" },
  { c: "#7ED3F7", n: "سماوي" }, { c: "#7FD4F7", n: "أصفر" }, { c: "#AAB8FF", n: "بنفسجي" },
];
const POWERS = ["يطير", "يرقص", "يطلق ليزر"];

function Playground() {
  const [name, setName] = useState("روبو");
  const [color, setColor] = useState(ROBOT_COLORS[0]);
  const [power, setPower] = useState(POWERS[0]);
  const [runKey, setRunKey] = useState(0);
  const clean = name.trim().slice(0, 14) || "روبو";

  return (
    <div className="relative">
      <div className="animate-floaty absolute -top-7 -start-3 z-10 hidden -rotate-6 rounded-xl border-2 border-[#0B0E14] bg-[#7FD4F7] px-3.5 py-1.5 font-mono text-[13px] font-bold shadow-[3px_3px_0_#0B0E14] md:block" style={{ "--r": "-6deg" } as React.CSSProperties} dir="ltr">
        print(&quot;hello!&quot;)
      </div>
      <div className="animate-floaty absolute -bottom-6 -end-3 z-10 hidden rotate-3 items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2 text-[13px] font-black shadow-[3px_3px_0_#0B0E14] md:flex" style={{ "--r": "3deg", animationDelay: "1.2s" } as React.CSSProperties}>
        <Star className="h-4 w-4 fill-[#7FD4F7]" /> 4.9 من 3,100+ تقييم
      </div>

      <div className="overflow-hidden rounded-[26px] border-2 border-[#0B0E14] bg-[#0B0E14] shadow-[10px_10px_0_#0B0E14]">
        <div className="flex items-center justify-between border-b-2 border-[#0B0E14] bg-[#E4F4FD] px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#0B0E14] bg-[#0B7BC4]" />
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#0B0E14] bg-[#7FD4F7]" />
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#0B0E14] bg-[#22ACE8]" />
          </div>
          <p className="font-mono text-[13px] font-bold" dir="ltr">my_first_robot.py</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="" className="h-6 w-6 rounded-full" />
          <span className="hidden rounded-md border-2 border-[#0B0E14] bg-white px-2 py-0.5 text-[11px] font-black sm:block">جرّب بنفسك</span>
        </div>

        <div dir="ltr" className="px-6 py-5 font-mono text-[15px] leading-[1.9] text-[#F5FAFF] sm:text-base">
          <p><span className="text-white/30">1&nbsp;&nbsp;</span><span className="text-[#7ED3F7]">from</span> yalla <span className="text-[#7ED3F7]">import</span> Robot</p>
          <p><span className="text-white/30">2&nbsp;&nbsp;</span>robot = <span className="text-[#7FD4F7]">Robot</span>(<span className="text-[#22ACE8]">&quot;{clean}&quot;</span>)</p>
          <p><span className="text-white/30">3&nbsp;&nbsp;</span>robot.color = <span style={{ color: color.c }}>&quot;{color.n}&quot;</span></p>
          <p><span className="text-white/30">4&nbsp;&nbsp;</span>robot.power = <span className="text-[#22ACE8]">&quot;{power}&quot;</span></p>
          <p><span className="text-white/30">5&nbsp;&nbsp;</span>robot.<span className="text-[#7FD4F7]">run</span>()<span className="animate-blink text-[#22ACE8]">▌</span></p>
        </div>

        <div className="dots relative flex min-h-[196px] items-center justify-center gap-4 border-y-2 border-[#0B0E14] bg-[#F5FAFF] px-5 py-4">
          <Robot color={color.c} power={power} runKey={runKey} />
          <div className={`relative max-w-[215px] rounded-2xl border-2 border-[#0B0E14] bg-white px-4 py-3 shadow-[3px_3px_0_#0B0E14] transition-all ${runKey ? "opacity-100" : "opacity-45"}`}>
            <p className="font-black leading-6">
              {runKey ? <>أهلاً! أنا {clean}، وأنا {power === "يطير" ? "بطير" : power === "يرقص" ? "برقص" : "بطلق ليزر"}</> : "غيّر الكود اللي فوق واضغط «شغّل»…"}
            </p>
            {runKey > 0 && <p dir="ltr" className="mt-1 text-start font-mono text-[11px] font-bold text-[#3E7A00]">✓ ran in 0.042s · 0 errors</p>}
          </div>
        </div>

        <div className="space-y-4 bg-white px-5 py-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-[13px] font-black text-[#0B0E14]/55" htmlFor="robot-name">اسم الروبوت</label>
            <input
              id="robot-name" value={name} maxLength={14} onChange={(e) => setName(e.target.value)}
              className="w-32 rounded-lg border-2 border-[#0B0E14] bg-[#F5FAFF] px-3 py-1.5 font-black outline-none focus:shadow-[2px_2px_0_#0B0E14]"
            />
            <span className="text-[13px] font-black text-[#0B0E14]/55">اللون</span>
            <div className="flex gap-1.5">
              {ROBOT_COLORS.map((c) => (
                <button
                  key={c.c} aria-label={`لون ${c.n}`} title={c.n} onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-lg border-2 border-[#0B0E14] transition hover:-translate-y-0.5 ${color.c === c.c ? "shadow-[2px_2px_0_#0B0E14] ring-2 ring-[#0B0E14] ring-offset-1" : ""}`}
                  style={{ background: c.c }}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-black text-[#0B0E14]/55">القوة الخارقة</span>
            {POWERS.map((p) => (
              <button key={p} onClick={() => setPower(p)} className={`rounded-full border-2 border-[#0B0E14] px-3.5 py-1.5 text-[14px] font-black transition ${power === p ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-[#F5FAFF] hover:bg-[#E4F4FD]"}`}>
                {p}
              </button>
            ))}
            <button
              onClick={() => setRunKey((k) => k + 1)}
              className="ms-auto flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#0B7BC4] px-6 py-2.5 font-black text-white shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 active:translate-y-0"
            >
              <Play className="h-4.5 w-4.5 fill-white" /> {runKey ? "شغّل تاني" : "شغّل الكود"}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-[13px] font-bold text-[#0B0E14]/50">ده بالظبط اللي بيحصل في أول حصة: بتكتب، بتشغّل، وبتشوف نتيجتك بعينك.</p>
    </div>
  );
}

/* -------------------------------- course card ------------------------------ */

export function CourseCard({ c, onBook }: { c: Course; onBook: OnBook }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[24px] border-2 border-[#0B0E14] bg-white shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1.5 hover:shadow-[8px_8px_0_#0B0E14]">
      <Link href={`/courses/${c.slug}`} className="dots relative block h-[168px] shrink-0 overflow-hidden border-b-2 border-[#0B0E14]" style={{ background: c.color }}>
        <span className="absolute -bottom-7 -start-2 font-mono text-[118px] font-bold leading-none tracking-tighter text-[#0B0E14]/90 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105" dir="ltr">
          {c.glyph}
        </span>
        <span className="absolute top-4 start-4 rounded-full border-2 border-[#0B0E14] bg-white px-3 py-0.5 text-[13px] font-black">{c.ageLabel}</span>
        {c.popular && (
          <span className="absolute top-4 end-4 flex -rotate-2 items-center gap-1 rounded-lg border-2 border-[#0B0E14] bg-[#0B0E14] px-2.5 py-1 text-[12px] font-black text-[#7FD4F7]">
            <Flame className="h-3.5 w-3.5" /> الأشهر
          </span>
        )}
        <span dir="ltr" className="absolute bottom-4 end-4 max-w-[72%] truncate rounded-lg bg-[#0B0E14] px-2.5 py-1.5 font-mono text-[11.5px] font-medium text-[#22ACE8]">
          {c.snippet}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2 text-[13px] font-black">
          <span className="text-[#0B7BC4]">{c.category}</span>
          <span className="text-[#0B0E14]/25">·</span>
          <span className="text-[#0B0E14]/55">{c.level}</span>
          <span className="ms-auto flex items-center gap-1"><Star className="h-4 w-4 fill-[#7FD4F7]" />{c.rating.toFixed(1)}<span className="font-bold text-[#0B0E14]/40">({c.reviews})</span></span>
        </div>
        <Link href={`/courses/${c.slug}`} className="mt-2 text-[23px] font-black leading-8 transition hover:text-[#0B7BC4]">{c.title}</Link>
        <p className="mt-1.5 font-semibold leading-7 text-[#0B0E14]/62">{c.tagline}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {c.skills.slice(0, 3).map((s) => (
            <span key={s} className="rounded-md px-2.5 py-1 text-[12.5px] font-extrabold" style={{ background: c.soft }}>{s}</span>
          ))}
          <span className="rounded-md bg-[#0B0E14]/5 px-2.5 py-1 text-[12.5px] font-extrabold text-[#0B0E14]/55">+{c.skills.length - 3}</span>
        </div>
        <div className="mt-5 flex items-center gap-4 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 text-[13.5px] font-extrabold text-[#0B0E14]/60">
          <span className="flex items-center gap-1.5"><CalendarClock className="h-4.5 w-4.5" />{c.weeks} أسابيع</span>
          <span className="flex items-center gap-1.5"><Video className="h-4.5 w-4.5" />{c.sessions} حصة مباشرة</span>
          {c.seats <= 4 && <span className="ms-auto font-black text-[#0B7BC4]">فاضل {c.seats} أماكن</span>}
        </div>
        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            <span className="text-[13px] font-bold text-[#0B0E14]/45 line-through">{money(c.oldPrice)} ج.م</span>
            <p className="text-[26px] font-black leading-7">{money(c.price)} <span className="text-[15px]">ج.م</span></p>
          </div>
          <p className="text-end text-[12.5px] font-extrabold leading-5 text-[#0B0E14]/50">تبدأ {c.nextStart}<br /><span className="text-[#3E7A00]">الأولى مجانية</span></p>
        </div>
        <div className="mt-4 flex gap-2.5">
          <button onClick={() => onBook(c, "trial")} className="flex-1 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
            جرّب مجاناً
          </button>
          <Link href={`/courses/${c.slug}`} className="flex items-center gap-1 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 font-black transition hover:bg-[#E4F4FD]">
            التفاصيل <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/* ---------------------------------- home ---------------------------------- */

const PATHS = [
  { age: "7-10", label: "7 – 10", name: "المستكشف الصغير", c: "#7FD4F7", desc: "برمجة بصرية من غير كتابة. بنبني العقل المنطقي والثقة قبل أي لغة برمجة.", stops: ["نجوم سكراتش", "قصص وألعاب تفاعلية", "أول خطوات بايثون"], goal: "لعبة كاملة بيعرضها بنفسه" },
  { age: "11-14", label: "11 – 14", name: "البنّاء", c: "#22ACE8", desc: "لغات برمجة حقيقية بمشاريع بيحبها: ألعاب ومواقع وروبوتات، وكل مرحلة بتسلّم للي بعدها.", stops: ["بايثون من الصفر", "Roblox أو الويب", "روبوتات أردوينو"], goal: "مشاريع منشورة بروابط حقيقية" },
  { age: "15-18", label: "15 – 18", name: "الصانع الجاد", c: "#7ED3F7", desc: "مهارات بجد قبل الجامعة: ذكاء اصطناعي وتطبيقات موبايل، بمعرض أعمال يليق بملف تقديمه.", stops: ["أساسيات متقدمة", "تطبيقات Flutter", "ذكاء اصطناعي تطبيقي"], goal: "بورتفوليو جاهز للجامعة والمسابقات" },
  { age: "18+", label: "18+", name: "المحترف", c: "#4C7DFF", desc: "مسارات مهنية مكثفة بشغل بمستوى الشركات، مراجعة كود شخصية، وتحضير حقيقي للمقابلات.", stops: ["احتراف الواجهات", "بيانات وذكاء اصطناعي", "مشروع تخرج ومقابلات"], goal: "جاهزية كاملة لسوق الشغل" },
];

export default function Home() {
  const [booking, setBooking] = useState<{ c: Course | null; t: "trial" | "course" } | null>(null);
  const [cat, setCat] = useState("الكل");
  const [age, setAge] = useState("كل الأعمار");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const coursesRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetch("/api/courses", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (Array.isArray(data.courses) && data.courses.length) setDbCourses(data.courses);
      })
      .catch(() => {});
  }, []);

  const allCourses = dbCourses.length ? dbCourses : courses;

  const onBook: OnBook = (c = null, t = "trial") => setBooking({ c: c ?? null, t });

  const goAge = (a: string) => {
    setAge(a); setCat("الكل"); setQ("");
    coursesRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = allCourses.filter((c) => {
      if (cat !== "الكل" && c.category !== cat) return false;
      if (age !== "كل الأعمار" && c.age !== age) return false;
      if (needle && !`${c.title} ${c.english} ${c.tagline} ${c.skills.join(" ")} ${c.category}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    return [...out].sort((a, b) =>
      sort === "cheap" ? a.price - b.price : sort === "expensive" ? b.price - a.price : sort === "rating" ? b.rating - a.rating : b.students - a.students,
    );
  }, [allCourses, cat, age, q, sort]);

  const marquee = ["Scratch", "Python", "Roblox", "HTML/CSS", "JavaScript", "Arduino", "Flutter", "React", "AI & Machine Learning", "Next.js", "Data Science", "C++"];

  return (
    <>
      <Header />
      <main>
        {/* ------------------------------- hero ------------------------------- */}
        <section className="grid-paper relative overflow-hidden">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0B0E14] bg-white px-4 py-1.5 text-[14px] font-black shadow-[3px_3px_0_#0B0E14]">
                <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3E7A00] opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#3E7A00]" /></span>
                حصص برمجة مباشرة بالعربي · مجموعات أقصاها 8 طلاب
              </span>
              <h1 className="mt-6 text-[46px] font-black leading-[1.12] tracking-tight sm:text-7xl sm:leading-[1.08]">
                مش هتحفظ كود.
                <br />
                <span className="relative inline-block whitespace-nowrap">
                  <span className="absolute inset-x-0 bottom-1.5 top-[58%] -rotate-1 rounded-sm bg-[#22ACE8]" aria-hidden />
                  <span className="relative">هتبني بيه.</span>
                </span>{" "}
                <span className="text-[#0B7BC4]">يلا بينا؟</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg font-semibold leading-9 text-[#0B0E14]/68 sm:text-xl sm:leading-9">
                في يلا برمجة، الطالب من سن 7 لحد الاحتراف بيطلع من كل كورس بحاجة شغّالة من صنع إيده: لعبة منشورة، موقع برابط حقيقي، تطبيق على موبايله، أو روبوت بيتحرك في الأوضة. مش شهادة وخلاص.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <button onClick={() => onBook(null, "trial")} className="flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] px-7 py-4 text-lg font-black text-white shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#0B0E14]">
                  <Zap className="h-5 w-5 fill-white" /> احجز حصة تجريبية مجانية
                </button>
                <button onClick={() => coursesRef.current?.scrollIntoView({ behavior: "smooth" })} className="flex items-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-white px-7 py-4 text-lg font-black shadow-[5px_5px_0_#0B0E14] transition hover:-translate-y-1">
                  شوف الكورسات <ArrowLeft className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3.5 flex items-center gap-1.5 text-[14px] font-extrabold text-[#0B0E14]/55">
                <Check className="h-4.5 w-4.5 text-[#3E7A00]" strokeWidth={3.5} /> من غير بيانات دفع، ومن غير أي التزام بعد الحصة
              </p>

              <div className="mt-9 border-t-2 border-dashed border-[#0B0E14]/15 pt-6">
                <p className="font-black">الطالب عنده كام سنة؟ <span className="font-bold text-[#0B0E14]/50">هنوديك للكورسات المناسبة على طول</span></p>
                <div className="mt-3.5 flex flex-wrap gap-2.5">
                  {PATHS.map((p) => (
                    <button key={p.age} onClick={() => goAge(p.age)} className="rounded-xl border-2 border-[#0B0E14] px-5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5" style={{ background: p.c }}>
                      {p.age === "18+" ? "18 سنة فأكتر" : `${p.label} سنين`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <div className="flex -space-x-2.5 space-x-reverse">
                  {[["آ", "#7FD4F7"], ["ل", "#7ED3F7"], ["م", "#22ACE8"], ["س", "#4C7DFF"], ["ن", "#AAB8FF"]].map(([i, c]) => (
                    <span key={i} className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#0B0E14] font-black" style={{ background: c }}>{i}</span>
                  ))}
                </div>
                <div className="text-[15px] font-bold leading-6">
                  <span className="flex items-center gap-1 font-black">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-4.5 w-4.5 fill-[#7FD4F7]" />)} 4.9
                  </span>
                  أكتر من 18,000 طالب برمجوا معانا من 12 دولة عربية
                </div>
              </div>
            </div>
            <Playground />
          </div>
        </section>

        {/* ----------------------------- marquee ------------------------------ */}
        <div className="overflow-hidden border-y-2 border-[#0B0E14] bg-[#0B0E14] py-3.5" dir="ltr" aria-hidden>
          <div className="animate-marquee flex w-max items-center gap-8 pe-8">
            {[...marquee, ...marquee].map((m, i) => (
              <span key={i} className="flex items-center gap-8 whitespace-nowrap font-mono text-[15px] font-bold tracking-wide text-[#F5FAFF]">
                {m} <span className="text-[#22ACE8]">{"</>"}</span>
              </span>
            ))}
          </div>
        </div>

        {/* ------------------------------ stats ------------------------------- */}
        <section className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-4 sm:px-6 lg:grid-cols-4">
          {[
            ["18,000+", "طالب وطالبة اتعلموا معانا"],
            ["8 بس", "أقصى عدد في الحصة الواحدة"],
            ["96%", "من طلابنا بيكملوا مشروع تخرجهم"],
            ["كل حصة", "تقرير بيوصلك عن تقدم ابنك"],
          ].map(([n, t], i) => (
            <div key={t} className={`px-2 py-10 text-center ${i ? "border-[#0B0E14]/12 lg:border-s-2" : ""}`}>
              <p className="text-4xl font-black tracking-tight sm:text-5xl">{n}</p>
              <p className="mx-auto mt-1.5 max-w-[210px] font-bold leading-6 text-[#0B0E14]/55">{t}</p>
            </div>
          ))}
        </section>

        {/* ----------------------------- courses ------------------------------ */}
        <section id="courses" ref={coursesRef} className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 pt-10 sm:px-6 lg:pb-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead
              kicker="ALL COURSES"
              title={<>اختار كورسك، <span className="text-[#0B7BC4]">وكل حاجة واضحة من الأول</span></>}
              sub="المنهج والسعر وعدد الحصص والمشاريع اللي هتطلع بيها — كله مكتوب. دوس على أي كورس عشان تشوف تفاصيله كاملة قبل ما تقرر."
            />
            <span className="rounded-full border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2 font-black shadow-[3px_3px_0_#0B0E14]">
              {list.length} من {courses.length} كورسات
            </span>
          </div>

          <div className="sticky top-[72px] z-30 -mx-4 mt-10 border-y-2 border-[#0B0E14] bg-[#F5FAFF]/97 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر: بايثون، ألعاب، روبوت…" className="w-full rounded-full border-2 border-[#0B0E14] bg-white py-2.5 ps-11 pe-4 font-bold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14]" />
                {q && <button onClick={() => setQ("")} aria-label="امسح البحث" className="absolute end-3 top-1/2 -translate-y-1/2"><X className="h-4.5 w-4.5" /></button>}
              </div>
              <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto py-0.5">
                {categories.map((c) => (
                  <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full border-2 border-[#0B0E14] px-4 py-2 font-black transition ${cat === c ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-white hover:bg-[#E4F4FD]"}`}>{c}</button>
                ))}
              </div>
              <label className="flex items-center gap-2 rounded-full border-2 border-[#0B0E14] bg-white px-4 py-2 font-black">
                <SlidersHorizontal className="h-4.5 w-4.5" />
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="cursor-pointer bg-transparent font-black outline-none" aria-label="ترتيب الكورسات">
                  <option value="popular">الأكثر شعبية</option>
                  <option value="rating">الأعلى تقييماً</option>
                  <option value="cheap">السعر: من الأقل</option>
                  <option value="expensive">السعر: من الأعلى</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-black text-[#0B0E14]/50">السن:</span>
              {ageGroups.map((a) => (
                <button key={a} onClick={() => setAge(a)} className={`rounded-lg border-2 border-[#0B0E14] px-3.5 py-1 text-[14px] font-black transition ${age === a ? "bg-[#7FD4F7] shadow-[2px_2px_0_#0B0E14]" : "bg-white hover:bg-[#E4F4FD]"}`}>
                  {a === "كل الأعمار" || a === "18+" ? a : `${a.replace("-", " – ")} سنة`}
                </button>
              ))}
              {(cat !== "الكل" || age !== "كل الأعمار" || q) && (
                <button onClick={() => { setCat("الكل"); setAge("كل الأعمار"); setQ(""); }} className="ms-1 flex items-center gap-1 text-[14px] font-black text-[#0B7BC4] underline decoration-2 underline-offset-4">
                  <RotateCcw className="h-4 w-4" /> صفّي الفلاتر
                </button>
              )}
            </div>
          </div>

          {list.length ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((c) => <CourseCard key={c.slug} c={c} onBook={onBook} />)}
            </div>
          ) : (
            <div className="mt-10 rounded-[26px] border-2 border-dashed border-[#0B0E14]/40 bg-white/60 px-6 py-16 text-center">
              <p dir="ltr" className="font-mono text-lg font-bold text-[#0B0E14]/50">{"// 404: no courses found"}</p>
              <h3 className="mt-3 text-2xl font-black">مش لاقيين كورس بالمواصفات دي</h3>
              <p className="mx-auto mt-2 max-w-md font-bold text-[#0B0E14]/60">جرّب تخفّف الفلاتر، أو خد اختبار تحديد المستوى اللي تحت وهو هيرشّحلك أنسب بداية.</p>
              <button onClick={() => { setCat("الكل"); setAge("كل الأعمار"); setQ(""); }} className="mt-6 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3 font-black shadow-[4px_4px_0_#0B0E14]">اعرض كل الكورسات</button>
            </div>
          )}
        </section>

        {/* ------------------------------- paths ------------------------------ */}
        <section id="paths" className="scroll-mt-28 border-y-2 border-[#0B0E14] bg-[#0B0E14]">
          <div className="dots-light">
            <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
              <SectionHead dark kicker="LEARNING PATHS" title={<>مسار كامل لكل سن، <span className="text-[#22ACE8]">مش كورسات متقطعة</span></>} sub="كل مرحلة بتسلّم للي بعدها على طول، فالطالب عمره ما بيقف ويسأل «طب وبعدين؟». ولو دخل في النص، الحصة التجريبية بتحدّد نقطته الصح." />
              <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {PATHS.map((p, idx) => (
                  <article key={p.age} className={`flex flex-col rounded-[24px] border-2 border-[#0B0E14] bg-[#F5FAFF] p-6 ${idx % 2 ? "xl:translate-y-6" : ""}`} style={{ boxShadow: `6px 6px 0 ${p.c}` }}>
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl border-2 border-[#0B0E14] px-3.5 py-1 font-mono text-lg font-bold" style={{ background: p.c }} dir="ltr">{p.label}</span>
                      <span className="font-mono text-[12px] font-bold text-[#0B0E14]/40" dir="ltr">PATH 0{idx + 1}</span>
                    </div>
                    <h3 className="mt-5 text-2xl font-black">{p.name}</h3>
                    <p className="mt-2 font-semibold leading-7 text-[#0B0E14]/65">{p.desc}</p>
                    <ol className="mt-6 flex-1">
                      {p.stops.map((s, i) => (
                        <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
                          {i < p.stops.length - 1 && <span className="absolute start-[13px] top-8 h-[calc(100%-24px)] w-0.5 bg-[#0B0E14]/20" aria-hidden />}
                          <span className="z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-[#0B0E14] font-mono text-[12px] font-bold" style={{ background: p.c }}>{i + 1}</span>
                          <span className="pt-0.5 font-black leading-6">{s}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-6 flex items-start gap-2 border-t-2 border-dashed border-[#0B0E14]/15 pt-4 text-[14.5px] font-extrabold leading-6">
                      <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-[#0B7BC4]" /> {p.goal}
                    </p>
                    <button onClick={() => goAge(p.age)} className="mt-5 flex items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#0B0E14] py-3 font-black text-[#F5FAFF] transition hover:-translate-y-0.5">
                      كورسات السن ده <ArrowLeft className="h-4.5 w-4.5" />
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------- how ------------------------------- */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:py-24">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div className="relative mx-auto w-full max-w-[560px]">
              <div className="overflow-hidden rounded-[26px] border-2 border-[#0B0E14] shadow-[8px_8px_0_#0B0E14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="https://images.pexels.com/photos/4260479/pexels-photo-4260479.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200" alt="طالبة بتتعلم البرمجة أونلاين من البيت وهي مبسوطة" className="aspect-[4/3] w-full object-cover" loading="lazy" />
              </div>
              <div className="absolute -bottom-10 -start-3 w-[54%] -rotate-3 overflow-hidden rounded-[20px] border-2 border-[#0B0E14] shadow-[6px_6px_0_#0B0E14] sm:-start-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="https://images.pexels.com/photos/7868890/pexels-photo-7868890.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200" alt="أطفال بيبنوا روبوت مع بعض في ورشة روبوتات" className="aspect-[4/3] w-full object-cover" loading="lazy" />
              </div>
              <div className="animate-floaty absolute -top-6 end-2 flex rotate-2 items-center gap-2.5 rounded-2xl border-2 border-[#0B0E14] bg-white px-4 py-3 shadow-[4px_4px_0_#0B0E14]" style={{ "--r": "2deg" } as React.CSSProperties}>
                <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8]"><Video className="h-5 w-5" /></span>
                <span className="leading-5"><span className="block font-black">حصة مباشرة دلوقتي</span><span className="block text-[12.5px] font-bold text-[#0B0E14]/55">بايثون · 6 طلاب · م. كريم</span></span>
              </div>
              <div className="absolute -bottom-4 end-3 hidden -rotate-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14] px-4 py-3 text-[#F5FAFF] shadow-[4px_4px_0_#0B7BC4] sm:block">
                <p className="font-mono text-[12px] font-bold text-[#22ACE8]" dir="ltr">project_12: deployed ✓</p>
                <p className="text-[13px] font-bold text-white/60">موقع ليلى بقى على الإنترنت</p>
              </div>
            </div>

            <div className="pt-8 lg:pt-0">
              <SectionHead kicker="HOW IT WORKS" title={<>بنعلّم زي ما المبرمجين <span className="text-[#0B7BC4]">بيشتغلوا بجد</span></>} />
              <ol className="mt-10 space-y-0">
                {[
                  ["حصة تجريبية مجانية", "بنقيس المستوى، ونتأكد إن الكورس والمدرّب مناسبين، والطالب بيبني أول مشروع صغير في الحصة نفسها."],
                  ["حصص مباشرة بمجموعات صغيرة", "مرتين في الأسبوع، 8 طلاب بالكتير. الشرح 20% والتطبيق 80%، والمدرّب بيشوف شاشة كل طالب وهو شغّال."],
                  ["تقرير بعد كل حصة", "الأهل بيوصلوا إيه اتعلّم، وإيه محتاج تقوية، وتسجيل الحصة والواجب. مفيش مفاجآت في آخر الكورس."],
                  ["معرض مشاريع وشهادة", "الكورس بيختم بمشروع تخرج شغّال فعلاً، الطالب بيعرضه بنفسه قدّام أهله وزمايله وبيسمع تعليقات حقيقية."],
                ].map(([t, s], i) => (
                  <li key={t} className="relative flex gap-5 pb-8 last:pb-0">
                    {i < 3 && <span className="absolute start-[23px] top-14 h-[calc(100%-48px)] w-0.5 bg-[#0B0E14]/18" aria-hidden />}
                    <span className="z-10 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-[#0B0E14] font-mono text-lg font-bold shadow-[3px_3px_0_#0B0E14]" style={{ background: ["#7FD4F7", "#22ACE8", "#7ED3F7", "#4C7DFF"][i] }} dir="ltr">
                      0{i + 1}
                    </span>
                    <span>
                      <span className="block text-xl font-black">{t}</span>
                      <span className="mt-1 block max-w-lg font-semibold leading-7 text-[#0B0E14]/65">{s}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { Icon: Users, t: "8 طلاب بالكتير" }, { Icon: Clapperboard, t: "تسجيلات على طول" },
                  { Icon: GraduationCap, t: "شهادة إتمام" }, { Icon: BookOpenCheck, t: "واجب ومراجعة" },
                  { Icon: Clock3, t: "مواعيد مسائية" }, { Icon: Sparkles, t: "مشروع كل مرحلة" },
                ].map(({ Icon, t }) => (
                  <span key={t} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 text-[14px] font-black">
                    <Icon className="h-5 w-5 shrink-0 text-[#0B7BC4]" /> {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <Instructor onBook={onBook} />
        <Quiz onBook={onBook} />
        <Mentors />
        <Pricing onBook={onBook} />
        <Voices />
        <Faq />
        <TrackContact />
        <FinalCta onBook={onBook} />
      </main>
      <Footer />
      {booking && <BookingModal initialCourse={booking.c} initialType={booking.t} onClose={() => setBooking(null)} />}
    </>
  );
}
