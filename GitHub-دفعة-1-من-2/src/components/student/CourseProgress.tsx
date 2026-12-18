"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { celebrate } from "./celebrate";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Award, CalendarClock, Check, ChevronDown, CircleCheckBig, Clock3, LoaderCircle,
  LockKeyhole, Play, RotateCcw, Sparkles, Target, Trophy, Video,
} from "lucide-react";
import { Header, Footer } from "@/components/chrome";
import type { Course } from "@/lib/courses";
import type { ModuleProgress, ProgressSummary } from "@/lib/progress";
import PaymentUpload from "@/components/student/PaymentUpload";
import type { PaymentStatus } from "@/lib/payment";

type Lesson = {
  number: number;
  moduleIndex: number;
  moduleTitle: string;
  moduleDescription: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
};

type ProgressPayload = {
  student: { id: number; fullName: string; age: number };
  course: { slug: string; title: string; english: string; color: string; soft: string; glyph: string; weeks: number; sessions: number; mins: number };
  enrollment: { id: number; code: string; bookingType: string; status: string; preferredDate: string; preferredTime: string; createdAt: string };
  payment: { status: PaymentStatus; recipientNumber: string; senderNumber: string; submittedAt: string | null; reviewedAt: string | null; note: string; hasProof: boolean };
  access: { canTrack: boolean; reason: string | null };
  summary: ProgressSummary;
  lessons: Lesson[];
};

const statusLabels: Record<string, string> = {
  new: "الحجز وصل، وبنراجعه",
  contacted: "تواصلنا مع ولي الأمر",
  confirmed: "الحجز مؤكّد",
  cancelled: "الحجز ملغي",
};

function formatDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(new Date(value));
}

export default function CourseProgress({ course }: { course: Course }) {
  const [data, setData] = useState<ProgressPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingLesson, setSavingLesson] = useState<number | null>(null);
  const [openModule, setOpenModule] = useState(0);
  const [xpToast, setXpToast] = useState<{ xp: number; message: string } | null>(null);
  const [certificateCode, setCertificateCode] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/progress/${course.slug}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "تعذّر تحميل التقدم");
      setData(payload);
      const currentModule = payload.lessons.find((lesson: Lesson) => lesson.number === payload.summary.currentLesson)?.moduleIndex;
      setOpenModule(currentModule ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة وإحنا بنحمّل التقدم");
    } finally {
      setLoading(false);
    }
  }, [course.slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const modules = useMemo(() => {
    if (!data) return [] as { module: ModuleProgress; lessons: Lesson[] }[];
    return data.summary.modules.map((module) => ({
      module,
      lessons: data.lessons.filter((lesson) => lesson.moduleIndex === module.moduleIndex),
    }));
  }, [data]);

  async function toggleLesson(lesson: Lesson) {
    if (!data || savingLesson !== null) return;
    const previous = data;
    const completed = !lesson.completed;
    setSavingLesson(lesson.number);
    setData({
      ...data,
      lessons: data.lessons.map((item) => item.number === lesson.number ? { ...item, completed, completedAt: completed ? new Date().toISOString() : null } : item),
    });

    try {
      const response = await fetch(`/api/progress/${course.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonNumber: lesson.number, completed }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "تعذّر حفظ الدرس");
      setData(payload);
      if (completed && !lesson.completed) {
        celebrate();
        if (payload.gamify?.xpGained) {
          setXpToast({ xp: payload.gamify.xpGained, message: `+${payload.gamify.xpGained} XP` });
          window.setTimeout(() => setXpToast(null), 2600);
        }
        if (payload.certificateCode) setCertificateCode(payload.certificateCode);
      }
    } catch (err) {
      setData(previous);
      setError(err instanceof Error ? err.message : "تعذّر حفظ الدرس، جرّب تاني");
    } finally {
      setSavingLesson(null);
    }
  }

  const summary = data?.summary;
  const currentLesson = data?.lessons.find((lesson) => lesson.number === summary?.currentLesson) || null;
  const lastLesson = data?.lessons.find((lesson) => lesson.number === summary?.lastCompletedLesson) || null;

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F5FAFF]">
        {xpToast && (
          <div className="animate-pop fixed left-1/2 top-20 z-[95] -translate-x-1/2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3 font-black shadow-[4px_4px_0_#0B0E14] rtl:translate-x-1/2" role="status">
            🎉 {xpToast.message} — {(xpToast.xp / 10).toFixed(0)} حصة مكتملة!
          </div>
        )}
        {(certificateCode || summary?.remainingLessons === 0) && (
          <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
            <Link href={`/cert/${certificateCode || ""}`} className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-[#0B0E14] bg-[#FFD166] px-6 py-4 text-center text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
              🏆 مبروك! خلّصت الكورس — اعرض الشهادة الموثّقة
            </Link>
          </div>
        )}
        <section className="border-b-2 border-[#0B0E14]" style={{ background: data?.course.soft || course.soft }}>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
            <nav className="flex flex-wrap items-center gap-2 text-[14px] font-extrabold text-[#0B0E14]/55" aria-label="مسار التنقل">
              <Link href="/" className="hover:text-[#0B0E14]">الرئيسية</Link><span>/</span>
              <Link href="/account" className="hover:text-[#0B0E14]">حسابي</Link><span>/</span>
              <span className="text-[#0B0E14]">تقدمي في {course.title}</span>
            </nav>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-6">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0B0E14] bg-white px-3.5 py-1.5 text-[13px] font-black">
                  <Target className="h-4 w-4 text-[#0B7BC4]" /> لوحة تقدم الطالب
                </span>
                <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">{course.title}</h1>
                <p className="mt-2 font-bold leading-7 text-[#0B0E14]/60">
                  {data ? `أهلاً ${data.student.fullName} — دي رحلتك في الكورس خطوة بخطوة.` : "بنجهّز لك خريطة الدروس والتقدم."}
                </p>
              </div>
              <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-[26px] border-2 border-[#0B0E14] shadow-[5px_5px_0_#0B0E14]" style={{ background: course.color }}>
                <span className="font-mono text-4xl font-bold" dir="ltr">{course.glyph}</span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          {loading ? (
            <div className="grid min-h-[420px] place-items-center rounded-[28px] border-2 border-[#0B0E14] bg-white shadow-[6px_6px_0_#0B0E14]">
              <div className="text-center">
                <LoaderCircle className="mx-auto h-10 w-10 animate-spin text-[#0B7BC4]" />
                <p className="mt-4 text-xl font-black">بنحمّل تقدمك...</p>
                <p className="mt-1 font-bold text-[#0B0E14]/50">ثواني بس</p>
              </div>
            </div>
          ) : error || !data || !summary ? (
            <div className="rounded-[28px] border-2 border-[#0B0E14] bg-white p-8 text-center shadow-[6px_6px_0_#0B0E14] sm:p-12">
              <LockKeyhole className="mx-auto h-12 w-12 text-[#0B7BC4]" />
              <h2 className="mt-5 text-3xl font-black">مش قادرين نعرض التقدم دلوقتي</h2>
              <p className="mx-auto mt-3 max-w-xl font-semibold leading-8 text-[#0B0E14]/60">{error || "حصلت مشكلة غير متوقعة"}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button onClick={load} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-white px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                  <RotateCcw className="h-5 w-5" /> جرّب تاني
                </button>
                <Link href="/account" className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                  رجوع لحسابي <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : !data.access.canTrack ? (
            data.enrollment.bookingType === "course" ? (
              <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                <div className="rounded-[28px] border-2 border-[#0B0E14] bg-white p-8 shadow-[6px_6px_0_#0B0E14] sm:p-10">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC]"><LockKeyhole className="h-8 w-8" /></span>
                  <h2 className="mt-6 text-3xl font-black">الكورس لسه مقفول</h2>
                  <p className="mt-3 max-w-2xl font-semibold leading-8 text-[#0B0E14]/65">{data.access.reason}</p>
                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{summary.totalLessons}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">درس في الكورس كامل</p></div>
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{summary.remainingLessons}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">درس باقي بعد فتح الكورس</p></div>
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{data.enrollment.code}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">كود الاشتراك</p></div>
                  </div>
                </div>
                <aside className="h-fit">
                  <PaymentUpload
                    enrollmentId={data.enrollment.id}
                    paymentStatus={data.payment.status}
                    senderNumber={data.payment.senderNumber}
                    submittedAt={data.payment.submittedAt}
                    note={data.payment.note}
                    hasProof={data.payment.hasProof}
                    onUploaded={load}
                  />
                  <Link href="/account" className="mt-4 flex items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-white px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                    <ArrowRight className="h-4 w-4" /> رجوع لحسابي
                  </Link>
                </aside>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                <div className="rounded-[28px] border-2 border-[#0B0E14] bg-white p-8 shadow-[6px_6px_0_#0B0E14] sm:p-10">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC]"><LockKeyhole className="h-8 w-8" /></span>
                  <h2 className="mt-6 text-3xl font-black">دي حصة تجريبية</h2>
                  <p className="mt-3 max-w-2xl font-semibold leading-8 text-[#0B0E14]/65">{data.access.reason}</p>
                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{summary.totalLessons}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">درس في الكورس كامل</p></div>
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{summary.remainingLessons}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">درس باقي بعد الاشتراك</p></div>
                    <div className="rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4"><p className="font-mono text-3xl font-bold" dir="ltr">{data.enrollment.code}</p><p className="mt-1 font-extrabold text-[#0B0E14]/55">كود الحجز التجريبي</p></div>
                  </div>
                </div>
                <aside className="h-fit rounded-[28px] border-2 border-[#0B0E14] bg-[#0B0E14] p-7 text-[#F5FAFF] shadow-[6px_6px_0_#22ACE8]">
                  <h3 className="text-2xl font-black">عايز تتابع كل الدروس؟</h3>
                  <p className="mt-2 font-semibold leading-7 text-white/60">اشترك في الكورس ولوحة التقدم هتتفتح على طول، وهتعرف كل درس خلّصته وباقي قد إيه.</p>
                  <Link href={`/courses/${course.slug}`} className="mt-6 flex items-center justify-center gap-2 rounded-xl border-2 border-[#22ACE8] bg-[#22ACE8] px-5 py-3.5 font-black text-[#0B0E14] transition hover:-translate-y-0.5">
                    اشترك في الكورس <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link href="/account" className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3 font-black text-white/80 transition hover:bg-white/5">
                    <ArrowRight className="h-4 w-4" /> رجوع لحسابي
                  </Link>
                </aside>
              </div>
            )
          ) : (
            <>
              {data.payment.status === "pending_review" && (
                <div className="mb-6 rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC] px-5 py-4 font-bold leading-7 shadow-[4px_4px_0_#0B0E14]">
                  الكورس مفتوح دلوقتي لحد ما نأكّد الدفع. لو احتجت تعديل الإثبات، تقدر ترفع صورة جديدة من حسابك.
                </div>
              )}
              {data.payment.status === "confirmed" && (
                <div className="mb-6 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-4 font-black shadow-[4px_4px_0_#0B0E14]">
                  الدفع مؤكّد — الكورس مفتوح بالكامل على حسابك.
                </div>
              )}
              <section className="grid gap-6 lg:grid-cols-[1.25fr_.75fr]">
                <div className="rounded-[28px] border-2 border-[#0B0E14] bg-[#0B0E14] p-7 text-[#F5FAFF] shadow-[7px_7px_0_#22ACE8] sm:p-9">
                  <div className="flex flex-wrap items-start justify-between gap-5">
                    <div>
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#22ACE8]/40 bg-[#22ACE8]/10 px-3 py-1 text-[13px] font-extrabold text-[#7FD4F7]">
                        <Sparkles className="h-4 w-4" /> تقدمك لحد دلوقتي
                      </span>
                      <h2 className="mt-4 text-3xl font-black sm:text-4xl">
                        خلّصت <span className="text-[#22ACE8]">{summary.completedLessons}</span> من {summary.totalLessons} دروس
                      </h2>
                      <p className="mt-2 font-semibold text-white/60">
                        {summary.completedLessons === 0 ? "لسه ما بدأتش — أول درس جاهز ليك تحت." : summary.remainingLessons === 0 ? "مبروك! خلّصت الكورس كله." : `باقي ${summary.remainingLessons} درس عشان تخلّص الكورس.`}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="font-mono text-6xl font-bold leading-none text-[#22ACE8]" dir="ltr">{summary.percentage}%</p>
                      <p className="mt-1 text-[13px] font-extrabold text-white/50">من الكورس</p>
                    </div>
                  </div>
                  <div className="mt-7 h-5 overflow-hidden rounded-full border border-white/15 bg-white/8" role="progressbar" aria-valuenow={summary.percentage} aria-valuemin={0} aria-valuemax={100} aria-label="نسبة تقدم الكورس">
                    <div className="h-full rounded-full bg-[linear-gradient(90deg,#0B7BC4,#22ACE8,#7FD4F7)] transition-all duration-700" style={{ width: `${summary.percentage}%` }} />
                  </div>
                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
                      <CircleCheckBig className="h-6 w-6 text-[#22ACE8]" />
                      <p className="mt-3 font-mono text-3xl font-bold" dir="ltr">{summary.completedLessons}</p>
                      <p className="font-extrabold text-white/55">درس خلّصته</p>
                    </div>
                    <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
                      <Target className="h-6 w-6 text-[#7FD4F7]" />
                      <p className="mt-3 font-mono text-3xl font-bold" dir="ltr">{summary.remainingLessons}</p>
                      <p className="font-extrabold text-white/55">درس باقي</p>
                    </div>
                    <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
                      <Play className="h-6 w-6 text-[#22ACE8]" />
                      <p className="mt-3 font-mono text-3xl font-bold" dir="ltr">{summary.currentLesson ? `#${summary.currentLesson}` : "✓"}</p>
                      <p className="font-extrabold text-white/55">{summary.currentLesson ? "الدرس الحالي" : "الكورس اكتمل"}</p>
                    </div>
                  </div>
                </div>

                <aside className="grid gap-4">
                  <div className="rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14]">
                    <p className="flex items-center gap-2 font-black text-[#0B7BC4]"><Play className="h-5 w-5" /> الدرس الحالي</p>
                    {currentLesson ? (
                      <>
                        <h3 className="mt-3 text-xl font-black leading-8">{currentLesson.title}</h3>
                        <p className="mt-1 font-bold text-[#0B0E14]/55">{currentLesson.moduleTitle}</p>
                        <button onClick={() => toggleLesson(currentLesson)} disabled={savingLesson !== null} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-60">
                          {savingLesson === currentLesson.number ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" strokeWidth={3} />}
                          علّم الدرس كمكتمل
                        </button>
                      </>
                    ) : (
                      <div className="mt-3 flex items-center gap-3">
                        <Trophy className="h-10 w-10 shrink-0 text-[#0B7BC4]" />
                        <p className="font-black leading-7">خلّصت كل دروس الكورس. وقت مشروع التخرج والمعرض!</p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14]">
                    <p className="flex items-center gap-2 font-black text-[#0B7BC4]"><CalendarClock className="h-5 w-5" /> آخر تحديث</p>
                    <p className="mt-3 font-bold leading-7 text-[#0B0E14]/65">
                      {lastLesson ? `آخر درس خلّصته: الحصة ${lastLesson.number}${lastLesson.completedAt ? ` — ${formatDate(lastLesson.completedAt)}` : ""}` : "لسه مفيش دروس مكتملة على حسابك."}
                    </p>
                    <div className="mt-4 grid gap-2 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 text-[14px] font-bold text-[#0B0E14]/60">
                      <p className="flex items-center gap-2"><Video className="h-4.5 w-4.5 text-[#0B7BC4]" /> {course.sessions} حصة مباشرة على {course.weeks} أسابيع</p>
                      <p className="flex items-center gap-2"><Clock3 className="h-4.5 w-4.5 text-[#0B7BC4]" /> {course.mins} دقيقة للحصة</p>
                      <p className="flex items-center gap-2"><Award className="h-4.5 w-4.5 text-[#0B7BC4]" /> حالة الحجز: {statusLabels[data.enrollment.status] || data.enrollment.status}</p>
                    </div>
                  </div>
                </aside>
              </section>

              <section className="mt-10">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <span dir="ltr" className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#0B7BC4]">LESSON ROADMAP</span>
                    <h2 className="mt-1 text-3xl font-black">خريطة الدروس</h2>
                    <p className="mt-1 font-semibold text-[#0B0E14]/55">علّم على الدرس بعد ما تخلّصه، والتقدم هيتحدّث فوراً.</p>
                  </div>
                  <span className="rounded-full border-2 border-[#0B0E14] bg-[#D9F0FC] px-4 py-2 font-black">{summary.completedLessons}/{summary.totalLessons} مكتمل</span>
                </div>

                <div className="mt-6 space-y-4">
                  {modules.map(({ module, lessons }) => {
                    const open = openModule === module.moduleIndex;
                    const isCurrentModule = module.currentLesson !== null;
                    return (
                      <article key={module.moduleIndex} className={`overflow-hidden rounded-[24px] border-2 border-[#0B0E14] bg-white shadow-[4px_4px_0_#0B0E14] ${isCurrentModule ? "ring-4 ring-[#22ACE8]/25" : ""}`}>
                        <button onClick={() => setOpenModule(open ? -1 : module.moduleIndex)} className="flex w-full items-center gap-4 px-5 py-5 text-start" aria-expanded={open}>
                          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-[#0B0E14] font-mono text-lg font-bold ${module.percentage === 100 ? "bg-[#22ACE8] text-[#0B0E14]" : "bg-[#D9F0FC]"}`} dir="ltr">
                            {module.percentage === 100 ? "✓" : `0${module.moduleIndex + 1}`}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-xl font-black">{module.title}</span>
                              {isCurrentModule && <span className="rounded-full bg-[#22ACE8] px-2.5 py-0.5 text-[12px] font-black text-[#0B0E14]">أنت هنا</span>}
                            </span>
                            <span className="mt-1 block font-bold text-[#0B0E14]/55">{module.completed} من {module.total} دروس مكتملة · باقي {module.remaining}</span>
                            <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-[#0B0E14]/8">
                              <span className="block h-full rounded-full bg-[#22ACE8] transition-all duration-500" style={{ width: `${module.percentage}%` }} />
                            </span>
                          </span>
                          <span className="hidden shrink-0 font-mono text-lg font-bold text-[#0B7BC4] sm:block" dir="ltr">{module.percentage}%</span>
                          <ChevronDown className={`h-6 w-6 shrink-0 transition ${open ? "rotate-180" : ""}`} />
                        </button>

                        {open && (
                          <div className="animate-pop border-t-2 border-dashed border-[#0B0E14]/12 bg-[#F5FAFF] px-4 py-4 sm:px-5">
                            <p className="px-1 pb-3 font-semibold leading-7 text-[#0B0E14]/60">{module.description}</p>
                            <div className="grid gap-2.5">
                              {lessons.map((lesson) => {
                                const current = lesson.number === summary.currentLesson;
                                return (
                                  <div key={lesson.number} className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 px-4 py-3.5 ${lesson.completed ? "border-[#22ACE8]/45 bg-[#E4F4FD]" : current ? "border-[#0B0E14] bg-white shadow-[3px_3px_0_#22ACE8]" : "border-[#0B0E14]/10 bg-white"}`}>
                                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] font-mono text-sm font-bold ${lesson.completed ? "bg-[#22ACE8] text-[#0B0E14]" : current ? "bg-[#7FD4F7]" : "bg-[#F5FAFF]"}`} dir="ltr">
                                      {lesson.completed ? "✓" : lesson.number}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className={`block font-black leading-6 ${lesson.completed ? "text-[#0B0E14]/55" : ""}`}>{lesson.title}</span>
                                      <span className="block text-[13px] font-bold text-[#0B0E14]/50">
                                        {lesson.completed ? `خلّصته${lesson.completedAt ? ` · ${formatDate(lesson.completedAt)}` : ""}` : current ? "الدرس الحالي — ابدأ بيه" : "لسه ما وصلتلوش"}
                                      </span>
                                    </span>
                                    <button
                                      onClick={() => toggleLesson(lesson)}
                                      disabled={savingLesson !== null}
                                      className={`flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] px-3.5 py-2 text-[14px] font-black transition hover:-translate-y-0.5 disabled:opacity-55 ${lesson.completed ? "bg-white" : "bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14]"}`}
                                      aria-label={lesson.completed ? `إلغاء إتمام الحصة ${lesson.number}` : `تعليم الحصة ${lesson.number} كمكتملة`}
                                    >
                                      {savingLesson === lesson.number ? <LoaderCircle className="h-4.5 w-4.5 animate-spin" /> : lesson.completed ? <RotateCcw className="h-4.5 w-4.5" /> : <Check className="h-4.5 w-4.5" strokeWidth={3} />}
                                      {lesson.completed ? "إلغاء" : "خلّصتها"}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {summary.remainingLessons === 0 && (
                <section className="mt-10 rounded-[28px] border-2 border-[#0B0E14] bg-[#22ACE8] p-8 text-center shadow-[6px_6px_0_#0B0E14]">
                  <Trophy className="mx-auto h-12 w-12" />
                  <h2 className="mt-4 text-3xl font-black">خلّصت الكورس كله!</h2>
                  <p className="mx-auto mt-2 max-w-xl font-bold leading-7 text-[#0B0E14]/70">كل الدروس بقت مكتملة على حسابك. الخطوة الجاية: مشروع التخرج ومعرض المشاريع.</p>
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
