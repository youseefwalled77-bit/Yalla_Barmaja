"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Award, CalendarClock, Check, ChevronDown, Clock3, Laptop, Play,
  ShieldCheck, Star, Target, Users, Video, Wifi, Zap,
} from "lucide-react";
import { courses, money, type Course } from "@/lib/courses";
import { Footer, Header } from "./chrome";
import BookingModal from "./BookingModal";
import { CourseCard } from "./Home";

type ProgressBannerData = {
  access: { canTrack: boolean; reason: string | null };
  enrollment: { bookingType: string };
  payment: { status: string };
  summary: { totalLessons: number; completedLessons: number; remainingLessons: number; percentage: number; currentLesson: number | null };
};

export default function CourseDetail({ course: c }: { course: Course }) {
  const [booking, setBooking] = useState<{ c: Course | null; t: "trial" | "course" } | null>(null);
  const [openModule, setOpenModule] = useState(0);
  const [progress, setProgress] = useState<ProgressBannerData | null>(null);
  const onBook = (cc?: Course | null, t: "trial" | "course" = "trial") => setBooking({ c: cc ?? c, t });
  const related = courses.filter((x) => x.slug !== c.slug && (x.category === c.category || x.age === c.age)).slice(0, 3);
  const discount = Math.round((1 - c.price / c.oldPrice) * 100);

  useEffect(() => {
    let active = true;
    fetch(`/api/progress/${c.slug}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (active && data.enrollment?.bookingType === "course") setProgress(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [c.slug]);

  return (
    <>
      <Header />
      <main>
        <section className="border-b-2 border-[#0B0E14]" style={{ background: c.soft }}>
          <div className="grid-paper">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
              <nav className="flex flex-wrap items-center gap-2 text-[14px] font-extrabold text-[#0B0E14]/55" aria-label="مسار التنقل">
                <Link href="/" className="hover:text-[#0B0E14]">الرئيسية</Link>
                <span>/</span>
                <Link href="/#courses" className="hover:text-[#0B0E14]">الكورسات</Link>
                <span>/</span>
                <span className="text-[#0B0E14]">{c.title}</span>
              </nav>

              <div className="mt-8 grid items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border-2 border-[#0B0E14] bg-[#0B0E14] px-3.5 py-1 font-mono text-[12px] font-bold tracking-wider text-[#22ACE8]" dir="ltr">{c.english}</span>
                    <span className="rounded-full border-2 border-[#0B0E14] bg-white px-3.5 py-1 text-[13.5px] font-black">{c.ageLabel}</span>
                    <span className="rounded-full border-2 border-[#0B0E14] bg-white px-3.5 py-1 text-[13.5px] font-black">{c.level}</span>
                    <span className="rounded-full border-2 border-[#0B0E14] bg-white px-3.5 py-1 text-[13.5px] font-black">{c.category}</span>
                  </div>
                  <h1 className="mt-5 text-[42px] font-black leading-[1.14] tracking-tight sm:text-6xl sm:leading-[1.1]">{c.title}</h1>
                  <p className="mt-4 max-w-2xl text-lg font-bold leading-9 text-[#0B0E14]/70 sm:text-xl sm:leading-9">{c.tagline}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 font-extrabold">
                    <span className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-5 w-5 fill-[#7FD4F7]" />)}
                      {c.rating.toFixed(1)} <span className="text-[#0B0E14]/50">من {c.reviews} تقييم</span>
                    </span>
                    <span className="flex items-center gap-1.5"><Users className="h-5 w-5" /> {money(c.students)} طالب لحد دلوقتي</span>
                  </div>
                  <div className="mt-8 flex items-center gap-3.5">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-[#0B0E14] font-black shadow-[3px_3px_0_#0B0E14]" style={{ background: c.instructor.color }}>{c.instructor.initials}</span>
                    <span>
                      <span className="block text-[13px] font-extrabold text-[#0B0E14]/50">مدرّبك في الكورس ده</span>
                      <span className="block text-lg font-black leading-6">{c.instructor.name} <span className="text-[14.5px] font-bold text-[#0B0E14]/55">· {c.instructor.role}</span></span>
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <div className="dots relative h-[240px] overflow-hidden rounded-[26px] border-2 border-[#0B0E14] shadow-[8px_8px_0_#0B0E14] sm:h-[280px]" style={{ background: c.color }}>
                    <span className="absolute -bottom-10 start-2 font-mono text-[190px] font-bold leading-none tracking-tighter sm:text-[220px]" dir="ltr">{c.glyph}</span>
                    <span dir="ltr" className="absolute bottom-5 end-5 max-w-[82%] truncate rounded-xl bg-[#0B0E14] px-3.5 py-2.5 font-mono text-[13px] text-[#22ACE8]">{c.snippet}</span>
                    {c.seats <= 4 && (
                      <span className="absolute top-5 end-5 -rotate-2 rounded-lg border-2 border-[#0B0E14] bg-[#0B7BC4] px-3 py-1.5 text-[13.5px] font-black text-white">
                        فاضل {c.seats} أماكن في الدفعة
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {progress && (
          <section className="border-b-2 border-[#0B0E14] bg-[#0B0E14] text-[#F5FAFF]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-4 py-6 sm:px-6">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[#22ACE8]/50 bg-[#22ACE8]/10 text-[#22ACE8]"><Target className="h-6 w-6" /></span>
                <div className="min-w-0">
                  {progress.access.canTrack ? (
                    <>
                      <p className="font-black">تقدمك في الكورس: {progress.summary.completedLessons} من {progress.summary.totalLessons} دروس</p>
                      <p className="font-bold text-white/60">باقي {progress.summary.remainingLessons} دروس{progress.summary.currentLesson ? ` · الدرس الحالي #${progress.summary.currentLesson}` : " · خلّصت الكورس"}</p>
                    </>
                  ) : (
                    <>
                      <p className="font-black">الكورس جاهز يتفتح</p>
                      <p className="font-bold text-white/60">{progress.access.reason || "ارفع صورة التحويل ورقم المرسل عشان يتفتح الكورس."}</p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-3 w-40 overflow-hidden rounded-full bg-white/10 sm:w-56" role="progressbar" aria-valuenow={progress.summary.percentage} aria-valuemin={0} aria-valuemax={100} aria-label="تقدمك في الكورس">
                  <div className="h-full bg-[#22ACE8] transition-all" style={{ width: `${progress.summary.percentage}%` }} />
                </div>
                <p className="font-mono text-xl font-bold text-[#22ACE8]" dir="ltr">{progress.access.canTrack ? `${progress.summary.percentage}%` : "0%"}</p>
                <Link href={`/learn/${c.slug}`} className="flex items-center gap-2 rounded-xl border-2 border-[#22ACE8] bg-[#22ACE8] px-4 py-2.5 font-black text-[#0B0E14] transition hover:-translate-y-0.5">
                  {progress.access.canTrack ? "متابعة الدروس" : "رفع إثبات التحويل"} <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_380px] lg:py-20">
          <div className="min-w-0">
            <h2 className="text-3xl font-black sm:text-4xl">الكورس ده عبارة عن إيه؟</h2>
            <p className="mt-4 text-[17.5px] font-semibold leading-9 text-[#0B0E14]/72">{c.description}</p>

            <h2 className="mt-14 text-3xl font-black">هتطلع بإيه في إيدك</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {c.projects.map((p, i) => (
                <article key={p.title} className="rounded-2xl border-2 border-[#0B0E14] bg-white p-5 shadow-[4px_4px_0_#0B0E14]">
                  <span className="font-mono text-[12px] font-bold tracking-wider text-[#0B7BC4]" dir="ltr">PROJECT 0{i + 1}</span>
                  <h3 className="mt-2 text-lg font-black leading-7">{p.title}</h3>
                  <p className="mt-1.5 font-semibold leading-6.5 text-[#0B0E14]/62">{p.desc}</p>
                </article>
              ))}
            </div>

            <h2 className="mt-14 text-3xl font-black">المهارات اللي هتكتسبها</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {c.skills.map((s) => (
                <span key={s} className="flex items-center gap-3 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 font-black">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 border-[#0B0E14]" style={{ background: c.color }}><Check className="h-4 w-4" strokeWidth={3.5} /></span>
                  {s}
                </span>
              ))}
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-black">المنهج، وحدة وحدة</h2>
              <span className="rounded-full border-2 border-[#0B0E14] bg-[#E4F4FD] px-4 py-1.5 font-black">{c.curriculum.length} وحدات · {c.sessions} حصة مباشرة</span>
            </div>
            <div className="mt-6 space-y-3">
              {c.curriculum.map((m, i) => (
                <div key={m.title} className={`overflow-hidden rounded-2xl border-2 border-[#0B0E14] ${openModule === i ? "bg-white shadow-[5px_5px_0_#0B0E14]" : "bg-white/65"}`}>
                  <button onClick={() => setOpenModule(openModule === i ? -1 : i)} className="flex w-full items-center gap-4 px-5 py-4.5 text-start" aria-expanded={openModule === i}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] font-mono font-bold" style={{ background: openModule === i ? c.color : "#E4F4FD" }} dir="ltr">0{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17.5px] font-black">{m.title}</span>
                      <span className="block text-[13.5px] font-bold text-[#0B0E14]/50">{m.lessons} حصص · مشروع تطبيقي في آخرها</span>
                    </span>
                    <ChevronDown className={`h-5.5 w-5.5 shrink-0 transition ${openModule === i ? "rotate-180" : ""}`} />
                  </button>
                  {openModule === i && (
                    <div className="animate-pop px-5 pb-6 ps-[76px]">
                      <p className="font-semibold leading-8 text-[#0B0E14]/68">{m.desc}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {Array.from({ length: m.lessons }).map((_, l) => (
                          <span key={l} className="flex items-center gap-1.5 rounded-lg border-2 border-[#0B0E14]/15 bg-[#F5FAFF] px-3 py-1.5 text-[13px] font-extrabold text-[#0B0E14]/65">
                            <Play className="h-3.5 w-3.5" /> حصة {c.curriculum.slice(0, i).reduce((a, x) => a + x.lessons, 0) + l + 1}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <h2 className="mt-14 text-3xl font-black">قبل ما تبدأ</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { Icon: Laptop, t: "لابتوب أو كمبيوتر", s: "أي جهاز حديث نسبياً يفي بالغرض، والتابلت مش كفاية" },
                { Icon: Wifi, t: "إنترنت مستقر", s: "الحصص مباشرة بكاميرا ومايك، فالاتصال الكويس بيفرق" },
                { Icon: Award, t: c.level === "من الصفر" ? "ولا أي خبرة سابقة" : `مستوى: ${c.level}`, s: c.level === "من الصفر" ? "بنبدأ من الصفر التام، حتى لو أول مرة تمسك جهاز" : "والحصة التجريبية بتأكد إن مستواك مناسب بالظبط" },
              ].map(({ Icon, t, s }) => (
                <div key={t} className="rounded-2xl border-2 border-[#0B0E14] bg-white p-5">
                  <Icon className="h-7 w-7 text-[#0B7BC4]" />
                  <h3 className="mt-3 font-black">{t}</h3>
                  <p className="mt-1 font-semibold leading-6.5 text-[#0B0E14]/62">{s}</p>
                </div>
              ))}
            </div>
          </div>

          {/* booking card */}
          <aside className="h-fit lg:sticky lg:top-28">
            <div className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-7 shadow-[7px_7px_0_#0B0E14]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-bold text-[#0B0E14]/45 line-through">{money(c.oldPrice)} ج.م</p>
                  <p className="text-[40px] font-black leading-10">{money(c.price)} <span className="text-lg">ج.م</span></p>
                </div>
                <span className="rotate-2 rounded-lg border-2 border-[#0B0E14] bg-[#0B7BC4] px-2.5 py-1 font-black text-white">وفّر {discount}%</span>
              </div>
              <p className="mt-2 font-bold text-[#0B0E14]/55">أو قسّطها على دفعتين من غير فوائد. الحصة الأولى مجانية في الحالتين.</p>

              <button onClick={() => onBook(c, "trial")} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-4 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                <Zap className="h-5 w-5" /> احجز الحصة المجانية
              </button>
              <button onClick={() => onBook(c, "course")} className="mt-3 w-full rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14] py-3.5 font-black text-[#F5FAFF] transition hover:-translate-y-0.5">
                اشترك في الكورس على طول
              </button>

              <ul className="mt-7 space-y-3.5 border-t-2 border-dashed border-[#0B0E14]/15 pt-6 font-extrabold">
                {[
                  { Icon: CalendarClock, t: `الدفعة الجاية تبدأ ${c.nextStart}` },
                  { Icon: Video, t: `${c.sessions} حصة مباشرة على ${c.weeks} أسابيع` },
                  { Icon: Clock3, t: `${c.mins} دقيقة للحصة، مرتين في الأسبوع` },
                  { Icon: Users, t: "مجموعة أقصاها 8 طلاب" },
                  { Icon: Award, t: "مشروع تخرج ومعرض مشاريع وشهادة" },
                ].map(({ Icon, t }) => (
                  <li key={t} className="flex items-center gap-3"><Icon className="h-5.5 w-5.5 shrink-0 text-[#0B7BC4]" />{t}</li>
                ))}
              </ul>
              <div className="mt-6 flex gap-3 rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC] p-4">
                <ShieldCheck className="h-6 w-6 shrink-0" />
                <p className="text-[14.5px] font-bold leading-6.5"><span className="font-black">ضمان أول حصتين:</span> لو الكورس مش مناسب، فلوسك بترجع كاملة من غير أي أسئلة.</p>
              </div>
              {c.seats <= 4 && (
                <p className="mt-4 text-center font-black text-[#0B7BC4]">فاضل {c.seats} أماكن بس في دفعة {c.nextStart}</p>
              )}
            </div>
            <Link href="/#courses" className="mt-5 flex items-center justify-center gap-2 font-black text-[#0B0E14]/60 transition hover:text-[#0B0E14]">
              <ArrowRight className="h-5 w-5" /> رجوع لكل الكورسات
            </Link>
          </aside>
        </section>

        {related.length > 0 && (
          <section className="border-t-2 border-[#0B0E14] bg-[#E4F4FD]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="text-3xl font-black sm:text-4xl">ممكن يعجبك كمان</h2>
                <Link href="/#courses" className="flex items-center gap-1.5 font-black text-[#0B7BC4]">كل الكورسات <ArrowLeft className="h-5 w-5" /></Link>
              </div>
              <div className="mt-9 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {related.map((r) => <CourseCard key={r.slug} c={r} onBook={onBook} />)}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
      {booking && <BookingModal initialCourse={booking.c} initialType={booking.t} onClose={() => setBooking(null)} />}
    </>
  );
}
