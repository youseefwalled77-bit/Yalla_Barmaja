"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, CalendarClock, ChartNoAxesColumn, CircleCheckBig, Copy, Download, Flame, Gift, GraduationCap, IdCard, LoaderCircle, LogOut, MessageCircle, Phone, Play, Plus, Share2, Sparkles, Target, TicketCheck, Trophy, Upload, UserRound } from "lucide-react";
import { Logo } from "@/components/chrome";
import { ThemeToggle } from "@/components/ThemeToggle";
import { money } from "@/lib/courses";
import PaymentUpload from "@/components/student/PaymentUpload";
import { productTypeLabel } from "@/lib/store";
import { paymentLabels, type PaymentStatus } from "@/lib/payment";
import { brand } from "@/lib/brand";

const whatsappLink = (phone: string, text: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = `20${d.slice(1)}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
};

type GamifyInfo = {
  xp: number; rank: { name: string; emoji: string; minXp: number; color: string }; nextRank: { name: string; emoji: string; minXp: number } | null;
  streakCurrent: number; streakLongest: number; badges: { id: string; name: string; emoji: string; desc: string }[];
};
type CertRow = { code: string; courseTitle: string; issuedAt: string };
type ProjectRow = { id: number; title: string; kind: string; approved: boolean; featured: boolean; url: string; createdAt: string };

type StudentProfile = {
  id: number;
  fullName: string;
  studentPhone: string;
  parentPhone: string;
  age: number;
  referralCode: string;
  referralsCount: number;
  createdAt: string;
};
type OrderRow = {
  id: number; code: string; city: string; total: number; deliveryFee: number; subtotal: number; status: string;
  paymentStatus: PaymentStatus; paymentSenderNumber: string; paymentSubmittedAt: string | null; paymentNote: string;
  items: { id: number; productTitle: string; price: number; quantity: number }[];
};
type Booking = {
  id: number;
  code: string;
  courseSlug: string;
  courseTitle: string;
  bookingType: string;
  preferredDate: string;
  preferredTime: string;
  price: number;
  status: string;
  paymentStatus: PaymentStatus;
  paymentRecipientNumber: string;
  paymentSenderNumber: string;
  paymentSubmittedAt: string | null;
  paymentReviewedAt: string | null;
  paymentNote: string;
  hasPaymentProof: boolean;
  createdAt: string;
  progress: {
    totalLessons: number;
    completedLessons: number;
    remainingLessons: number;
    percentage: number;
    currentLesson: number | null;
    nextLesson: number | null;
  } | null;
};

const statuses: Record<string, { label: string; color: string }> = {
  new: { label: "استلمنا الحجز، وبنراجعه", color: "#7FD4F7" },
  contacted: { label: "تواصلنا مع ولي الأمر", color: "#9BE0FF" },
  confirmed: { label: "الحجز مؤكّد ✅", color: "#22ACE8" },
  cancelled: { label: "الحجز ملغي", color: "#FFE1E3" },
};

export default function AccountPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [overallProgress, setOverallProgress] = useState({ completed: 0, total: 0, remaining: 0, percentage: 0 });
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [error, setError] = useState("");
  const [gamify, setGamify] = useState<GamifyInfo | null>(null);
  const [certificates, setCertificates] = useState<CertRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [copied, setCopied] = useState(false);
  const [projectForm, setProjectForm] = useState({ title: "", kind: "game", description: "", url: "" });
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectMsg, setProjectMsg] = useState("");

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok) throw new Error(data.error || "تعذّر تحميل الحساب");
      const nextBookings = (data.bookings || []) as Booking[];
      const completed = nextBookings.reduce((sum, booking) => sum + (booking.progress?.completedLessons || 0), 0);
      const total = nextBookings.reduce((sum, booking) => sum + (booking.progress?.totalLessons || 0), 0);
      setStudent(data.student);
      setBookings(nextBookings);
      setGamify(data.gamify || null);
      setCertificates(data.certificates || []);
      setProjects(data.projects || []);
      try {
        const ordersResponse = await fetch("/api/orders/mine", { cache: "no-store" });
        if (ordersResponse.ok) {
          const ordersData = await ordersResponse.json();
          setOrders(ordersData.orders || []);
        }
      } catch {}
      setOverallProgress({ completed, total, remaining: total - completed, percentage: total ? Math.round((completed / total) * 100) : 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة وإحنا بنحمّل الحساب");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadAccount(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAccount]);

  async function submitProject() {
    setProjectBusy(true);
    setProjectMsg("");
    try {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(projectForm) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر إرسال المشروع");
      setProjectMsg(data.message || "تم إرسال مشروعك");
      setProjectForm({ title: "", kind: "game", description: "", url: "" });
      await loadAccount();
    } catch (err) {
      setProjectMsg(err instanceof Error ? err.message : "حصلت مشكلة");
    } finally {
      setProjectBusy(false);
    }
  }

  async function logout() {
    setLogoutBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      try { window.dispatchEvent(new Event("yalla-auth-change")); } catch {}
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-[#F5FAFF]"><LoaderCircle className="h-9 w-9 animate-spin text-[#0B7BC4]" /></main>;
  }
  if (!student) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F5FAFF] px-4">
        <div className="rounded-2xl border-2 border-[#0B0E14] bg-white p-7 text-center shadow-[5px_5px_0_#0B0E14]">
          <p className="font-black">{error || "بنحوّلك لتسجيل الدخول..."}</p>
          <Link href="/login" className="mt-4 inline-block font-black text-[#0B7BC4] underline">تسجيل الدخول</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5FAFF]">
      <header className="sticky top-0 z-30 border-b-2 border-[#0B0E14] bg-[#F5FAFF]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/#courses" className="hidden items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] sm:flex">
              استكشف الكورسات <ArrowLeft className="h-4 w-4" />
            </Link>
            <button onClick={logout} disabled={logoutBusy} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-60">
              {logoutBusy ? <LoaderCircle className="h-4.5 w-4.5 animate-spin" /> : <LogOut className="h-4.5 w-4.5" />}
              خروج
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="relative overflow-hidden rounded-[28px] border-2 border-[#0B0E14] bg-[#0B0E14] p-7 text-[#F5FAFF] shadow-[7px_7px_0_#22ACE8] sm:p-10">
          <div className="dots-light pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#22ACE8]/40 bg-[#22ACE8]/10 px-3 py-1 text-[13px] font-extrabold text-[#7FD4F7]">
                <Sparkles className="h-4 w-4" /> حساب الطالب
              </span>
              <h1 className="mt-4 text-3xl font-black sm:text-5xl">أهلاً يا {student.fullName.split(" ")[0]} 👋</h1>
              <p className="mt-2 font-semibold leading-7 text-white/60">من هنا تتابع حجوزاتك ومواعيدك في يلا برمجة.</p>
            </div>
            <span className="grid h-20 w-20 place-items-center rounded-3xl border-2 border-[#22ACE8] bg-[#22ACE8]/15 text-[#22ACE8]">
              <UserRound className="h-10 w-10" />
            </span>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { Icon: GraduationCap, title: "الاسم", value: student.fullName, color: "#22ACE8" },
            { Icon: UserRound, title: "السن", value: `${student.age} سنة`, color: "#9BE0FF" },
            { Icon: Phone, title: "رقم الطالب", value: `+${student.studentPhone}`, color: "#D9F0FC" },
            { Icon: MessageCircle, title: "رقم وليّ الأمر", value: `+${student.parentPhone}`, color: "#7FD4F7" },
          ].map(({ Icon, title, value, color }) => (
            <article key={title} className="min-w-0 rounded-[20px] border-2 border-[#0B0E14] bg-white p-5 shadow-[4px_4px_0_#0B0E14]">
              <span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14]" style={{ background: color }}><Icon className="h-5 w-5" /></span>
              <p className="mt-4 text-[13px] font-extrabold text-[#0B0E14]/50">{title}</p>
              <p dir={title.includes("رقم") ? "ltr" : undefined} className={`mt-1 truncate text-[17px] font-black ${title.includes("رقم") ? "text-start font-mono text-[14px]" : ""}`}>{value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8]"><ChartNoAxesColumn className="h-6 w-6" /></span>
              <div>
                <h2 className="text-2xl font-black">تقدمك الإجمالي</h2>
                <p className="font-bold text-[#0B0E14]/55">خلّصت {overallProgress.completed} من {overallProgress.total} دروس · باقي {overallProgress.remaining}</p>
              </div>
            </div>
            <p className="font-mono text-5xl font-bold text-[#0B7BC4]" dir="ltr">{overallProgress.percentage}%</p>
          </div>
          <div className="mt-5 h-4 overflow-hidden rounded-full border-2 border-[#0B0E14] bg-[#E4F4FD]" role="progressbar" aria-valuenow={overallProgress.percentage} aria-valuemin={0} aria-valuemax={100} aria-label="تقدمك الإجمالي في الكورسات">
            <div className="h-full bg-[#22ACE8] transition-all duration-700" style={{ width: `${overallProgress.percentage}%` }} />
          </div>
        </section>

        {gamify && (
          <section className="mt-8 rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-[#0B0E14] text-3xl" style={{ background: gamify.rank.color }}>
                  {gamify.rank.emoji}
                </span>
                <div>
                  <h2 className="text-2xl font-black">رتبتك: {gamify.rank.name}</h2>
                  <p className="font-bold text-[#0B0E14]/55">{gamify.xp} XP · <Flame className="mb-0.5 inline h-4 w-4 text-[#0B7BC4]" /> {gamify.streakCurrent} يوم متتالي (رقمك القياسي {gamify.streakLongest})</p>
                </div>
              </div>
              <Link href="/leaderboard" className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                <Trophy className="h-5 w-5" /> لوحة المتصدرين
              </Link>
            </div>

            {gamify.nextRank && (
              <div className="mt-5">
                <div className="flex justify-between text-[13px] font-extrabold text-[#0B0E14]/55">
                  <span>الرتبة الجاية: {gamify.nextRank.emoji} {gamify.nextRank.name}</span>
                  <span dir="ltr">{gamify.xp} / {gamify.nextRank.minXp} XP</span>
                </div>
                <div className="mt-1.5 h-3.5 overflow-hidden rounded-full border-2 border-[#0B0E14] bg-[#E4F4FD]">
                  <div className="h-full bg-[#22ACE8] transition-all duration-700" style={{ width: `${Math.min(100, Math.round((gamify.xp / gamify.nextRank.minXp) * 100))}%` }} />
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {gamify.badges.length === 0 && <span className="font-bold text-[#0B0E14]/50"> هتظهر هنا مع أول إنجاز — خلّص أول حصة!</span>}
              {gamify.badges.map((badge) => (
                <span key={badge.id} title={badge.desc} className="flex items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-[#FFF0C4] px-3 py-1.5 text-[13px] font-black">
                  <span>{badge.emoji}</span> {badge.name}
                </span>
              ))}
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border-2 border-dashed border-[#0B0E14]/25 bg-[#F5FAFF] p-5">
                <p className="flex items-center gap-2 font-black"><Gift className="h-5 w-5 text-[#0B7BC4]" /> هات صاحبك وخذ خصم 10%</p>
                <p className="mt-1 text-[13px] font-bold leading-6 text-[#0B0E14]/55">شارك الكود ده مع صاحبك قبل ما يشترك، وهو هياخد خصم 10% وأنت هتاخد 100 XP.</p>
                <div className="mt-3 flex items-center gap-2">
                  <span dir="ltr" className="flex-1 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 text-center font-mono text-lg font-black tracking-widest">{student.referralCode}</span>
                  <button onClick={() => { navigator.clipboard?.writeText(student.referralCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }} aria-label="انسخ كود الإحالة" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14]">
                    {copied ? <CircleCheckBig className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                  </button>
                  <a href={whatsappLink(student.parentPhone, `سجّل في ${"يلا برمجة"} بكود ${student.referralCode} وخذ خصم 10%: ` + (typeof location !== "undefined" ? location.origin + "/register" : ""))} target="_blank" rel="noreferrer" aria-label="شارك على واتساب" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[2px_2px_0_#0B0E14]">
                    <Share2 className="h-5 w-5" />
                  </a>
                </div>
                <p className="mt-2 text-[12px] font-bold text-[#0B0E14]/45">صاحبك اللي ~ بالكود: {gamify ? (student as { referralsCount?: number }).referralsCount ?? 0 : 0}</p>
              </div>

              <div className="rounded-2xl border-2 border-dashed border-[#0B0E14]/25 bg-[#F5FAFF] p-5">
                <p className="flex items-center gap-2 font-black"><IdCard className="h-5 w-5 text-[#0B7BC4]" /> بطاقة الطالب الرقمية</p>
                <p className="mt-1 text-[13px] font-bold leading-6 text-[#0B0E14]/55">كارتك  بألوان المنصة — نزّله وشاركه في الستوري.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={`/api/card/${student.id}`} download className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14]">
                    <Download className="h-4.5 w-4.5" /> نزّل الكارت
                  </a>
                  <a href={whatsappLink(student.parentPhone, `دهkart بطاقة ابني في ${"يلا برمجة"} 🚀`)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black">
                    <Share2 className="h-4.5 w-4.5" /> شارك واتساب
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {certificates.length > 0 && (
          <section className="mt-8 rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14] sm:p-7">
            <h2 className="flex items-center gap-2 text-2xl font-black"><Award className="h-6 w-6 text-[#0B7BC4]" /> شهاداتي الموثّقة</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {certificates.map((cert) => (
                <Link key={cert.code} href={`/cert/${cert.code}`} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#0B0E14] bg-[#F5FAFF] px-5 py-4 transition hover:bg-[#E4F4FD]">
                  <span>
                    <span className="block font-black">{cert.courseTitle}</span>
                    <span className="font-mono text-[12px] font-bold text-[#0B0E14]/50" dir="ltr">{cert.code}</span>
                  </span>
                  <span className="font-black text-[#0B7BC4]">عرض الشهادة ←</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 rounded-[24px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-black"><Upload className="h-6 w-6 text-[#0B7BC4]" /> مشاريعي في المعرض</h2>
            <Link href="/projects" className="font-black text-[#0B7BC4] underline decoration-2 underline-offset-4">شوف المعرض العام</Link>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="space-y-2">
              {projects.length === 0 && <p className="rounded-xl bg-[#F5FAFF] px-4 py-4 font-bold text-[#0B0E14]/55">لسه ما رفعتش أي مشروع. أضف مشروعك!</p>}
              {projects.map((project) => (
                <div key={project.id} className="flex items-center gap-3 rounded-xl border-2 border-[#0B0E14]/12 bg-[#F5FAFF] px-4 py-3">
                  <span className="min-w-0 flex-1 truncate font-black">{project.title}</span>
                  <span className={`rounded-full border border-[#0B0E14]/30 px-2.5 py-0.5 text-[12px] font-black ${project.approved ? "bg-[#D9F0FC]" : "bg-[#FFF0C4]"}`}>{project.approved ? "معتمد ✅" : "قيد المراجعة"}</span>
                </div>
              ))}
            </div>
            <div className="grid content-start gap-3 rounded-2xl border-2 border-dashed border-[#0B0E14]/25 p-4">
              <p className="font-black">أضف مشروع جديد</p>
              <input className="w-full rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-semibold outline-none placeholder:text-[#0B0E14]/35" placeholder="اسم المشروع" value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <select className="rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-bold" value={projectForm.kind} onChange={(e) => setProjectForm({ ...projectForm, kind: e.target.value })}>
                  <option value="game">لعبة</option>
                  <option value="website">موقع</option>
                  <option value="app">تطبيق</option>
                  <option value="robot">روبوت</option>
                </select>
                <input dir="ltr" className="rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-semibold outline-none placeholder:text-[#0B0E14]/35" placeholder="https://…" value={projectForm.url} onChange={(e) => setProjectForm({ ...projectForm, url: e.target.value })} />
              </div>
              <textarea className="min-h-[70px] rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-semibold outline-none placeholder:text-[#0B0E14]/35" placeholder="وصف قصير للمشروع" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
              <button onClick={submitProject} disabled={projectBusy} className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] py-2.5 font-black shadow-[2px_2px_0_#0B0E14] disabled:opacity-60">
                {projectBusy ? <LoaderCircle className="h-4.5 w-4.5 animate-spin" /> : <Plus className="h-4.5 w-4.5" />} إرسال للمراجعة
              </button>
              {projectMsg && <p className="text-[13px] font-bold text-[#0B7BC4]">{projectMsg}</p>}
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span dir="ltr" className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#0B7BC4]">YOUR BOOKINGS</span>
              <h2 className="mt-1 text-3xl font-black">حجوزاتي</h2>
            </div>
            <Link href="/#courses" className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              احجز كورس <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          {bookings.length ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {bookings.map((booking) => {
                const status = statuses[booking.status] || statuses.new;
                const payment = paymentLabels[booking.paymentStatus] || paymentLabels.not_submitted;
                return (
                  <article key={booking.id} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span dir="ltr" className="font-mono text-[12px] font-bold tracking-wider text-[#0B7BC4]">{booking.code}</span>
                        <h3 className="mt-1 truncate text-xl font-black">{booking.courseTitle}</h3>
                      </div>
                      <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: status.color }}>{status.label}</span>
                      <Link href={`/invoice/enrollment/${booking.id}`} className="rounded-full border-2 border-[#0B0E14] bg-white px-3 py-1 text-[13px] font-black transition hover:bg-[#E4F4FD]">الفاتورة</Link>
                      {booking.bookingType === "course" && <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: payment.color }}>{payment.label}</span>}
                    </div>
                    <div className="mt-5 grid gap-3 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 sm:grid-cols-2">
                      <p className="flex items-center gap-2 font-bold"><CalendarClock className="h-5 w-5 shrink-0 text-[#0B7BC4]" />{booking.preferredDate || "الموعد بيتحدد قريباً"}{booking.preferredTime ? ` · ${booking.preferredTime}` : ""}</p>
                      <p className="flex items-center gap-2 font-bold"><TicketCheck className="h-5 w-5 shrink-0 text-[#0B7BC4]" />{booking.bookingType === "trial" ? "حصة تجريبية مجانية" : "اشتراك في الكورس"}</p>
                      <p className="font-bold text-[#0B0E14]/60">المبلغ: <span className="font-black text-[#0B0E14]">{booking.price ? `${money(booking.price)} ج.م` : "مجاني"}</span></p>
                      <p className="font-bold text-[#0B0E14]/50">اتسجّل {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date(booking.createdAt))}</p>
                    </div>
                    {booking.bookingType === "course" && booking.paymentStatus !== "confirmed" && (
                      <div className="mt-5">
                        <PaymentUpload
                          enrollmentId={booking.id}
                          amount={booking.price}
                          paymentStatus={booking.paymentStatus}
                          senderNumber={booking.paymentSenderNumber}
                          submittedAt={booking.paymentSubmittedAt}
                          note={booking.paymentNote}
                          hasProof={booking.hasPaymentProof}
                          onUploaded={loadAccount}
                        />
                      </div>
                    )}
                    {booking.progress && (
                      <div className="mt-5 rounded-2xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="flex items-center gap-2 font-black"><CircleCheckBig className="h-5 w-5 text-[#0B7BC4]" /> خلّصت {booking.progress.completedLessons} من {booking.progress.totalLessons} دروس</p>
                          <p className="flex items-center gap-2 font-extrabold text-[#0B0E14]/60"><Target className="h-4.5 w-4.5 text-[#0B7BC4]" /> باقي {booking.progress.remainingLessons} · الدرس الحالي {booking.progress.currentLesson ? `#${booking.progress.currentLesson}` : "اكتمل"}</p>
                        </div>
                        <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#0B0E14]/8" role="progressbar" aria-valuenow={booking.progress.percentage} aria-valuemin={0} aria-valuemax={100} aria-label={`تقدم كورس ${booking.courseTitle}`}>
                          <div className="h-full bg-[#22ACE8] transition-all duration-700" style={{ width: `${booking.progress.percentage}%` }} />
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <p className="font-mono text-xl font-bold text-[#0B7BC4]" dir="ltr">{booking.progress.percentage}%</p>
                          <Link href={`/learn/${booking.courseSlug}`} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                            <Play className="h-4.5 w-4.5" /> فتح لوحة التقدم
                          </Link>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[22px] border-2 border-dashed border-[#0B0E14]/30 bg-white px-6 py-14 text-center">
              <CalendarClock className="mx-auto h-11 w-11 text-[#0B7BC4]" />
              <h3 className="mt-4 text-2xl font-black">لسه مفيش حجوزات على حسابك</h3>
              <p className="mx-auto mt-2 max-w-md font-semibold leading-7 text-[#0B0E14]/55">اختار الكورس المناسب، واحجز حصة تجريبية مجانية. حجزك هيظهر هنا تلقائياً.</p>
              <Link href="/#courses" className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14]">شوف الكورسات <ArrowLeft className="h-4 w-4" /></Link>
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span dir="ltr" className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#0B7BC4]">STORE ORDERS</span>
              <h2 className="mt-1 text-3xl font-black">طلباتي من المتجر</h2>
            </div>
            <Link href="/store" className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              تصفح المتجر <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          {orders.length ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {orders.map((order) => {
                const pay = paymentLabels[order.paymentStatus] || paymentLabels.not_submitted;
                return (
                  <article key={order.id} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span dir="ltr" className="font-mono text-[12px] font-bold tracking-wider text-[#0B7BC4]">{order.code}</span>
                        <h3 className="mt-1 text-xl font-black">طلب كتب وملازم</h3>
                        <p className="font-bold text-[#0B0E14]/55">التوصيل: {order.city} — جنوب سيناء</p>
                      </div>
                      <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: pay.color }}>{pay.label}</span>
                    </div>
                    <div className="mt-4 space-y-1.5 rounded-2xl bg-[#F5FAFF] p-4 font-bold">
                      {order.items.map((item) => (
                        <p key={item.id} className="flex justify-between gap-3"><span>{item.productTitle} × {item.quantity}</span><span>{money(item.price * item.quantity)} ج.م</span></p>
                      ))}
                      <p className="flex justify-between gap-3 text-[#0B0E14]/55"><span>التوصيل</span><span>{money(order.deliveryFee)} ج.م</span></p>
                      <p className="flex justify-between gap-3 border-t-2 border-dashed border-[#0B0E14]/12 pt-2 font-black"><span>الإجمالي</span><span>{money(order.total)} ج.م</span></p>
                    </div>
                    {order.paymentStatus !== "confirmed" && (
                      <div className="mt-5">
                        <PaymentUpload
                          enrollmentId={order.id}
                          apiUrl={`/api/orders/${order.id}/payment`}
                          amount={order.total}
                          paymentStatus={order.paymentStatus}
                          senderNumber={order.paymentSenderNumber}
                          submittedAt={order.paymentSubmittedAt}
                          note={order.paymentNote}
                          hasProof={Boolean(order.paymentSenderNumber)}
                          onUploaded={loadAccount}
                        />
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={`/invoice/order/${order.id}`} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                        عرض الفاتورة <ArrowLeft className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[22px] border-2 border-dashed border-[#0B0E14]/30 bg-white px-6 py-10 text-center">
              <p className="font-bold text-[#0B0E14]/55">لسه مفيش طلبات من المتجر. الكتب والملازم بتوصلك داخل جنوب سيناء.</p>
              <Link href="/store" className="mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14]">تصفح المتجر <ArrowLeft className="h-4 w-4" /></Link>
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-[13px] font-bold text-[#0B0E14]/40">بيانات الحساب والحجوزات دي خاصة بيك، وما بتظهرش للطلاب التانيين.</p>
      </div>
    </main>
  );
}
